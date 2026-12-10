# Game Room

Thirty games, one platform. Every game shares difficulty, scores, XP, achievements, challenges and statistics, and everything is
stored on the device. Nothing is sent anywhere.

## Architecture

| Layer | Where | What it holds |
|---|---|---|
| Rules and progression | `packages/core/src/arcade/` | Pure, framework-free logic: the catalog, XP, achievements, recording a result, daily and weekly challenges, legacy migration, sanitising saved data. |
| Game engines | `packages/core/src/games/` | Pure rules for each game (boards, physics, move generation, AI, scoring). No React, no DOM, no clock: randomness comes from a seeded function passed in. |
| Storage | `apps/extension/src/state/arcadeStore.ts` | One versioned `localStorage` key, read synchronously and written through. |
| Platform UI | `apps/extension/src/features/games/platform/` | `GameShell` (intro with level picker, timer, pause, restart, help, result card), `ResultCard`, the registry and formatting helpers. |
| Views | `apps/extension/src/features/games/views/` | Home, Explore, Challenges, Statistics, cards and the player card. |
| Games | `apps/extension/src/features/games/library/` | One component per game, each lazy-loaded. |
| Shared game helpers | `library/shared/` | `useCanvasLoop`, `useKeys`, `CanvasStage`, `TouchPad`, `useAim`, `useRng`, `Hud`. |

A game is not loaded until it is opened (`load: () => import(...)` in `library/index.ts`), so the Game Room itself stays small.

## The game contract

Every game is a default-exported component taking `GameProps` (`platform/types.ts`):

```ts
type GameProps = {
  difficulty: 'easy' | 'medium' | 'hard'
  daily: boolean
  seed: number
  paused: boolean
  onFinish: (r: RunEnd) => void   // { outcome: 'win' | 'loss', score, seconds?, level?, perfect? }
}
```

A game must:

1. **Use `seed`** for all randomness (through `useRng(seed)`), so a daily challenge is identical for everyone.
2. **Do nothing while `paused`**, and clean up its own timers, animation frames and listeners on unmount.
3. **Call `onFinish` once** per run. The shell adds the game id, level, daily flag and (unless given) the elapsed time.
4. **Make the levels differ in play**, not only in numbers, and describe each in `levels` (shown on the intro screen).
5. Be keyboard-usable, label its controls, and not rely on colour alone. Motion respects `prefers-reduced-motion`.

Canvas games use `useCanvasLoop` (requestAnimationFrame with pause, hidden-tab and unmount clean-up, crisp drawing on
high-density screens, and the live theme colours) and `useKeys`. Game state lives in refs; React state is updated only when a
visible number changes. Aim-and-shoot games (pool, golf, bowling) share `useAim`: drag away from the target and let go, or use
arrows and Space.

## Adding a game

1. **Engine.** Add `packages/core/src/games/<name>.ts` (pure) and tests next to it. Export it from `games/index.ts`.
2. **Catalog.** Add an entry in `packages/core/src/arcade/catalog.ts`: `id`, `name`, `blurb`, `category`, `kind`, `tiers`, and
   `par` (score games) or `fast` (seconds, for the "fast win" achievement).
3. **Component.** Add `library/<Name>Game.tsx` following the contract above.
4. **Register.** Add a `GAME_DEFS` entry in `library/index.ts` with `id`, `icon`, `how`, `keys`, `realtime`, `levels`, optional
   `format`, and `load`.
5. Run `npm run check`, then open the game at each level in the browser.

### Score kinds

| `kind` | Better is | Example |
|---|---|---|
| `points` | higher | Snake, Blocks, Bowling |
| `time` | lower (seconds, or ms for Reaction) | Sudoku, Nonogram |
| `moves` | lower | Chess (your moves), Pool (shots), Mini golf (strokes) |

Score games define a `par` per level; reaching it counts as a win. A game with a single setting (`tiers: false`) is filed
under Medium.

## Catalog

| Category | Games |
| --- | --- |
| Arcade | Snake, Dino run, Flap, Brick breaker, Invaders, Asteroids, Maze chase |
| Classic | Four in a row, Minesweeper, Tic-tac-toe, Blocks, Chess, Checkers, Solitaire |
| Logic | Sudoku, Five letters, 2048, Lights out, Slide puzzle, Memory, Nonogram, Kakuro, Echo, Pattern memory |
| Casual | Reaction, Mini golf, Pool, Bowling, Sky hop, Road cross |

