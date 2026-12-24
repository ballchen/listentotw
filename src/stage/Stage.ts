import gsap from 'gsap'
import * as THREE from 'three'
import { player } from '../audio/player'
import type { DiscPoint } from '../data/geo'
import island from '../data/island.json'
import { loadEnvelope, photoUrl, type Sound } from '../data/sounds'
import { isCompact, prefersCalm } from '../environment'
import { LABEL_RADIUS, LINES, TONEARM, grooveRadius, needleAngle, recordRotation, wrapAngle } from './groove'
import { fragmentShader, vertexShader } from './shaders'

// The page's CSS colours go straight to the canvas, so both sides must stay in plain sRGB.
THREE.ColorManagement.enabled = false

const FIELD_OF_VIEW = 30
const CAMERA_DISTANCE = 1 / Math.tan((FIELD_OF_VIEW * Math.PI) / 360)
const PIN_HEIGHT = 0.05

export type Mode = 'intro' | 'island' | 'record'

/** Positions and scale are in units of half the viewport height. */
interface View {
  x: number
  y: number
  scale: number
  tilt: number
  island: number
  relief: number
  label: number
  arm: number
}

export interface Palette {
  ink: string
  accent: string
}

/** Scroll-driven overrides on top of the current view; each runs 0..1. */
export interface StoryProgress {
  flatten: number
  open: number
  close: number
}

function viewFor(mode: Mode): View {
  const aspect = window.innerWidth / window.innerHeight
  const compact = isCompact()
  switch (mode) {
    case 'intro':
      return compact
        ? { x: 0, y: -0.5, scale: 0.98, tilt: 1.02, island: 0, relief: 1.25, label: 0, arm: 0 }
        : { x: -0.26 * aspect, y: -0.52, scale: 1.36, tilt: 1.08, island: 0, relief: 1.25, label: 0, arm: 0 }
    case 'island':
      return compact
        ? { x: -0.03, y: -0.07, scale: 0.7, tilt: 0.42, island: 1, relief: 0, label: 0, arm: 0 }
        : { x: -0.14 * aspect, y: 0.02, scale: 1.1, tilt: 0.42, island: 1, relief: 0, label: 0, arm: 0 }
    case 'record':
      return compact
        ? { x: 0, y: 0.06, scale: Math.min(0.62, aspect * 1.02), tilt: 0.72, island: 0, relief: 1, label: 1, arm: 1 }
        : { x: -0.05 * aspect, y: 0.1, scale: Math.min(0.8, aspect * 0.47), tilt: 0.72, island: 0, relief: 1, label: 1, arm: 1 }
  }
}

export interface PhotoFrame {
  centerY: number
  labelRadius: number
}

const STORY_SCALE = 0.8

