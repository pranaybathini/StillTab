/**
 * Guided-breathing patterns and timing. Pure, so the widget, the sound guide
 * and the tests all agree on what is happening at any second.
 */

export type BreathKind = 'in' | 'hold' | 'out'
export type BreathPhase = { kind: BreathKind; label: string; seconds: number; scale: number }
export type BreathPatternId = 'box' | 'relax'

/** Visual size of the breathing circle when lungs are empty / full. */
export const SCALE_EMPTY = 0.58
export const SCALE_FULL = 1

export const BREATH_PATTERNS: Record<BreathPatternId, { name: string; phases: BreathPhase[] }> = {
  box: {
    name: 'Box',
    phases: [
      { kind: 'in', label: 'Breathe in', seconds: 4, scale: SCALE_FULL },
      { kind: 'hold', label: 'Hold', seconds: 4, scale: SCALE_FULL },
      { kind: 'out', label: 'Breathe out', seconds: 4, scale: SCALE_EMPTY },
      { kind: 'hold', label: 'Hold', seconds: 4, scale: SCALE_EMPTY },
    ],
  },
  relax: {
    name: '4-7-8',
    phases: [
      { kind: 'in', label: 'Breathe in', seconds: 4, scale: SCALE_FULL },
      { kind: 'hold', label: 'Hold', seconds: 7, scale: SCALE_FULL },
      { kind: 'out', label: 'Breathe out', seconds: 8, scale: SCALE_EMPTY },
    ],
  },
}

/** 0 = lungs empty, 1 = lungs full. */
export const lungLevel = (scale: number): number => Math.min(1, Math.max(0, (scale - SCALE_EMPTY) / (SCALE_FULL - SCALE_EMPTY)))

export const cycleSeconds = (phases: BreathPhase[]): number => phases.reduce((total, p) => total + p.seconds, 0)

/** The phase that is active `elapsed` seconds into a session, and whole seconds left in it. */
export const phaseAt = (phases: BreathPhase[], elapsed: number): { phase: BreathPhase; index: number; secondsLeft: number } => {
  let t = elapsed % cycleSeconds(phases)
  for (const [index, phase] of phases.entries()) {
    if (t < phase.seconds) return { phase, index, secondsLeft: Math.ceil(phase.seconds - t) }
    t -= phase.seconds
  }
  return { phase: phases[0], index: 0, secondsLeft: phases[0].seconds }
}

/** One phase placed on the session's timeline, with the lung level at its start and end. */
export type BreathSegment = { start: number; end: number; phase: BreathPhase; from: number; to: number }

/**
 * The whole session as consecutive segments. The last segment may run past
 * `totalSeconds`; consumers cut it off. Levels are continuous: each segment
 * starts where the previous one ended, and the first starts from the level the
 * cycle ends on.
 */
export const timeline = (phases: BreathPhase[], totalSeconds: number): BreathSegment[] => {
  const segments: BreathSegment[] = []
  let at = 0
  let level = lungLevel(phases[phases.length - 1].scale)
  while (at < totalSeconds) {
    for (const phase of phases) {
      if (at >= totalSeconds) break
      const to = lungLevel(phase.scale)
      segments.push({ start: at, end: at + phase.seconds, phase, from: level, to })
      at += phase.seconds
      level = to
    }
  }
  return segments
}
