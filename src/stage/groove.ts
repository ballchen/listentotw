export const LINES = 96
export const OUTER_RADIUS = 1
export const INNER_RADIUS = 0.37
export const LABEL_RADIUS = 0.33

/** Radius of the groove being read at `progress` (0..1), on the middle strand of that turn. */
export function grooveRadius(progress: number, turns: number) {
  const strands = LINES / turns
  const position = (progress * LINES + strands / 2) / (LINES - 1 + strands)
  return OUTER_RADIUS + (INNER_RADIUS - OUTER_RADIUS) * position
}

const PIVOT = { x: 1.2, y: 0.75 }
const ARM_LENGTH = 1.25
const PIVOT_DISTANCE = Math.hypot(PIVOT.x, PIVOT.y)
const PIVOT_ANGLE = Math.atan2(PIVOT.y, PIVOT.x)

export const TONEARM = { pivot: PIVOT, length: ARM_LENGTH }

/** Where the needle touches a groove of the given radius, as an angle around the spindle. */
export function needleAngle(radius: number) {
  const cos = (PIVOT_DISTANCE ** 2 + radius ** 2 - ARM_LENGTH ** 2) / (2 * PIVOT_DISTANCE * radius)
  return PIVOT_ANGLE - Math.acos(Math.min(1, Math.max(-1, cos)))
}

/** Rotation of the record that puts the current moment of the recording under the needle. */
export function recordRotation(progress: number, turns: number) {
  return needleAngle(grooveRadius(progress, turns)) - 2 * Math.PI * progress * turns
}

/** Dragging the record clockwise plays forward: one full turn is one groove. */
export function secondsForDrag(angleDelta: number, turns: number, duration: number) {
  return (-angleDelta / (2 * Math.PI)) * (duration / turns)
}

export function wrapAngle(angle: number) {
  return Math.atan2(Math.sin(angle), Math.cos(angle))
}