/** Where the flattened record sits, in CSS pixels, so the DOM photo can take over from its label. */
export function storyFrame(): PhotoFrame {
  const height = window.innerHeight
  return {
    centerY: isCompact() ? height * 0.27 : height * 0.5,
    labelRadius: LABEL_RADIUS * (isCompact() ? STORY_SCALE * 0.62 : STORY_SCALE) * (height / 2),
  }
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t

function dataTexture(data: Uint8Array<ArrayBuffer> | Float32Array<ArrayBuffer>, width: number, format: THREE.PixelFormat, type: THREE.TextureDataType) {
  const texture = new THREE.DataTexture(data, width, 1, format, type)
  texture.minFilter = texture.magFilter = THREE.LinearFilter
  texture.needsUpdate = true
  return texture
}

function coastTexture() {
  const count = island.coast.length / 2
  const data = new Uint16Array(count * 4)
  for (let i = 0; i < count; i++) {
    const values = [island.coast[i * 2], island.coast[i * 2 + 1], island.ridge[i * 2], island.ridge[i * 2 + 1]]
    values.forEach((value, k) => (data[i * 4 + k] = THREE.DataUtils.toHalfFloat(value)))
  }
  // Half floats, because linear filtering of full floats is missing on many phones.
  const texture = new THREE.DataTexture(data, count, 1, THREE.RGBAFormat, THREE.HalfFloatType)
  texture.minFilter = texture.magFilter = THREE.LinearFilter
  texture.wrapS = THREE.RepeatWrapping
  texture.needsUpdate = true
  return texture
}

function grooveGeometry(segments: number) {
  const perLine = (segments + 1) * 2
  const line = new Float32Array(LINES * perLine)
  const around = new Float32Array(LINES * perLine)
  const side = new Float32Array(LINES * perLine)
  const index = new Uint32Array(LINES * segments * 6)
  let v = 0
  let i = 0
  for (let l = 0; l < LINES; l++) {
    for (let s = 0; s <= segments; s++) {
      if (s < segments) {
        index.set([v, v + 1, v + 2, v + 1, v + 3, v + 2], i)
        i += 6
      }
      for (const edge of [-1, 1]) {
        line[v] = l
        around[v] = s / segments
        side[v] = edge
        v++
      }
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(v * 3), 3))
  geometry.setAttribute('aLine', new THREE.BufferAttribute(line, 1))
  geometry.setAttribute('aAround', new THREE.BufferAttribute(around, 1))
  geometry.setAttribute('aSide', new THREE.BufferAttribute(side, 1))
  geometry.setIndex(new THREE.BufferAttribute(index, 1))
  return geometry
}

export class Stage {
  readonly story: StoryProgress = { flatten: 0, open: 0, close: 0 }
  onFrame: (() => void) | null = null

  private readonly renderer: THREE.WebGLRenderer
  private readonly scene = new THREE.Scene()
  private readonly camera = new THREE.PerspectiveCamera(FIELD_OF_VIEW, 1, 0.1, 50)
  private readonly disc = new THREE.Group()
  private readonly arm = new THREE.Group()
  private readonly armMaterial = new THREE.MeshBasicMaterial({ transparent: true, depthTest: false })
  private readonly labelMaterial = new THREE.MeshBasicMaterial({ transparent: true, depthTest: false })
  private readonly label: THREE.Mesh
  private readonly uniforms
  private readonly view: View
  private mode: Mode = 'intro'
  private turns = 16
  private duration = 1
  private labelAngle = 0
  private lastSpin = 0
  private rest = 0
  private lift = 1
  private envelopeRequest = 0
  private readonly ink = new THREE.Color('#ffffff')
  private readonly accent = new THREE.Color('#ffffff')
  private readonly pointer = { x: 0, y: 0, strength: 0, target: 0, clientX: 0, clientY: 0 }
  private readonly ping = { x: 0, y: 0, strength: 0, target: 0 }
  private readonly raycaster = new THREE.Raycaster()
  private readonly clock = new THREE.Timer()
  private readonly calm = prefersCalm()
  private readonly spectrumTexture = dataTexture(player.spectrum as Uint8Array<ArrayBuffer>, player.spectrum.length, THREE.RedFormat, THREE.UnsignedByteType)
  private readonly loader = new THREE.TextureLoader()

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'high-performance' })
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace
    this.camera.position.z = CAMERA_DISTANCE
    this.view = viewFor('intro')

    this.uniforms = {
      uCoast: { value: coastTexture() },
      uEnvelope: { value: dataTexture(new Uint8Array(4), 4, THREE.RedFormat, THREE.UnsignedByteType) },
      uSpectrum: { value: this.spectrumTexture },
      uTurns: { value: this.turns },
      uProgress: { value: 0 },
      uSpin: { value: 0 },
      uIsland: { value: 0 },
      uRelief: { value: 0 },
      uLive: { value: 0 },
      uTime: { value: 0 },
      uCalm: { value: this.calm ? 1 : 0 },
      uPointer: { value: new THREE.Vector3() },
      uPing: { value: new THREE.Vector3() },
      uViewport: { value: new THREE.Vector2() },
      uLineWidth: { value: 1 },
      uInk: { value: new THREE.Color('#ffffff') },
      uAccent: { value: new THREE.Color('#ffffff') },
      uOpacity: { value: 1 },
    }
    const grooves = new THREE.Mesh(
      grooveGeometry(isCompact() ? 300 : 512),
      new THREE.ShaderMaterial({
        uniforms: this.uniforms,
        vertexShader,
        fragmentShader,
        transparent: true,
        depthTest: false,
        side: THREE.DoubleSide,
      }),
    )
    grooves.frustumCulled = false
    grooves.renderOrder = 2

    this.label = new THREE.Mesh(new THREE.CircleGeometry(LABEL_RADIUS, 96), this.labelMaterial)
    this.label.renderOrder = 1

    this.buildArm()
    this.disc.add(this.label, grooves, this.arm)
    this.scene.add(this.disc)

    this.resize()
    window.addEventListener('resize', this.resize)
    window.addEventListener('pointermove', this.trackPointer)
    document.documentElement.addEventListener('pointerleave', this.releasePointer)
    this.renderer.setAnimationLoop(this.frame)
  }

  dispose() {
    this.renderer.setAnimationLoop(null)
    window.removeEventListener('resize', this.resize)
    window.removeEventListener('pointermove', this.trackPointer)
    document.documentElement.removeEventListener('pointerleave', this.releasePointer)
    gsap.killTweensOf([this.view, this.ink, this.accent])
    this.scene.traverse((object) => {
      if (object instanceof THREE.Mesh) object.geometry.dispose()
    })
    this.renderer.dispose()
  }

  show(mode: Mode, palette: Palette, immediate = false) {
    this.mode = mode
    if (mode !== 'record') this.rest = wrapAngle(this.uniforms.uSpin.value)
    const duration = immediate || this.calm ? 0 : mode === 'island' ? 2.2 : 1.7
    gsap.to(this.view, { ...viewFor(mode), duration, ease: 'expo.inOut', overwrite: true })
    if (mode !== 'record') gsap.to(this, { rest: 0, duration, ease: 'expo.inOut', overwrite: 'auto' })
    this.tint(palette, duration * 0.7)
  }

  /** Swaps the record on the platter: grooves flatten, the label closes, the new sound rises. */
  async putOn(sound: Sound) {
    const request = ++this.envelopeRequest
    const [envelope, texture] = await Promise.all([
      loadEnvelope(sound).catch(() => new Uint8Array(4)),
      this.loader.loadAsync(photoUrl(sound, 0, true)).catch(() => null),
    ])
    if (request !== this.envelopeRequest) return texture?.dispose()

    const swap = () => {
      this.turns = sound.turns
      this.duration = sound.duration
      this.uniforms.uEnvelope.value.dispose()
      this.uniforms.uEnvelope.value = dataTexture(envelope as Uint8Array<ArrayBuffer>, envelope.length, THREE.RedFormat, THREE.UnsignedByteType)
      this.labelMaterial.map?.dispose()
      this.labelMaterial.map = texture
      this.labelMaterial.needsUpdate = true
      if (texture) {
        const { width, height } = texture.image as HTMLImageElement
        texture.repeat.set(height / width, 1)
        texture.offset.set((1 - height / width) / 2, 0)
      }
    }
    if (this.calm || this.mode !== 'record' || this.view.label < 0.5) {
      swap()
      return
    }
    gsap
      .timeline()
      .to(this.view, { relief: 0, label: 0, duration: 0.45, ease: 'power3.in', overwrite: 'auto' })
      .add(swap)
      .to(this.view, { relief: 1, label: 1, duration: 1, ease: 'expo.out', overwrite: 'auto' })
  }

  /** Ripples spread from this spot on the island in time with the sound; null lets them settle. */
  pingAt(point: DiscPoint | null, color?: string) {
    this.ping.target = point ? 1 : 0
    if (!point) return
    if (this.ping.strength < 0.05) [this.ping.x, this.ping.y] = point
    else gsap.to(this.ping, { x: point[0], y: point[1], duration: this.calm ? 0 : 0.5, ease: 'expo.out', overwrite: 'auto' })
    if (color) this.tintAccent(color, 0.2)
  }

  /** Screen position, in CSS pixels, of a point on the island. */
  project([x, y]: DiscPoint) {
    const p = new THREE.Vector3(x, y, PIN_HEIGHT).applyMatrix4(this.disc.matrixWorld).project(this.camera)
    return { x: ((p.x + 1) / 2) * window.innerWidth, y: ((1 - p.y) / 2) * window.innerHeight }
  }

  /** The point on the record's surface under the pointer, or null when it is off the plane. */
  discPointAt(clientX: number, clientY: number) {
    const ndc = new THREE.Vector2((clientX / window.innerWidth) * 2 - 1, 1 - (clientY / window.innerHeight) * 2)
    this.raycaster.setFromCamera(ndc, this.camera)
    const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1)).applyMatrix4(this.disc.matrixWorld)
    const hit = this.raycaster.ray.intersectPlane(plane, new THREE.Vector3())
    return hit ? this.disc.worldToLocal(hit) : null
  }

  private tint({ ink, accent }: Palette, duration: number) {
    const { r, g, b } = new THREE.Color(ink)
    gsap.to(this.ink, { r, g, b, duration, overwrite: true })
    this.tintAccent(accent, duration)
  }

  private tintAccent(accent: string, duration: number) {
    const { r, g, b } = new THREE.Color(accent)
    gsap.to(this.accent, { r, g, b, duration, overwrite: true })
  }

  private buildArm() {
    const { pivot, length } = TONEARM
    const add = (geometry: THREE.BufferGeometry, x: number, y = 0, z = 0) => {
      const mesh = new THREE.Mesh(geometry, this.armMaterial)
      mesh.position.set(x, y, z)
      mesh.renderOrder = 3
      this.arm.add(mesh)
      return mesh
    }
    this.arm.position.set(pivot.x, pivot.y, 0.07)
    add(new THREE.CircleGeometry(0.075, 48), 0)
    add(new THREE.PlaneGeometry(length + 0.16, 0.018), length / 2 - 0.14)
    add(new THREE.PlaneGeometry(0.12, 0.085), -0.24)
    add(new THREE.PlaneGeometry(0.15, 0.06), length - 0.055)
  }

  private readonly trackPointer = (event: PointerEvent) => {
    if (event.pointerType === 'touch') return
    this.pointer.clientX = event.clientX
    this.pointer.clientY = event.clientY
    this.pointer.target = 1
  }

  private readonly releasePointer = () => {
    this.pointer.target = 0
  }

  private readonly resize = () => {
    const { innerWidth: width, innerHeight: height } = window
    const ratio = Math.min(window.devicePixelRatio, 2)
    this.renderer.setPixelRatio(ratio)
    this.renderer.setSize(width, height, false)
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
    this.uniforms.uViewport.value.set(width * ratio, height * ratio)
    this.uniforms.uLineWidth.value = (isCompact() ? 0.75 : 1.05) * ratio
    gsap.killTweensOf(this.view)
    Object.assign(this.view, viewFor(this.mode))
  }

  private readonly frame = (timestamp: number) => {
    this.clock.update(timestamp)
    const delta = Math.min(this.clock.getDelta(), 0.1)
    player.tick(delta)
    this.spectrumTexture.needsUpdate = true
    this.layOut(delta)
    this.turn(delta)
    this.paint(delta)
    this.renderer.render(this.scene, this.camera)
    this.onFrame?.()
  }

  private layOut(delta: number) {
    const { view, story } = this
    const compact = isCompact()
    const frame = storyFrame()
    const storyY = 1 - (frame.centerY / window.innerHeight) * 2
    const flatScale = frame.labelRadius / LABEL_RADIUS / (window.innerHeight / 2)

    let x = mix(view.x, 0, story.flatten)
    let y = mix(view.y, storyY, story.flatten)
    let scale = mix(view.scale, flatScale, story.flatten)
    let tilt = mix(view.tilt, 0, story.flatten)
    scale = mix(scale, flatScale * 1.9, story.open)

    x = mix(x, 0, story.close)
    y = mix(y, compact ? -0.42 : -0.56, story.close)
    scale = mix(scale, compact ? 0.46 : 0.86, story.close)
    tilt = mix(tilt, 1.12, story.close)

    const sway = this.calm ? 0 : this.pointer.strength * (1 - story.flatten)
    const swayX = (this.pointer.clientX / window.innerWidth - 0.5) * sway
    const swayY = (this.pointer.clientY / window.innerHeight - 0.5) * sway
    this.disc.position.set(x, y, 0)
    this.disc.scale.setScalar(scale)
    this.disc.rotation.x += (-tilt + swayY * 0.1 - this.disc.rotation.x) * (delta ? 1 - Math.exp(-delta * 14) : 1)
    this.disc.rotation.y += (swayX * 0.14 - this.disc.rotation.y) * (1 - Math.exp(-delta * 6))
    if (story.flatten === 1 && story.close === 0) this.disc.rotation.set(0, 0, 0)
    this.disc.updateMatrixWorld()
  }

  private turn(delta: number) {
    const onRecord = this.mode === 'record'
    const progress = onRecord ? Math.min(1, player.time / this.duration) : 0
    let spin = this.rest
    if (onRecord) spin = recordRotation(progress, this.turns)
    else if (this.mode === 'intro' && !this.calm) spin = this.uniforms.uSpin.value - delta * 0.12
    if (this.calm && onRecord) spin = 0

    this.uniforms.uSpin.value = spin
    this.uniforms.uProgress.value = onRecord ? progress : this.mode === 'intro' ? 1 : 0
    this.uniforms.uTurns.value = this.turns

    // The label must be upright by the time the photo behind it opens up.
    const straighten = this.story.flatten
    this.labelAngle += wrapAngle(spin - this.lastSpin) * (1 - straighten)
    this.lastSpin = spin
    this.labelAngle = wrapAngle(this.labelAngle)
    this.labelAngle *= 1 - straighten * (straighten === 1 ? 1 : 1 - Math.exp(-delta * 10))
    this.label.rotation.z = this.labelAngle
    this.label.scale.setScalar(Math.max(0.0001, this.view.label))
    this.label.visible = this.view.label > 0.01 && this.story.open === 0 && this.labelMaterial.map !== null

    const { playing } = player.getState()
    this.lift += ((onRecord && playing ? 0 : 1) - this.lift) * (1 - Math.exp(-delta * 7))
    const radius = grooveRadius(progress, this.turns)
    const contact = needleAngle(radius)
    const { pivot } = TONEARM
    const reading = Math.atan2(radius * Math.sin(contact) - pivot.y, radius * Math.cos(contact) - pivot.x)
    const parked = wrapAngle(reading + 0.75 * (1 - this.view.arm))
    const target = this.arm.rotation.z + wrapAngle(parked - this.arm.rotation.z) * (1 - Math.exp(-delta * 9))
    this.arm.rotation.set(0, -this.lift * 0.09, target)
  }

  private paint(delta: number) {
    const { uniforms, view, story, pointer, ping } = this
    const { playing } = player.getState()
    uniforms.uTime.value += delta
    uniforms.uIsland.value = view.island
    uniforms.uRelief.value = view.relief * mix(1, 0.35, story.open * (1 - story.close))
    const live = playing && !this.calm ? 1 : 0
    uniforms.uLive.value += (live - uniforms.uLive.value) * (1 - Math.exp(-delta * 5))

    const point = pointer.target ? this.discPointAt(pointer.clientX, pointer.clientY) : null
    if (point) {
      pointer.x = point.x
      pointer.y = point.y
    }
    pointer.strength += (pointer.target - pointer.strength) * (1 - Math.exp(-delta * 5))
    uniforms.uPointer.value.set(pointer.x, pointer.y, this.calm ? 0 : pointer.strength * (1 - story.open))

    ping.strength += (ping.target - ping.strength) * (1 - Math.exp(-delta * 6))
    uniforms.uPing.value.set(ping.x, ping.y, ping.strength * (this.calm ? 0.35 : 0.45 + player.level * 2.2))

    uniforms.uInk.value.copy(this.ink).lerp(WHITE, Math.max(story.open, story.close))
    uniforms.uAccent.value.copy(this.accent).lerp(WHITE, story.close * 0.6)
    uniforms.uOpacity.value = mix(mix(1, 0.34, story.open), 0.85, story.close)

    this.armMaterial.color.copy(this.ink)
    this.armMaterial.opacity = view.arm * (1 - Math.min(1, story.flatten * 2.5))
    this.arm.visible = this.armMaterial.opacity > 0.01
  }
}

const WHITE = new THREE.Color('#ffffff')
