# Changelog

All notable changes are recorded here. The format follows [Keep a Changelog](https://keepachangelog.com), and the project follows [Semantic Versioning](https://semver.org).

## Unreleased

### Fixes

- Each profile now keeps its own custom background photo and video. Before, they were shared, so changing one profile's photo changed every profile's. Existing photos and videos are copied to every profile once, so nothing disappears, and a duplicated profile starts with its own copy. Deleting a profile deletes its photo and video. Reported by a user.

### Chrome Web Store

- Stilltab is on the Chrome Web Store. The README, the website's Add to Chrome buttons and the online demo now link to the listing.

### Open source

- Released under GPL-3.0-only. Added `LICENSE`, `THIRD_PARTY_NOTICES.md`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md` and `SECURITY.md`.
- Added documentation: development guide, permissions, releasing, and architecture diagrams.
- GitHub: issue and pull request templates, Dependabot, and CI jobs for the website build and `npm audit`.
- Fixed a moderate advisory in a development-only dependency (`css-what`).
- Removed the unfinished paid-plans code: accounts, sign-in, device linking, Paddle checkout, the Supabase schema, pricing and refunds pages, and Pro labels. Stilltab is free with no accounts.
- Replaced the Mixkit sounds with CC0 recordings (rain, river, ocean) and two generated sounds (fire, city), rebuilt by `apps/extension/scripts/build-media.mjs`. The two video backgrounds stay (Mixkit Stock Video Free License) and are now 2560x1440.
- Removed internal planning, pricing and audit documents.

## 0.1.0 (first public release, on the Chrome Web Store)

The first version: a calm new tab with a clock, search, shortcuts, tasks, focus timer, breathing, notes, weather, calendar and
Todoist, tab stash, profiles and screens, backups with recovery snapshots, and the Game Room below.

### Game Room 2.0

### Game Room 2.0

- Rebuilt the Game Room with Home, Explore, Challenges and Statistics.
- 30 games (20 new): Dino run, Flap, Brick breaker, Invaders, Asteroids, Blocks, Chess, Checkers, Solitaire, Maze chase,
  Nonogram, Kakuro, Echo, Reaction, Pattern memory, Mini golf, Pool, Bowling, Sky hop and Road cross, plus the original ten.
- Easy, Medium and Hard on every game that suits it, changing how the game plays.
- Shared XP and levels, 14 achievements, daily challenge with streak, weekly challenge, per-game bests and statistics.
- Shared game shell: level picker, timer, pause, restart, help, results with XP, keyboard and touch support.
- Progress is stored in one versioned key and is part of backup and restore (with Undo). Older best scores are migrated.
- Games load on demand; timers and animation frames are cleaned up when a game closes.
- Tests: engines for every new game, progression and storage, and an end-to-end test that opens every game.
- Pool, Mini golf and Bowling have an on-screen joystick, power slider and Shoot button, as well as dragging and the keyboard.
- Optional sound (off by default) with a toggle in the game header.
- Picture previews on every game tile.
- Chess: a deeper hard level with a capture search, and draw by repetition.
- Fixed: the Game Room crashed once a game had a saved best.
- Fixed: games overflowed the screen on phones.
