import { arcade } from '@stilltab/core'
import { localDay } from '@stilltab/core'
import { GAME_DEFS } from '../library'
import type { GameDef } from './types'

/** The games that can be played right now: those with a definition here. The catalog in core lists all of them. */
export const DEFS: readonly GameDef[] = GAME_DEFS

export const defById = (id: string): GameDef | undefined => DEFS.find((d) => d.id === id)
export const playableIds = (): string[] => DEFS.map((d) => d.id)

export const metaOf = (id: string): arcade.GameMeta => arcade.gameMeta(id) as arcade.GameMeta

/** Today's challenge, from the games that exist. Same result all day, and after a restart. */
export const todayChallenge = (now = new Date()): arcade.DailyChallenge | undefined => arcade.dailyChallenge(localDay(now), playableIds())

/** Games people usually reach for first; the order of the Popular row. */
export const POPULAR = ['2048', 'blocks', 'sudoku', 'snake', 'word', 'chess', 'dino', 'mines'] as const
