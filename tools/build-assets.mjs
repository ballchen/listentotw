import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import decode from 'audio-decode'
import sharp from 'sharp'
import { feature } from 'topojson-client'

const require = createRequire(import.meta.url)
const SOUNDS = Array.from({ length: 10 }, (_, i) => i + 1)
const ENVELOPE_SAMPLES = 4096
const OUTLINE_POINTS = 512

const CENTER = { lon: 120.98, lat: 23.6 }
const DEGREES_TO_WORLD = 0.46
const LON_SHRINK = Math.cos((CENTER.lat * Math.PI) / 180)
const toWorld = ([lon, lat]) => [
  (lon - CENTER.lon) * LON_SHRINK * DEGREES_TO_WORLD,
  (lat - CENTER.lat) * DEGREES_TO_WORLD,
]

// Central Mountain Range, south to north.
const RIDGE = [
  [120.83, 21.98], [120.78, 22.55], [120.9, 23.1], [120.98, 23.47],
  [121.2, 23.95], [121.38, 24.38], [121.5, 24.75],
].map(toWorld)

async function buildPhotos() {
  await mkdir('public/photos', { recursive: true })
  const jobs = SOUNDS.flatMap((n) => [1, 2, 3].map((k) => [n, k]))
  await Promise.all(
    jobs.flatMap(([n, k]) => {
      const source = `legacy/img/story_photo/photo${n}-${k}.jpg`
      // The EXIF orientation flags on these files are wrong; sharp ignores and strips them.
      return [
        sharp(source).webp({ quality: 80 }).toFile(`public/photos/${n}-${k}.webp`),
        sharp(source).resize({ width: 750 }).webp({ quality: 74 }).toFile(`public/photos/${n}-${k}-s.webp`),
      ]
    }),
  )
}

async function buildLogo() {
  await sharp('legacy/img/logo.png').resize({ width: 560 }).webp({ quality: 86 }).toFile('public/original-logo.webp')
}

function envelopeOf(channels) {
  const length = channels[0].length
  const window = length / ENVELOPE_SAMPLES
  const rms = Float32Array.from({ length: ENVELOPE_SAMPLES }, (_, i) => {
    const from = Math.floor(i * window)
    const to = Math.min(length, Math.floor((i + 1) * window))
    let sum = 0
    for (const channel of channels) for (let j = from; j < to; j++) sum += channel[j] ** 2
    return Math.sqrt(sum / ((to - from) * channels.length))
  })
  const loud = [...rms].sort((a, b) => a - b)[Math.floor(ENVELOPE_SAMPLES * 0.985)] || 1
  return Uint8Array.from(rms, (v) => Math.round(Math.min(1, v / loud) ** 0.8 * 255))
}

async function buildEnvelopes() {
  await mkdir('public/envelopes', { recursive: true })
  const durations = await Promise.all(
    SOUNDS.map(async (n) => {
      const { channelData, sampleRate } = await decode(await readFile(`legacy/audio/${n}.mp3`))
      await writeFile(`public/envelopes/${n}.bin`, envelopeOf(channelData))
      return [n, +(channelData[0].length / sampleRate).toFixed(2)]
    }),
  )
  console.log('durations', Object.fromEntries(durations))
}

const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])

function resample(points, weights, count) {
  const out = []
  let j = 0
  for (let i = 0; i < count; i++) {
    const target = i / count
    while (j < points.length - 2 && weights[j + 1] < target) j++
    const t = (target - weights[j]) / (weights[j + 1] - weights[j] || 1)
    out.push([0, 1].map((k) => points[j][k] + (points[j + 1][k] - points[j][k]) * t))
  }
  return out
}

function nearestOnRidge(p) {
  let best = RIDGE[0]
  for (let i = 0; i < RIDGE.length - 1; i++) {
    const [a, b] = [RIDGE[i], RIDGE[i + 1]]
    const d = [b[0] - a[0], b[1] - a[1]]
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2)))
    const q = [a[0] + d[0] * t, a[1] + d[1] * t]
    if (distance(p, q) < distance(p, best)) best = q
  }
  return best
}

function smoothClosed(points, radius) {
  const n = points.length
  return points.map((_, i) =>
    [0, 1].map((k) => {
      let sum = 0
      for (let d = -radius; d <= radius; d++) sum += points[(i + d + n) % n][k]
      return sum / (2 * radius + 1)
    }),
  )
}

async function buildIsland() {
  const atlas = require('taiwan-atlas/nation-10t.json')
  const collection = feature(atlas, atlas.objects.nation)
  const rings = collection.features.flatMap(({ geometry }) =>
    (geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates).map((polygon) => polygon[0]),
  )
  let main = rings.sort((a, b) => b.length - a.length)[0].slice(0, -1).map(toWorld)

  const area = main.reduce((s, p, i) => {
    const q = main[(i + 1) % main.length]
    return s + p[0] * q[1] - q[0] * p[1]
  }, 0)
  if (area < 0) main.reverse()

  const start = main.reduce((best, p, i) => (p[0] > 0 && Math.abs(p[1]) < Math.abs(main[best][1]) ? i : best),
    main.findIndex((p) => p[0] > 0))
  main = [...main.slice(start), ...main.slice(0, start), main[start]]

  // Grooves morph between circle and coast by a shared parameter; mixing arc length with
  // polar angle keeps the in-between rings from shearing or bunching up.
  const arc = [0]
  for (let i = 1; i < main.length; i++) arc.push(arc[i - 1] + distance(main[i - 1], main[i]))
  let highest = 0
  const angle = main.map((p, i) => {
    let a = Math.atan2(p[1], p[0]) / (2 * Math.PI)
    if (a < 0) a += 1
    if (i < main.length * 0.1 && a > 0.5) a = 0
    if (i === main.length - 1) a = 1
    return (highest = Math.max(highest, a))
  })
  const weights = arc.map((s, i) => 0.5 * (s / arc.at(-1)) + 0.5 * angle[i])

  const coast = smoothClosed(resample(main, weights, OUTLINE_POINTS), 2)
  const ridge = smoothClosed(coast.map(nearestOnRidge), 9)
  const round = (points) => points.flat().map((v) => +v.toFixed(4))
  await writeFile('src/data/island.json', JSON.stringify({ coast: round(coast), ridge: round(ridge) }))
}

await mkdir('src/data', { recursive: true })
await Promise.all([buildPhotos(), buildLogo(), buildEnvelopes(), buildIsland()])
