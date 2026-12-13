/**
 * "Alternative to X" landing pages. They sell Stilltab first and mention the other product only where a reader needs it
 * to decide. Anything said about another product comes from its own site, checked in December 2026. Prices change, so
 * review them before each release. Unknown is left out rather than guessed.
 */
export type Alternative = {
  /** URL slug under /alternatives. */
  slug: string
  /** The product people are comparing against. */
  name: string
  /** The phrase people search for. Must appear in the title and the h1. */
  keyword: string
  /** Page title without the site suffix. */
  title: string
  description: string
  h1: string
  /** Two short paragraphs that open with the reader's problem and say what Stilltab does about it. */
  intro: string[]
  /** The reasons to switch, each one a benefit with the proof behind it. */
  reasons: { heading: string; body: string }[]
  /** Who Stilltab is for, in the reader's own words. */
  fit: string[]
  /** One honest sentence about what Stilltab does not do yet. */
  limits: string
  /** How to try it without losing anything. */
  trying: string
  faq: { q: string; a: string }[]
  /** Slugs of feature guides worth reading next. */
  guides: string[]
}

export const ALTERNATIVES: Alternative[] = [
  {
    slug: 'momentum-alternative',
    name: 'Momentum',
    keyword: 'momentum alternative',
    title: 'A free Momentum alternative with no account',
    description:
      'Stilltab is a free, open source Momentum alternative for Chrome. No account needed. Countdowns, world clocks and your own photos cost nothing.',
    h1: 'A free Momentum alternative with no account and nothing locked',
    intro: [
      'You open a new tab a hundred times a day, so it should work for you and never ask for anything back. Stilltab puts your tasks, notes, calendar and a focus timer on one calm page, with no sign-up and no paid plan.',
      'Features that cost $39.95 a year elsewhere are simply there. Countdowns, world clocks and your own photos are free in Stilltab. Your data never leaves your browser.',
    ],
    reasons: [
      {
        heading: 'Nothing to sign up for',
        body: 'Install it and your new tab is ready. There is no account, no email and no password. Stilltab has no server to send your tasks or notes to.',
      },
      {
        heading: 'Nothing locked behind a plan',
        body: 'Countdowns, world clocks, your own photo or video as a background and a time tracker are all free. There is no Plus and no upgrade prompt.',
      },
      {
        heading: 'A page built around your day',
        body: 'Drag widgets where you want them. Keep a work profile and a home profile. Swipe between screens. Press one key to open the command palette and reach anything.',
      },
      {
        heading: 'Calm that goes further than a photo',
        body: 'A focus timer with ambient sound, one-minute breathing, quiet mode that shows only the time. A daily Sudoku or word puzzle for when you need a proper break.',
      },
      {
        heading: 'Code you can read',
        body: 'Stilltab is open source under GPL-3.0, so anyone can check what it does. Feature requests are welcome and they get looked at.',
      },
    ],
    fit: [
      'You want a new tab that does real work, with tasks, notes and a calendar beside your photo.',
      'You would rather not create an account for something you open all day.',
      'You want countdowns, world clocks and your own photos without a subscription.',
      'You like to arrange your page around your own work.',
    ],
    limits: 'Stilltab is a Chrome extension for now, so if you need the same page in Firefox or Safari it will not fit yet.',
    trying:
      'Try the live demo first, no install needed. When you are ready, add it to Chrome and spend a few minutes choosing a photo and adding your tasks. Chrome lets only one extension control the new tab, so going back is a matter of turning one off on the extensions page.',
    faq: [
      {
        q: 'Is there a free alternative to Momentum?',
        a: 'Yes. Stilltab is free and open source. It needs no account and keeps countdowns, world clocks and your own photos free.',
      },
      { q: 'Does Stilltab need an account?', a: 'No. There is nothing to sign up for and your data stays in your browser.' },
      { q: 'Does Stilltab have a paid plan?', a: 'No. Everything in Stilltab is free.' },
      { q: 'Does Stilltab work in Firefox or Safari?', a: 'Not yet. Stilltab is a Chrome extension for now.' },
    ],
    guides: ['countdown', 'world-clocks', 'own-photo-video', 'profiles'],
  },
  {
    slug: 'bonjourr-alternative',
    name: 'Bonjourr',
    keyword: 'bonjourr alternative',
    title: 'A Bonjourr alternative with more tools built in',
    description:
      'Stilltab is a free, open source Bonjourr alternative for Chrome with tasks, notes, a calendar and profiles on your new tab. No account.',
    h1: 'A Bonjourr alternative with tasks, notes and a calendar built in',
    intro: [
      'A clock and a search bar are lovely until you want your day on the same page. Stilltab keeps the calm and adds the tools, so your tasks, notes, calendar and focus timer sit next to a beautiful photo.',
      'It is free and open source. It needs no account and everything stays in your browser.',
    ],
    reasons: [
      {
        heading: 'Your whole day on one page',
        body: 'Tasks, notes, a calendar and a Todoist widget live beside your photo, so a new tab becomes the place you start work, not a page you skip.',
      },
      {
        heading: 'Work and home, kept apart',
        body: 'Profiles give work and home their own look, widgets and shortcuts. Screens let you swipe between pages of widgets. Drag a widget from one to another.',
      },
      {
        heading: 'Focus that helps you start',
        body: 'A focus timer with ambient sound that ends on time even with the tab closed. One-minute breathing and a quiet mode that shows only the time.',
      },
      {
        heading: 'Keyboard first',
        body: 'The command palette reaches any action in one keypress. Tab stash parks a whole window for later.',
      },
      {
        heading: 'Yours to keep',
        body: 'Export a backup whenever you like and roll back to earlier versions of your setup. Sync through Chrome if you choose to. No account, ever.',
      },
    ],
    fit: [
      'You want tasks, notes and a calendar on the same page as your photo.',
      'You want separate profiles for work and home.',
      'You want a focus timer and a breathing exercise one click away.',
      'You like open source and want to ask for features and see them land.',
    ],
    limits: 'Stilltab is a Chrome extension for now and has no web version, so it will not fit if you need Firefox.',
    trying:
      'Open the live demo and change anything you like, no install needed. Both are free with no account, so you can also use each for a week and keep the one that fits. Chrome lets only one extension control the new tab, so switching back takes a moment on the extensions page.',
    faq: [
      { q: 'Is Stilltab open source?', a: 'Yes. It is open source under GPL-3.0. You can read the code on GitHub.' },
      { q: 'Does Stilltab need an account?', a: 'No. There is nothing to sign up for and your data stays in your browser.' },
      { q: 'Does Stilltab have tasks and notes?', a: 'Yes. Tasks, notes, a calendar and a Todoist widget are built in and free.' },
      { q: 'Does Stilltab work in Firefox?', a: 'Not yet. Stilltab is a Chrome extension for now.' },
    ],
    guides: ['tasks', 'profiles', 'command-palette', 'focus-timer'],
  },
  {
    slug: 'tabliss-alternative',
    name: 'Tabliss',
    keyword: 'tabliss alternative',
    title: 'A maintained Tabliss alternative for Chrome',
    description:
      'Stilltab is a free, open source Tabliss alternative for Chrome with photos, scenes, tasks, notes and profiles. No account, always improving.',
    h1: 'A Tabliss alternative that is still growing',
    intro: [
      'You wanted a calm new tab with a gorgeous photo. You probably want it to keep getting better too. Stilltab is built for exactly that, with a photo library, animated scenes, themes and a daily photo, plus the tools to get things done.',
      'It is free and open source. It needs no account and your data stays in your browser.',
    ],
    reasons: [
      {
        heading: 'Beautiful from the first tab',
        body: 'A photo library, animated scenes and a daily photo, with themes and accent colours that change the whole page. You can use your own photo or video too.',
      },
      {
        heading: 'More than a pretty page',
        body: 'Tasks, notes, a calendar, countdowns, world clocks and a time tracker are built in, so the page earns its place on your screen.',
      },
      {
        heading: 'Arranged your way',
        body: 'Drag and resize widgets freely and keep work and home in separate profiles. Swipe between screens.',
      },
      {
        heading: 'A guide for every feature',
        body: 'Each feature has a short guide with screenshots, so you can find what Stilltab does without hunting through settings.',
      },
      {
        heading: 'Private and open',
        body: 'No account and no analytics in the extension. The code is open source under GPL-3.0. Feature requests are welcome on GitHub.',
      },
    ],
    fit: [
      'You love a photo-led page but want tasks, notes and a calendar on it.',
      'You want profiles so work and home each get their own page.',
      'You want guides with screenshots for every feature.',
      'You want an open source new tab that is actively improving.',
    ],
    limits: 'Stilltab is a Chrome extension for now, so if you use Firefox you will want to look elsewhere for the moment.',
    trying:
      'Open the live demo to see it first, no install needed. Both are free with no account, so you can run Stilltab for a week and lose nothing. Chrome lets only one extension control the new tab, so going back is a matter of turning one off on the extensions page.',
    faq: [
      { q: 'Is Stilltab free like Tabliss?', a: 'Yes. Stilltab is free and open source under GPL-3.0.' },
      { q: 'Does Stilltab need an account?', a: 'No. There is nothing to sign up for and your data stays in your browser.' },
      { q: 'Can I use my own photos?', a: 'Yes. You can set your own photo or video as the background.' },
      { q: 'Which browsers does Stilltab support?', a: 'Chrome for now.' },
    ],
    guides: ['photo-library', 'live-scenes', 'themes', 'notes'],
  },
]

export const alternativeBySlug = (slug: string) => ALTERNATIVES.find((a) => a.slug === slug)
