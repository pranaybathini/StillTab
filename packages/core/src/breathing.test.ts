import { describe, expect, it } from 'vitest'
import { BREATH_PATTERNS, cycleSeconds, lungLevel, phaseAt, timeline } from './breathing'

const box = BREATH_PATTERNS.box.phases
const relax = BREATH_PATTERNS.relax.phases

describe('breathing', () => {
  it('cycle lengths', () => {
    expect(cycleSeconds(box)).toBe(16)
    expect(cycleSeconds(relax)).toBe(19)
  })

  it('lung level maps circle size to 0–1 and clamps', () => {
    expect(lungLevel(0.58)).toBe(0)
    expect(lungLevel(1)).toBe(1)
    expect(lungLevel(0)).toBe(0)
    expect(lungLevel(5)).toBe(1)
  })

  describe('phaseAt', () => {
    it('walks through box breathing', () => {
      expect(phaseAt(box, 0)).toMatchObject({ index: 0, secondsLeft: 4 })
      expect(phaseAt(box, 3.2)).toMatchObject({ index: 0, secondsLeft: 1 })
      expect(phaseAt(box, 4)).toMatchObject({ index: 1, secondsLeft: 4 })
      expect(phaseAt(box, 8.5).phase.kind).toBe('out')
      expect(phaseAt(box, 15.9)).toMatchObject({ index: 3, secondsLeft: 1 })
    })
    it('repeats each cycle', () => expect(phaseAt(box, 16).index).toBe(0))
    it('4-7-8 breathes out for 8 seconds', () => {
      expect(phaseAt(relax, 11)).toMatchObject({ index: 2, secondsLeft: 8 })
      expect(phaseAt(relax, 18.5)).toMatchObject({ index: 2, secondsLeft: 1 })
    })
  })

  describe('timeline', () => {
    it('covers the session with consecutive segments', () => {
      const t = timeline(box, 60)
      expect(t[0].start).toBe(0)
      t.slice(1).forEach((s, i) => expect(s.start).toBe(t[i].end))
      expect(t[t.length - 1].end).toBeGreaterThanOrEqual(60)
      expect(t[t.length - 1].start).toBeLessThan(60)
    })
    it('levels are continuous and start from empty lungs', () => {
      const t = timeline(relax, 120)
      expect(t[0].from).toBe(0)
      t.slice(1).forEach((s, i) => expect(s.from).toBe(t[i].to))
    })
    it('inhale rises, exhale falls, holds stay level', () => {
      for (const s of timeline(box, 32)) {
        if (s.phase.kind === 'in') expect(s.to).toBeGreaterThan(s.from)
        if (s.phase.kind === 'out') expect(s.to).toBeLessThan(s.from)
        if (s.phase.kind === 'hold') expect(s.to).toBe(s.from)
      }
    })
    it('a 1 minute box session has 4 full cycles', () => {
      expect(timeline(box, 60).filter((s) => s.phase.kind === 'in')).toHaveLength(4)
    })
  })
})
