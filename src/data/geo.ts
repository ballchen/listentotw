// Must match the projection in tools/build-assets.mjs.
const CENTER = { lon: 120.98, lat: 23.6 }
const DEGREES_TO_WORLD = 0.46
const LON_SHRINK = Math.cos((CENTER.lat * Math.PI) / 180)

export type LonLat = [lon: number, lat: number]
export type DiscPoint = [x: number, y: number]

export const toDisc = ([lon, lat]: LonLat): DiscPoint => [
  (lon - CENTER.lon) * LON_SHRINK * DEGREES_TO_WORLD,
  (lat - CENTER.lat) * DEGREES_TO_WORLD,
]