What each level changes is written on each game's intro screen and in `library/index.ts`.

## XP, levels and challenges

- XP needed to reach level L: `round(60 × (L − 1)^1.5)`. Maximum level 100.
- Base XP is 10, plus 15 for a win, multiplied by the level (Easy ×1, Medium ×1.5, Hard ×2). A new personal best adds 10 and
  the daily challenge adds 25; neither is multiplied.
- A run under 15 seconds earns no base XP (the daily bonus still applies).
- After five rewarded runs of one game in a day the reward drops to a quarter. Daily XP is capped at 400.
- **Daily challenge:** picked from the date and the sorted list of available games, never the same game as yesterday. The streak
  counts consecutive days with a completed daily.
- **Weekly challenge:** a Monday-to-Sunday goal computed from the activity log.
- **Achievements:** fourteen, defined in `arcade/achievements.ts`, each checked against the saved totals.

## Storage

One key: `stilltab:arcade`, a JSON object with `version: 1`.

| Field | Meaning |
|---|---|
| `xp` | Total XP (the level is derived) |
| `plays`, `wins`, `seconds` | Lifetime totals |
| `bestsBroken`, `perfects`, `fastWins`, `longestStreak` | Counters used by achievements |
| `games[id]` | Per-game plays, wins, seconds, last played, and per-level best, plays and wins |
| `recent` | The latest runs (bounded) |
| `activity[YYYY-MM-DD]` | Seconds and runs per day, for the chart and the weekly challenge |
| `daily` | Completed dailies |
| `achievements` | Unlocked ids with the date |

Rules:

- **Sanitising.** Anything read from storage, a backup or an import passes through `sanitiseArcade`, which drops unknown games,
  clamps numbers and rebuilds missing fields. Damaged JSON becomes an empty state; it never throws.
- **Migration.** The older keys `stilltab:games-best` and `stilltab:games-daily` are folded in once and left untouched.
- **Versioning.** A saved version newer than the app understands is not overwritten in a destructive way; a backup with a newer
  version is skipped with a warning.
- **Backup.** Export includes an `arcade` section; importing a backup without one leaves current progress alone. Import has Undo.
- **Erase.** "Erase all data" removes every `stilltab:` key, including this one.
- `stilltab:arcade-last` remembers the last level you chose, and `stilltab:arcade-sound` whether sound is on.

## Testing

```bash
npm run check                         # typecheck, format, lint, unit tests, builds
npm test -w @stilltab/core            # engines and progression (hundreds of tests)
npm run test:e2e -w @stilltab/extension   # includes e2e/games.e2e.ts
```

- Engines are unit tested for rules, level configs, scoring and edge cases: chess against the reference move counts (perft),
  checkers captures and crowning, bowling's full scoring, physics conservation, generators solvable for many seeds.
- `e2e/games.e2e.ts` opens the room, walks the tabs, checks all 30 games are listed, opens **every game** and leaves it checking
  for page errors, and checks damaged saved data does not break the room, that saved bests show on the game cards (a past crash), that sound is off by default and remembered, and that game progress survives export, wipe and restore.
- Manual pass: play each game at each level, with the keyboard only, with the window narrowed to 390px, and with
  reduced motion turned on in the system settings.

## Known limitations

- Chess and Checkers use a small fixed-depth search with a capture search at the end: strong enough to be a game, not an engine. On hard, Chess can think for up to about two seconds in a busy position, and the page waits while it does (it is not run in a background thread).
- Solitaire deals are random; not every deal is winnable (it says so when no moves remain).
- Kakuro and Nonogram puzzles are generated and checked by the rules, not by uniqueness, so a puzzle can have more than one valid
  solution; any valid solution counts.
- Pool is a solo practice table, not an eight-ball match.
- Sound is optional and off by default (a toggle in the game header, remembered in `stilltab:arcade-sound`). It is a few synthesized tones, not music, and only some games make in-game sounds (Echo, Reaction, Pattern memory, and the ball shots in Pool, Mini golf and Bowling); every game plays tones for start and result.
