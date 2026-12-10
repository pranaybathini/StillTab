import type { Feature } from '../types'

export const takeABreak: Feature[] = [
  {
    slug: 'game-room',
    group: 'take-a-break',
    name: 'Game room',
    keyword: 'new tab games',
    title: 'New tab games: a quiet room for short breaks',
    description:
      'Play new tab games: Sudoku, a daily word, 2048, Snake, Minesweeper and more. They are short, work offline, and have no ads, no sign-in and no pressure.',
    h1: 'New tab games for the gaps between things',
    moment: [
      'The build takes four minutes. The kettle takes two. That leaves a gap too short for anything useful and too long to stare at the wall.',
      'New tab games fill that gap without opening an app or a site that wants your email.',
    ],
    body: [
      'Press the game controller in the dock and the Game room opens over your page. At the top sit two cards for today’s puzzles, the Daily Sudoku and the Daily word. Below them is a grid of games: Sudoku, Five letters, 2048, Lights out, Four in a row, Slide, Snake, Minesweeper, Memory and Tic-tac-toe.',
      'Filters at the top of the list sort them into Puzzles, Arcade and Versus. A “Surprise me” button picks one for you. Your best scores are kept for each game, and a streak counter at the top counts the days in a row you finish the daily puzzles.',
      'There are no ads and no sign-in. The games work offline, because they are part of the extension. In Four in a row and Tic-tac-toe you play against Stilltab.',
      'Close the room, and your page is where you left it.',
    ],
    tip: 'A setup that works: treat it as a timer for your breaks. Play one daily puzzle after a focus session ends, and stop when the break is over. If a game keeps pulling you in, remove the dock button for the afternoon and bring it back tomorrow.',
    steps: [
      'Press the game controller button in the dock to open the Game room.',
      'Choose a daily puzzle, or pick a game from the grid. Use the filters to narrow it down.',
      'Press Close games to return to your page.',
    ],
    good: [
      'Games are saved on your device, including best scores and your streak.',
      'Nothing is sent anywhere. There is no leaderboard.',
      'The daily puzzles are the same for everyone on a given day.',
    ],
    related: ['daily-sudoku', 'daily-word', 'focus-timer'],
    alt: 'The Stilltab Game room with Daily Sudoku and Daily word cards above a grid of games',
  },
  {
    slug: 'daily-sudoku',
    group: 'take-a-break',
    name: 'Daily Sudoku',
    keyword: 'daily sudoku',
    title: 'Daily Sudoku on your new tab, same for all',
    description:
      'Play a daily Sudoku on your new tab. One puzzle a day, the same for everyone, plus Easy, Medium and Hard. Every puzzle has one solution, so no guessing.',
    h1: 'A daily Sudoku with one puzzle, one solution and no ads',
    moment: [
      'Ten minutes before a meeting you cannot start anything serious. A crossword feels like too much and a feed feels like too little.',
      'A daily Sudoku is about the right size for this. It has a start, a finish and nothing in between that tries to sell you something.',
    ],
    body: [
      'Open the Game room and press Play on the Daily Sudoku card. The board shows the day’s puzzle. Everyone who plays on that day gets the same puzzle, so you can compare notes with a friend who plays too.',
      'Fill a cell by clicking it and typing a digit, or move with the arrow keys and press Backspace to clear it. A timer runs in the corner. Repeated numbers in a row, column or box show up so you can fix them.',
      'Every puzzle has exactly one solution, so you never need to guess. If you cannot see the next move, there is a logical one to find.',
      'The mode picker at the top switches between Daily, Easy, Medium and Hard. A tick appears next to Daily when you have done today’s. Finishing it adds to your streak.',
    ],
    tip: 'A setup that works: start with Easy until you can finish it in about five minutes, then move to Medium. Look at the whole board before you fill anything. Scan for a number that appears eight times, and find the one cell where the ninth must go. The daily one is a good Monday-morning warm-up.',
    steps: [
      'Press the game controller in the dock, then press Play on the Daily Sudoku card.',
      'Click a cell and type a digit, or use the arrow keys. Backspace clears a cell.',
      'Switch to Easy, Medium or Hard at the top whenever you want another puzzle.',
    ],
    good: [
      'The daily puzzle comes with the extension and is generated for the date. No network needed.',
      'Your progress and best times are saved on your device.',
      'Closing the game room does not lose your place in the puzzle.',
    ],
    related: ['game-room', 'daily-word', 'focus-timer'],
    alt: 'The Daily Sudoku board in Stilltab with a half-filled grid, a timer and a digit pad',
  },
  {
    slug: 'daily-word',
    group: 'take-a-break',
    name: 'Daily word',
    keyword: 'daily word game',
    title: 'Daily word game: five letters, six tries',
    description:
      'Play a daily word game on your new tab: guess a five-letter word in six tries. Everyone gets the same word each day, and Free play gives you more.',
    h1: 'A daily word game in five letters and six tries',
    moment: [
      'Two friends are comparing their scores on the morning’s word. They both got it on the fourth try, and you have not played yet.',
      'A daily word game is better with company, and it only takes a couple of minutes.',
    ],
    body: [
      'In the Game room, press Play on the Daily word card. The board is a grid of five squares across and six down. Type a five-letter word and press Enter. Each letter changes colour to show whether it is in the word and whether it is in the right place.',
      'Use those clues to narrow it down. You have six tries. The on-screen keyboard keeps the colours too, so you can see which letters you have ruled out.',
      'The word is the same for everyone each day, so there is something to talk about. Once you have finished it, a mode button switches to Free play, which gives you a new word whenever you like.',
      'The game is called Five letters in the grid of games. Daily and free play share the same board.',
    ],
    tip: 'A setup that works: open with a word that has three different vowels and common consonants, such as “crane” or “adieu”, and work from what the colours tell you. Do not use the same first word forever, though. It is more fun to vary. Play the daily one with coffee, and use Free play to practise.',
    steps: [
      'Open the Game room and press Play on the Daily word card.',
      'Type a five-letter word and press Enter. Read the colours.',
      'Try again, up to six times. Switch to Free play for a new word at any time.',
    ],
    good: [
      'The word list is built into the extension, so the game works offline.',
      'Your streak and results are saved on your device.',
      'There is no account, so you cannot compare scores on a website. You can still compare with friends by talking.',
    ],
    related: ['game-room', 'daily-sudoku', 'breathe'],
    alt: 'The Five letters word game in Stilltab with the first guess CRANE entered and the on-screen keyboard coloured',
  },
]
