/**
 * Honest "alternative to X" pages. Every claim about another product comes from its own site or repository, checked in
 * December 2026. Prices and plans change, so review these before each release. Unknown is left out rather than guessed.
 */
export type Alternative = {
  /** URL slug under /alternatives. */
  slug: string
  /** The product people are leaving or comparing against. */
  name: string
  /** The phrase people search for. Must appear in the title and the h1. */
  keyword: string
  /** Page title without the site suffix. */
  title: string
  description: string
  h1: string
  /** Two short paragraphs that say plainly who this is for. */
  intro: string[]
  /** What the other product does well, then where Stilltab differs. */
  sections: { heading: string; paragraphs: string[] }[]
  stayWith: string[]
  switchIf: string[]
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
      'A free and open source Momentum alternative for Chrome. No account and countdowns, world clocks and your own photos cost nothing.',
    h1: 'A free Momentum alternative that never asks you to sign up',
    intro: [
      'Momentum has a lovely idea at its centre, which is one photo and one thing to focus on each day. Plenty of people use it for years and it is a fair choice if that is all you want from a new tab.',
      'Then a day comes when you want a countdown to a holiday or a clock for a colleague in another time zone and you find those sit behind Plus at $39.95 a year. Stilltab is an open source new tab for Chrome that includes them for free with no account, which is the reason this page exists.',
    ],
    sections: [
      {
        heading: 'What Momentum does well',
        paragraphs: [
          'Momentum shows a daily photo with a quote and a mantra and keeps a single focus for the day. It also has focus tools such as a Pomodoro timer and a site blocker. The free plan works without an account if you choose to stay logged out. It runs on Chrome, Firefox, Edge and Safari as well as on iOS.',
          'Plus adds integrations with tools such as Asana, Todoist, Trello, GitHub and ClickUp, which is useful if your tasks already live in one of them.',
        ],
      },
      {
        heading: 'Where Stilltab is different',
        paragraphs: [
          'Stilltab has no account at all, so there is nothing to log into and nothing to lose. Your tasks, notes and settings stay in your browser because Stilltab has no server to send them to. The code is open source under GPL-3.0, so anyone can read exactly what it does.',
          'Several things Momentum keeps in Plus are free here, such as countdowns, world clocks, your own photo or video as a background and a time tracker. Stilltab also has tasks, notes, a calendar and a Todoist widget, along with tab stash, profiles for work and home and screens you can swipe between. A command palette puts any action one keypress away and a small game room is there for the gaps between things.',
        ],
      },
    ],
    stayWith: [
      'You use Firefox or Safari or want the same page on your phone, because Stilltab is Chrome only for now.',
      'You want integrations with tools such as Asana or Trello on the page itself.',
      'You enjoy the daily quote and mantra and like a page that is chosen for you.',
    ],
    switchIf: [
      'You do not want an account for something you open a hundred times a day.',
      'You want countdowns, world clocks and your own photos without paying for them.',
      'You like being able to read the source of what you install and to raise an issue when something is missing. Feature requests are welcome.',
      'You want your page arranged around your own work with profiles and screens.',
    ],
    trying:
      'Nothing carries over from Momentum automatically, so plan on a few minutes to pick a photo, add your tasks and set your intention for the day. Chrome lets only one extension control the new tab, so going back is a matter of turning one off on the extensions page.',
    faq: [
      {
        q: 'Is there a free alternative to Momentum?',
        a: 'Yes. Stilltab is free and open source and needs no account and it keeps countdowns, world clocks and your own photos free. Bonjourr and TablissNG are also free and open source and the compare page shows how all of them differ.',
      },
      { q: 'Does Stilltab need an account?', a: 'No. There is nothing to sign up for and your data stays in your browser.' },
      { q: 'Does Stilltab work in Firefox or Safari?', a: 'Not yet. Stilltab is a Chrome extension for now.' },
      {
        q: 'How much does Momentum Plus cost?',
        a: 'Plus was $39.95 a year when this page was written in December 2026. Check Momentum’s own site for the current price.',
      },
    ],
    guides: ['countdown', 'world-clocks', 'own-photo-video', 'profiles'],
  },
  {
    slug: 'bonjourr-alternative',
    name: 'Bonjourr',
    keyword: 'bonjourr alternative',
    title: 'A Bonjourr alternative with more tools built in',
    description:
      'A free and open source Bonjourr alternative for Chrome. Tasks, notes, a calendar and profiles on your new tab, with no account.',
    h1: 'A Bonjourr alternative for when you want more on your new tab',
    intro: [
      'Bonjourr is a minimalist start page with an iOS-inspired look and it is free and open source. If a calm clock, a search bar and a few links are all you want from a new tab, it does that beautifully so there is little reason to change.',
      'Some people end up wanting a little more from the same page, such as a to-do list, notes or a calendar that sits next to the photo. That is the gap Stilltab fills while keeping the same values of no account and open source code.',
    ],
    sections: [
      {
        heading: 'What Bonjourr does well',
        paragraphs: [
          'Bonjourr is light and quick and has a clean iOS-style design with dynamic backgrounds and a search bar that works with any search engine. It offers an analog clock with several faces, weather, quick links and a Pomodoro timer and it supports custom CSS and fonts in many languages.',
          'It runs on Chrome, Firefox and Edge and has a web version you can try before installing. It describes itself as privacy focused with no generative AI and it has around 2,200 stars on GitHub.',
        ],
      },
      {
        heading: 'Where Stilltab is different',
        paragraphs: [
          'Stilltab treats the new tab as a small daily workspace. It has tasks, notes and a calendar along with countdowns, world clocks and a time tracker. You can group them into profiles for work and home or into screens you swipe between. A command palette puts any action one keypress away and tab stash saves your open tabs for later.',
          'It is open source under GPL-3.0 and needs no account. You can export a backup at any time and restore earlier versions of your setup.',
        ],
      },
    ],
    stayWith: [
      'You want the lightest page possible with as little on it as you can get.',
      'You use Firefox or want a web version.',
      'You enjoy shaping the page with your own CSS and fonts, which Bonjourr is built for.',
    ],
    switchIf: [
      'You want tasks, notes and a calendar on the same page as your photo.',
      'You want separate profiles for work and home.',
      'You want a focus timer with ambient sound and a one-minute breathing exercise.',
      'You would like to ask for a feature and have it looked at. Feature requests are welcome on GitHub.',
    ],
    trying:
      'Both are free and neither needs an account, so the cheapest test is to use each for a week. Chrome lets only one extension control the new tab, so switching back takes a moment on the extensions page.',
    faq: [
      { q: 'Is Stilltab open source like Bonjourr?', a: 'Yes. Both are open source under GPL-3.0.' },
      { q: 'Does Stilltab need an account?', a: 'No. There is nothing to sign up for and your data stays in your browser.' },
      {
        q: 'Does Stilltab work in Firefox?',
        a: 'Not yet. Stilltab is a Chrome extension for now, while Bonjourr also runs on Firefox and Edge.',
      },
      {
        q: 'What is the best Bonjourr alternative?',
        a: 'It depends on what you miss. Stilltab suits people who want tasks, notes and a calendar on the page. TablissNG suits people who want a widget-based page on Firefox as well as Chrome.',
      },
    ],
    guides: ['tasks', 'profiles', 'command-palette', 'focus-timer'],
  },
  {
    slug: 'tabliss-alternative',
    name: 'Tabliss',
    keyword: 'tabliss alternative',
    title: 'A Tabliss alternative for Chrome and how TablissNG compares',
    description:
      'The original Tabliss has stopped getting updates. See how TablissNG and Stilltab compare as free open source new tabs with no account.',
    h1: 'A Tabliss alternative and how it compares with TablissNG',
    intro: [
      'Tabliss was a favourite for a calm new tab with a good photo and a few widgets. The original project has stopped getting updates, which is why a maintained fork called TablissNG exists and it is worth a look before you pick anything else.',
      'Stilltab is a different take for people who want the same calm and the same open source spirit with more tools built in.',
    ],
    sections: [
      {
        heading: 'What TablissNG does well',
        paragraphs: [
          'TablissNG keeps the Tabliss idea and adds to it. It brings widgets such as a time tracker, top sites and bookmarks. It also offers backgrounds from sources like Wikimedia Image of the Day and NASA, support for videos and GIFs and a Free Move mode that lets you drag widgets wherever you like.',
          'It runs on Firefox, Chrome and Edge and has a web version and it is GPL-3.0 like the original.',
        ],
      },
      {
        heading: 'Where Stilltab is different',
        paragraphs: [
          'Stilltab leans toward being a small daily workspace. It ships a photo library, animated scenes and a daily photo, with themes and accent colours that change the whole page. On top of that it has tasks, notes, a calendar, profiles, screens and a focus timer with ambient sound.',
          'Everything stays in your browser and nothing needs an account. Like TablissNG it is open source under GPL-3.0.',
        ],
      },
    ],
    stayWith: [
      'You use Firefox or want a web version.',
      'You like placing widgets exactly where you want them with Free Move.',
      'You enjoy backgrounds from Wikimedia or NASA.',
    ],
    switchIf: [
      'You want tasks, notes and a calendar built into the page.',
      'You want profiles so work and home each get their own page.',
      'You would like short guides with screenshots for every feature.',
      'You want to ask for a feature and have it looked at. Feature requests are welcome on GitHub.',
    ],
    trying:
      'Both are free with no account, so you can try Stilltab for a week and lose nothing. Chrome lets only one extension control the new tab, so going back is a matter of turning one off on the extensions page.',
    faq: [
      {
        q: 'Is Tabliss still maintained?',
        a: 'The TablissNG project says the original stopped getting updates and TablissNG is a maintained fork of it. Check each repository for the latest activity.',
      },
      { q: 'Is Stilltab free like Tabliss?', a: 'Yes. Stilltab is free and open source under GPL-3.0.' },
      { q: 'Does Stilltab need an account?', a: 'No. There is nothing to sign up for and your data stays in your browser.' },
      { q: 'Which browsers does Stilltab support?', a: 'Chrome for now. TablissNG also runs on Firefox and Edge.' },
    ],
    guides: ['photo-library', 'live-scenes', 'themes', 'notes'],
  },
]

export const alternativeBySlug = (slug: string) => ALTERNATIVES.find((a) => a.slug === slug)
