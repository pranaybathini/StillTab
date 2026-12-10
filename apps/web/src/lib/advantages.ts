/**
 * What Stilltab has that most new tab extensions do not. Only things that are true in the extension today.
 * No other product is named on the site.
 */
export type Advantage = { title: string; detail: string }
export type AdvantageGroup = { group: string; items: Advantage[] }

export const ADVANTAGES: AdvantageGroup[] = [
  {
    group: 'Privacy',
    items: [
      { title: 'No account needed', detail: 'Install and use it. Nothing to sign up for.' },
      { title: 'Your tasks and notes stay on your device', detail: 'Stored by Chrome in your profile. We never receive them.' },
      { title: 'No analytics or tracking at all', detail: 'No usage data, no crash reports, no advertising.' },
      { title: 'Never asks to read the sites you visit', detail: 'Extra permissions are asked for one feature at a time.' },
    ],
  },
  {
    group: 'Your page',
    items: [
      { title: 'Place widgets anywhere', detail: 'Drag and resize freely; widgets keep clear of the clock and of each other.' },
      { title: 'Several screens of widgets', detail: 'Swipe between screens, and drag a widget from one to another.' },
      { title: 'Quiet mode', detail: 'Only the time shows until you move the mouse.' },
      { title: 'Profiles for work and home', detail: 'Each with its own look, widgets and shortcuts.' },
      {
        title: 'Hot corners and a calm screensaver',
        detail: 'Rest the pointer in a corner to start focus, open settings or hide everything.',
      },
    ],
  },
  {
    group: 'Built-in tools',
    items: [
      { title: 'Focus timer with ambient sound', detail: 'Ends on time even with the tab closed.' },
      { title: 'Guided breathing', detail: 'Box and 4-7-8 breathing, with optional sound.' },
      { title: 'Calendar on the page', detail: 'Your next events from Google, Outlook, iCloud or Proton.' },
      { title: 'Websites as widgets', detail: 'Keep a page you check often right on your new tab.' },
      { title: 'Tab stash and a command palette', detail: 'Park a whole window for later; search everything with Ctrl/Cmd+K.' },
    ],
  },
  {
    group: 'Play',
    items: [
      { title: 'A daily Sudoku and a daily word', detail: 'The same puzzle for everyone each day, with streaks.' },
      { title: 'A game room that works offline', detail: 'Quick classics for a short break, with best scores and no ads.' },
    ],
  },
  {
    group: 'Your data',
    items: [
      { title: 'Earlier versions', detail: 'Automatic snapshots you can roll back to.' },
      { title: 'Backups and export', detail: 'Save everything to a file and bring it back.' },
      {
        title: 'Optional sync through Chrome',
        detail: 'Look and layout follow you between computers. No account, and off until you turn it on.',
      },
    ],
  },
]

/** A short pick for the landing page. */
export const HIGHLIGHTS: Advantage[] = [
  ADVANTAGES[0]!.items[0]!,
  ADVANTAGES[0]!.items[1]!,
  ADVANTAGES[1]!.items[0]!,
  ADVANTAGES[1]!.items[1]!,
  ADVANTAGES[3]!.items[0]!,
]
