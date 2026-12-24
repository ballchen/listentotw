import { useSyncExternalStore } from 'react'
import { audioUrl, type Sound } from '../data/sounds'

export interface PlayerState {
  sound: Sound | null
  playing: boolean
  /** Browsers only allow sound after a user gesture. */
  unlocked: boolean
  failed: boolean
}

const FADE_SECONDS = 0.18
const SPECTRUM_BINS = 64
const SILENCE = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQIAAAAAAA=='

class Player {
  readonly spectrum = new Uint8Array(SPECTRUM_BINS)
  private readonly audio = new Audio()
  private readonly listeners = new Set<() => void>()
  private readonly endListeners = new Set<() => void>()
  private state: PlayerState = { sound: null, playing: false, unlocked: false, failed: false }
  private context: AudioContext | null = null
  private gain: GainNode | null = null
  private analyser: AnalyserNode | null = null
  private request = 0
  private clock = 0

  constructor() {
    this.audio.preload = 'auto'
    this.audio.loop = true
    this.audio.addEventListener('play', () => {
      if (this.state.sound) this.update({ playing: true, failed: false })
    })
    this.audio.addEventListener('pause', () => this.update({ playing: false }))
    this.audio.addEventListener('ended', () => {
      this.update({ playing: false })
      this.endListeners.forEach((listener) => listener())
    })
    this.audio.addEventListener('error', () => {
      if (this.state.sound) this.update({ playing: false, failed: true })
    })
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => void this.listeners.delete(listener)
  }
  getState = () => this.state

  onEnded(listener: () => void) {
    this.endListeners.add(listener)
    return () => void this.endListeners.delete(listener)
  }

  unlock() {
    if (!this.context) {
      this.context = new AudioContext()
      this.gain = this.context.createGain()
      this.analyser = this.context.createAnalyser()
      this.analyser.fftSize = SPECTRUM_BINS * 4
      this.analyser.smoothingTimeConstant = 0.72
      this.context.createMediaElementSource(this.audio).connect(this.gain)
      this.gain.connect(this.analyser)
      this.analyser.connect(this.context.destination)
    }
    void this.context.resume()
    if (!this.state.unlocked && !this.state.sound) {
      // iOS only lets later, gesture-less plays through on an element that has already played in a tap.
      this.audio.src = SILENCE
      this.audio.play().then(
        () => !this.state.sound && this.audio.pause(),
        () => {},
      )
    }
    this.update({ unlocked: true })
  }

  async load(sound: Sound, autoplay: boolean) {
    const request = ++this.request
    if (this.state.sound === sound && !this.state.failed) {
      if (autoplay) await this.play()
      return
    }
    if (this.state.playing) await this.fadeOut()
    if (request !== this.request) return
    this.audio.src = audioUrl(sound)
    this.clock = 0
    this.update({ sound, failed: false })
    if (autoplay) await this.play()
  }

  async play() {
    this.unlock()
    this.fadeTo(1)
    if (this.state.failed) this.audio.load()
    try {
      await this.audio.play()
    } catch (error) {
      // AbortError only means a newer load or pause superseded this call.
      if (!(error instanceof DOMException && error.name === 'AbortError')) this.update({ playing: false })
    }
  }

  pause() {
    this.audio.pause()
  }

  toggle() {
    if (this.audio.paused) void this.play()
    else this.pause()
  }

  async stop() {
    const request = ++this.request
    if (this.state.playing) await this.fadeOut()
    if (request !== this.request) return
    this.audio.pause()
    this.clock = 0
    this.update({ sound: null })
  }

  restart({ loop }: { loop: boolean }) {
    this.audio.loop = loop
    this.seek(0)
    void this.play()
  }

  setLoop(loop: boolean) {
    this.audio.loop = loop
  }

  seek(seconds: number) {
    const duration = this.state.sound?.duration ?? 0
    const target = Math.min(Math.max(0, seconds), Math.max(0, duration - 0.05))
    this.audio.currentTime = target
    this.clock = target
  }

  get time() {
    return this.clock
  }

  /** `currentTime` advances in coarse steps, so glide between its readings to keep the record turning smoothly. */
  tick(delta: number) {
    const actual = this.audio.currentTime
    if (this.audio.paused || this.audio.readyState < 3) {
      this.clock = this.state.sound ? actual : 0
    } else {
      this.clock += delta
      const drift = actual - this.clock
      this.clock = Math.abs(drift) > 0.25 ? actual : this.clock + drift * 0.08
    }
    if (this.analyser && this.state.playing) this.analyser.getByteFrequencyData(this.spectrum)
    else for (let i = 0; i < this.spectrum.length; i++) this.spectrum[i] *= 0.9
  }

  get level() {
    let sum = 0
    for (const value of this.spectrum) sum += value
    return sum / (this.spectrum.length * 255)
  }

  private fadeTo(value: number) {
    if (!this.context || !this.gain) return
    const now = this.context.currentTime
    this.gain.gain.cancelScheduledValues(now)
    this.gain.gain.setValueAtTime(this.gain.gain.value, now)
    this.gain.gain.linearRampToValueAtTime(value, now + FADE_SECONDS)
  }

  private async fadeOut() {
    this.fadeTo(0)
    await new Promise((resolve) => setTimeout(resolve, FADE_SECONDS * 1000))
  }

  private update(patch: Partial<PlayerState>) {
    this.state = { ...this.state, ...patch }
    this.listeners.forEach((listener) => listener())
  }
}

export const player = new Player()
export const usePlayer = () => useSyncExternalStore(player.subscribe, player.getState)
