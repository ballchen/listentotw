import { describe, expect, it } from 'vitest'
import { SOUNDS } from '../data/sounds'
import { INNER_RADIUS, LINES, OUTER_RADIUS, TONEARM, grooveRadius, needleAngle, recordRotation, secondsForDrag } from './groove'

describe('groove geometry', () => {
  it('gives every recording a whole number of strands per turn at a believable speed', () => {
    for (const { turns, duration } of SOUNDS) {
      expect(LINES % turns).toBe(0)
      const rpm = (turns / duration) * 60
      expect(rpm).toBeGreaterThan(25)
      expect(rpm).toBeLessThan(50)
    }
  })

  it('moves the needle inward and stays on the record', () => {
    for (const { turns } of SOUNDS) {
      const radii = [0, 0.25, 0.5, 0.75, 1].map((p) => grooveRadius(p, turns))
      radii.slice(1).forEach((r, i) => expect(r).toBeLessThan(radii[i]))
      expect(radii[0]).toBeLessThanOrEqual(OUTER_RADIUS)
      expect(radii[4]).toBeGreaterThanOrEqual(INNER_RADIUS - 0.05)
    }
  })

  it('keeps the needle exactly one arm length from the pivot', () => {
    for (const radius of [0.4, 0.6, 0.8, 1]) {
      const angle = needleAngle(radius)
      const reach = Math.hypot(TONEARM.pivot.x - radius * Math.cos(angle), TONEARM.pivot.y - radius * Math.sin(angle))
      expect(reach).toBeCloseTo(TONEARM.length)
    }
  })

  it('puts the current moment under the needle', () => {
    const progress = 0.37
    const turns = 24
    const grooveAngle = 2 * Math.PI * progress * turns
    expect(grooveAngle + recordRotation(progress, turns)).toBeCloseTo(needleAngle(grooveRadius(progress, turns)))
  })

  it('plays forward by one turn when dragged one turn clockwise', () => {
    expect(secondsForDrag(-2 * Math.PI, 24, 48)).toBeCloseTo(2)
  })
})
