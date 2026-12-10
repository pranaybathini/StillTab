import { create } from 'zustand'
import { arcade } from '@stilltab/core'

/**
 * Game room progress: bests, XP, achievements, challenge history. One key, versioned inside, read synchronously because
 * games need it mid-play. It lives next to (not inside) the workspace so it never bloats snapshots, and it rides along in
 * backups as its own section. The first game room's two keys are brought forward once and then left alone.
 */
export const ARCADE_KEY = 'stilltab:arcade'
const LEGACY_BEST = 'stilltab:games-best'
const LEGACY_DAILY = 'stilltab:games-daily'

type Backing = Pick<Storage, 'getItem' | 'setItem'>

const readJson = (b: Backing, key: string): unknown => {
  try {
    const raw = b.getItem(key)
    return raw ? JSON.parse(raw) : undefined
  } catch {
    return undefined
  }
}

const load = (b: Backing): arcade.ArcadeState => {
  const stored = readJson(b, ARCADE_KEY)
  if (stored !== undefined) return arcade.sanitiseArcade(stored)
  return arcade.migrateLegacy(readJson(b, LEGACY_BEST), readJson(b, LEGACY_DAILY))
}

export type ArcadeStore = {
  state: arcade.ArcadeState
  /** Records a finished run, saves, and says what happened so the screen can celebrate once. */
  record: (r: arcade.GameResult, now?: Date) => arcade.RunReport
  /** Replaces everything (a restored backup). */
  replace: (s: arcade.ArcadeState) => void
  reload: () => void
}

export const createArcadeStore = (backing: Backing | undefined) => {
  const safe: Backing = backing ?? { getItem: () => null, setItem: () => undefined }
  const save = (s: arcade.ArcadeState) => {
    try {
      safe.setItem(ARCADE_KEY, JSON.stringify(s))
    } catch {
      /* storage full or blocked: progress still counts for this session */
    }
  }
  return create<ArcadeStore>((set, get) => {
    const first = load(safe)
    // Save the migrated form once, so the old keys are only ever read the first time.
    if (readJson(safe, ARCADE_KEY) === undefined && (first.plays > 0 || Object.keys(first.games).length || Object.keys(first.daily).length))
      save(first)
    return {
      state: first,
      record: (r, now = new Date()) => {
        const report = arcade.recordResult(get().state, r, now)
        if (report.state !== get().state) {
          set({ state: report.state })
          save(report.state)
        }
        return report
      },
      replace: (s) => {
        const clean = arcade.sanitiseArcade(s)
        set({ state: clean })
        save(clean)
      },
      reload: () => set({ state: load(safe) }),
    }
  })
}

const local = (): Backing | undefined => {
  try {
    return typeof window !== 'undefined' ? window.localStorage : undefined
  } catch {
    return undefined
  }
}

export const useArcade = createArcadeStore(local())
