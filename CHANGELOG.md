# Changelog

## Unreleased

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
