import type { Feature } from '../types'

export const yoursAlone: Feature[] = [
  {
    slug: 'backup-and-export',
    group: 'yours-alone',
    name: 'Backup and export',
    keyword: 'back up new tab settings',
    title: 'Back up new tab settings with export and import',
    description:
      'Back up your new tab settings to a file and restore them on any computer. Export your layout, widgets and tasks, import them later, or erase everything safely.',
    h1: 'How to back up new tab settings and move them to a new computer',
    moment: [
      'Getting the page exactly right took a whole weekend: the photo, the clock, the widgets, the two profiles. Then the laptop needs a reset.',
      'You should be able to back up new tab settings the way you back up a document, with a file you can keep.',
    ],
    body: [
      'At the bottom of the settings panel are three buttons: Reset, Import and Export. Press Export and Stilltab saves a file with your settings on your computer. Press Import, choose that file, and everything comes back.',
      'The file holds your layout, style, shortcuts, tasks, notes and widget data for the profile you are using. It is a plain file that you can store wherever you keep other backups. Stilltab never uploads it.',
      'Two things are left out on purpose. Your Todoist token and your calendar link are secrets, so they are not in the file. After an import you paste them again.',
      'There is also a bin button, “Erase all data”. It asks you to type a confirming word before it does anything, so it cannot happen by accident.',
    ],
    tip: 'A setup that works: export once a month, and after any big change, such as a new profile. Name the file with the date and keep it in your documents folder. If you use more than one profile, remember that each export covers the profile you are in, so switch and export each one.',
    steps: [
      'Open “Make it yours” with the sliders button in the dock.',
      'Press Export at the bottom. Save the file somewhere you will find it.',
      'To restore, press Import and choose the file. Check the preview, then confirm.',
    ],
    good: [
      'Export and import cover the current profile only.',
      'Your calendar link and Todoist token are never part of a backup.',
      'A reset removes every profile and your uploaded photo or video. Export first if you want to keep them.',
    ],
    related: ['earlier-versions', 'profiles', 'privacy'],
    alt: 'The More tab of Stilltab with the Reset, Import and Export buttons along the bottom of the settings panel',
  },
  {
    slug: 'sync',
    group: 'yours-alone',
    name: 'Sync',
    keyword: 'sync new tab settings',
    title: 'Sync new tab settings between your computers',
    description:
      'Sync new tab settings between computers using Chrome’s own sync. Turn it on once, choose how a second computer starts, and stop and delete it any time.',
    h1: 'How to sync new tab settings between two computers',
    moment: [
      'Your work laptop has the photo, the clock and the shortcuts just the way you like them. The home computer still shows the plain default page.',
      'You want to sync new tab settings, and you do not want another account to do it.',
    ],
    body: [
      'Stilltab has no account of its own, so it borrows the one you already have. When you turn on sync, it saves a small copy of your settings in Chrome sync, the same place Chrome keeps your bookmarks. Chrome then carries it to every computer where you are signed in.',
      'Sync is off until you ask for it. Open More in the settings panel, find “Sync across devices” and press “Turn on sync”. If nothing has been synced before, your settings go up straight away. If another computer got there first, Stilltab asks how this one should start: use its own settings, use the synced ones, or combine them. Choosing the synced ones keeps an earlier version of your page, so you can undo it.',
      'What travels is the look and the layout: your photo choice, theme, clock, shortcuts, which widgets are on, where they sit, and your custom CSS. What stays behind is anything personal. Tasks, notes, your intention and gratitude lines, the focus timer history, your weather place, calendar and Todoist links, and photos you uploaded are never synced. Each profile is its own workspace, so only the active profile syncs.',
      'If two computers change the same thing, the newest change wins. A shortcut you delete on one is deleted on the others.',
    ],
    tip: 'A setup that works: set up the page on the computer you use most, turn on sync there, then turn it on at home and choose the synced settings. After that, make changes wherever you are. Press “Sync now” if you do not want to wait for the next automatic sync.',
    steps: [
      'Sign in to Chrome and make sure Chrome sync is on.',
      'Open “Make it yours”, go to More, and press “Turn on sync”.',
      'On the second computer, do the same and choose how it should start.',
    ],
    good: [
      'Sync only works while you are signed in to Chrome with sync turned on. Until then, changes stay on that computer.',
      'Tasks, notes, uploaded photos and your calendar and Todoist links are never synced. Use a backup to move those.',
      '“Stop syncing and delete synced copy” removes the copy from your Chrome account. The settings on your computers stay as they are.',
    ],
    related: ['backup-and-export', 'profiles', 'privacy'],
    alt: 'The More tab of Stilltab showing Sync across devices with an Up to date status, a Sync now button and the stop option',
  },
  {
    slug: 'earlier-versions',
    group: 'yours-alone',
    name: 'Earlier versions',
    keyword: 'undo new tab changes',
    title: 'Undo new tab changes with earlier versions',
    description:
      'Undo new tab changes with automatic snapshots. Stilltab keeps your last six versions, so you can go back if a tweak goes wrong and undo the restore too.',
    h1: 'Undo new tab changes when an experiment goes wrong',
    moment: [
      'One evening of changes to the theme, the font, the layout and a dozen small things. In the morning you open a tab and think: it was better yesterday.',
      'You need a way to undo new tab changes that is bigger than one click on one setting.',
    ],
    body: [
      'Stilltab takes snapshots of your settings as you work. At the bottom of the settings panel, the clock-arrow button, “Earlier versions”, opens the list. Each entry shows a date and time and a short summary, such as how many tasks and shortcuts it holds. Press Restore on the one you want.',
      'A message confirms “Earlier version restored” and has an Undo button, so even a restore can be reversed.',
      'Stilltab keeps the six most recent versions, and saves a new one no more often than every fifteen minutes. So a long evening of tweaking leaves a few safe points, not a flood of tiny ones.',
      'It is a safety net for your settings, not a long archive. For something you want to keep for years, use Export.',
    ],
    tip: 'A setup that works: before a big redesign, open Earlier versions and note the newest entry. Experiment freely. If you hate the result, go back to that entry. For something you really care about, export a file first, because the six-version list only reaches back so far.',
    steps: [
      'Press the clock-arrow button, “Earlier versions”, at the bottom of the settings panel.',
      'Choose a version from the list and press Restore.',
      'If that was not what you wanted, press Undo in the message that appears.',
    ],
    good: [
      'Snapshots are kept on your device only, and include your settings, not your uploaded photo or video.',
      'The list holds up to six versions, taken at least fifteen minutes apart.',
      'A full reset removes your profiles, and earlier versions can bring them back.',
    ],
    related: ['backup-and-export', 'profiles', 'themes'],
    alt: 'The Earlier versions dialog in Stilltab listing an automatic snapshot with a Restore button',
  },
  {
    slug: 'privacy',
    group: 'yours-alone',
    name: 'Privacy',
    keyword: 'private new tab',
    title: 'A private new tab: what Stilltab keeps and sends',
    description:
      'A private new tab, explained plainly. Stilltab keeps your data on your device, with no account, analytics or server, and only contacts a service you use.',
    h1: 'A private new tab: what it keeps, and what it sends',
    moment: [
      'A new tab is the page you see more than any other. It is also a page that could, if it wanted, watch what you do.',
      'A private new tab is one where you do not need to take its word for it, so here is the full list.',
    ],
    body: [
      'Your tasks, notes, settings and layout are stored in your browser, on your device. Stilltab has no accounts, no ads, no analytics and no server of its own. Nobody at Stilltab can see your data, because it never reaches us.',
      'A few features talk to other services, and only when you use them. Weather asks Open-Meteo for a forecast. If you use your location, BigDataCloud turns it into a city name. The daily photo, if you turn it on, comes from Wikimedia Commons. If you connect Todoist or a calendar, Stilltab talks to those. Each of those services sees your IP address, like any website you visit.',
      'Chrome shows one prompt when you install: to detect your location. Stilltab reads it only when you press “Use my location” in Weather. Other permissions, such as notifications, bookmarks and tabs, are optional and are requested at the moment you use the feature. There is no permission to read every website you visit.',
      'Custom CSS cannot load anything from the web, and the extension has no remote code.',
    ],
    tip: 'A setup that works: if you want the smallest footprint, remove the Weather widget, leave the daily photo off, and do not connect any outside service. Then Stilltab makes no network requests at all for your normal use. You can add things back one by one when you want them.',
    steps: [
      'Open the widget picker in the dock and remove Weather if you do not want a forecast.',
      'Leave the Daily photo off, which is its default, on the Photo tab.',
      'Read the full privacy policy on this site. It names every service and every permission.',
    ],
    good: [
      'Backups are files you save yourself. Stilltab does not upload them.',
      'Your calendar link and Todoist token stay on your device and are not part of backups.',
      'Stilltab does not change your browser’s search or home page, and it does not apply in Incognito windows.',
    ],
    related: ['weather', 'backup-and-export', 'daily-photo'],
    alt: 'Stilltab’s new tab page with a photo, clock, search box and shortcuts and nothing else on the screen',
  },
]
