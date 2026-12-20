import type { Feature } from '../types'

export const organise: Feature[] = [
  {
    slug: 'profiles',
    group: 'organise',
    name: 'Profiles',
    keyword: 'new tab profiles',
    title: 'New tab profiles for work, study and home',
    description:
      'Use new tab profiles to keep work, study and home apart. Each has its own photo, widgets, shortcuts, tasks and style. Make up to eight and switch in a click.',
    h1: 'New tab profiles: one workspace for work, one for home',
    moment: [
      'Saturday, 9:02, and you open a new tab to look up a recipe. The first thing on screen is the sprint board and a task called “Fix invoice export”.',
      'This is what new tab profiles are for. Your weekend should not open onto your Monday.',
    ],
    body: [
      'A profile in Stilltab is a whole separate workspace. Each one keeps its own photo, widgets, shortcuts, tasks and style. When you switch, everything changes together: the page, the widgets and the list of things to do.',
      'You can make up to eight profiles, with names up to 24 characters long. A new profile can start fresh, with nothing in it, or copy the one you are on, which is a quick way to make a variation of a setup you already like.',
      'To switch, press the profile button in the dock. It shows the name of the one you are in, such as “Profile: Main”. You can also open the command palette and type “Switch profile”, or swipe up and down with two fingers on a trackpad. The Profiles tab in settings lists every profile with a Switch button, and a pencil and bin to rename or delete.',
    ],
    tip: 'A setup that works: make three. “Work” gets a quiet photo, the focus timer, your tasks and your calendar. “Study” gets a countdown to your exam and the breathing widget. “Home” gets a bright photo, the weather and a game. Copy “Work” first, then change only what differs.',
    steps: [
      'Open “Make it yours” and go to the Profiles tab.',
      'Under “New profile”, type a name and choose “Start fresh” or “Copy this one”. Stilltab switches to it right away.',
      'Use the profile button in the dock to move between profiles at any time.',
    ],
    good: [
      'Calendar and Todoist connections are shared by all profiles. Everything else is separate.',
      'Export and import cover the current profile only.',
      'Reset removes every profile and your custom photo or video. “Earlier versions” can bring the profiles back, but not the photo or video.',
    ],
    related: ['screens', 'command-palette', 'backup-and-export'],
    alt: 'The Profiles tab in Stilltab listing three profiles named Main, Work and Study, with the Study profile current',
  },
  {
    slug: 'screens',
    group: 'organise',
    name: 'Screens',
    keyword: 'new tab screens',
    title: 'New tab screens: swipe between pages of widgets',
    description:
      'Add up to five new tab screens to every profile. Swipe between pages of widgets, drag a widget from one screen to another, and choose how the pages move.',
    h1: 'New tab screens: swipe between pages of widgets',
    moment: [
      'Task list, timer, calendar, notes, weather box: they all sit on one page. They fit, but only just, and every time you add one the page looks more like a dashboard in a control room.',
      'New tab screens give you more room without more clutter.',
    ],
    body: [
      'A screen is a separate page of widgets. Each profile can have up to five. The first is called Home, and you can add more and rename them with a name of up to 20 characters. Small dots at the bottom of the page show which screen you are on. Click a dot or swipe sideways with two fingers to move.',
      'A widget lives on one screen at a time. To move one, drag it onto another screen. Each screen also keeps its own settings for what shows on the page, so one screen can have the clock and quote while another has only the widgets.',
      'The Switching section controls how a screen arrives. Slide glides the new page in from the side you swiped towards. Fade and Zoom are softer. None changes the page instantly, which is the best choice if you prefer no motion at all.',
    ],
    tip: 'A setup that works: keep the first screen nearly empty, with just the clock, search and shortcuts. Put your day on the second: tasks, calendar and the focus timer. Use the third for something calm, such as notes and the breathing widget. You open to peace, and swipe once for work.',
    steps: [
      'Open “Make it yours”, go to the Profiles tab and scroll to Screens.',
      'Press “Add a screen”, then give it a name.',
      'Swipe sideways, or click the dots at the bottom of the page, to move between screens.',
    ],
    good: [
      'Screens belong to a profile. A second profile has its own set.',
      'Five screens is the limit for each profile.',
      'Stilltab respects your computer’s setting for reduced motion, so the page does not slide if you have asked for less movement.',
    ],
    related: ['profiles', 'layout-and-dock', 'quiet-mode'],
    alt: 'The Profiles tab showing three screens named Home, Screen 2 and Screen 3 with dots at the bottom of the page',
  },
  {
    slug: 'shortcuts',
    group: 'organise',
    name: 'Shortcuts',
    keyword: 'new tab shortcuts',
    title: 'New tab shortcuts: your sites, one click away',
    description:
      'Add new tab shortcuts for the sites you open every day. Drag them into order, group them in folders, and import your bookmarks or top sites if you want.',
    h1: 'New tab shortcuts for the sites you open every day',
    moment: [
      'Count how many times you type “mail” into the address bar today. Then count how many times you type the name of the same four or five other sites.',
      'New tab shortcuts turn that into a single click, and a row of icons you can see.',
    ],
    body: [
      'Below the search box, Stilltab shows a row of shortcut tiles. The page starts with a few examples. Press “Add” at the end of the row to make your own. Give it a web address and a name, and pick an icon. Stilltab uses the site’s own icon, which Chrome already has in its cache.',
      'You can upload your own icon too. On the Style tab, “Shortcut tile opacity” and “Shortcut tile colour” change how the tiles sit on your photo.',
      'To reorder, drag a tile to a new place. To change or delete one, use its edit button. If you want to group them, the dialog has an optional folder name, such as Work or Reading.',
      'Starting from nothing is tedious, so there is a shortcut for that. In the Add dialog you can choose from your bookmarks and top sites. Chrome asks your permission when you click it, and only then.',
    ],
    tip: 'A setup that works: keep to six or seven shortcuts, and make the first three the sites you open before anything else in the morning. Put the rest in folders by profile: your work tools on the Work profile, your reading list on Home. A short row is faster to scan than a long one.',
    steps: [
      'Press “Add” at the end of the shortcut row.',
      'Type a web address and a name. Choose an icon, or let Stilltab fetch the site’s own icon.',
      'Press “Add shortcut”. Drag the tile to put it where you want it.',
    ],
    good: [
      'Shortcuts are saved on your device and belong to the profile you are in.',
      'Reading your bookmarks and top sites is optional. If you say no, Stilltab works the same without them.',
      'Icons come from Chrome’s own cache. You can also choose a letter tile or one of the built-in icons.',
    ],
    related: ['search', 'command-palette', 'profiles'],
    alt: 'The Add a shortcut dialog in Stilltab with fields for web address, name and folder and a grid of icons',
  },
  {
    slug: 'search',
    group: 'organise',
    name: 'Search',
    keyword: 'new tab search bar',
    title: 'New tab search bar that uses your own engine',
    description:
      'Stilltab’s new tab search bar uses your browser’s default search engine, suggests your shortcuts as you type, and opens a site if you type an address.',
    h1: 'A new tab search bar that follows your browser’s search',
    moment: [
      'Chrome already has a search box in the address bar. What you want on a new tab is the same thing, only in the middle of a nice picture.',
      'Stilltab’s new tab search bar does that, and does not change any of your browser settings.',
    ],
    body: [
      'Type into the box and press Enter. Stilltab searches with your browser’s own default search provider, so if you use DuckDuckGo or Bing in Chrome, you get that here too. If your browser does not offer its provider to extensions, Stilltab falls back to a list of Google, DuckDuckGo, Bing and Ecosia, and you pick one in settings.',
      'While you type, a short list of suggestions appears. If what you type matches one of your shortcuts, it shows first with its address, so one more key press opens the site. If you type something that looks like an address, such as “wikipedia.org”, the first option is “Go to site”. Everything else becomes a web search.',
      'A small “/” sits at the right end of the box. Press that key on a new tab and the cursor jumps into the search box, so you can start typing without reaching for the mouse.',
    ],
    tip: 'A setup that works: learn the three-key routine. Press “/”, type the first two letters of a shortcut, press Enter. It is faster than the address bar because the page is already open and the suggestion list only holds your own sites. If you want less on the page, you can hide the search box on one screen with a switch in the Layout tab.',
    steps: [
      'Open a new tab and press “/”, or click the search box.',
      'Type a few letters. Use the arrow keys to choose a suggestion.',
      'Press Enter. If the Layout tab shows a “Search with” choice, use it to pick Google, DuckDuckGo, Bing or Ecosia.',
    ],
    good: [
      'Stilltab does not change your browser’s default search or home page.',
      'Your searches are sent to your search engine and not to Stilltab. There is no Stilltab server.',
      'Suggestions come only from your own shortcuts. No web suggestions are fetched while you type.',
    ],
    related: ['shortcuts', 'command-palette', 'greeting-and-quote'],
    alt: 'The Stilltab search box with the letters gm typed and a suggestion for Gmail listed below it',
  },
  {
    slug: 'command-palette',
    group: 'organise',
    name: 'Command palette',
    keyword: 'command palette',
    title: 'Command palette: calculate, convert, search, jump',
    description:
      'Press Ctrl or Cmd plus K for a command palette. Do sums, convert units, search with !yt-style bangs, add a task, open a widget or switch profile by keyboard.',
    h1: 'A command palette on your new tab, one key away',
    moment: [
      'Somebody asks how many miles 42 kilometres is. You have your hands on the keyboard and a page open. Opening a calculator app would take longer than the answer.',
      'The command palette gives you the answer in the same moment you finish typing.',
    ],
    body: [
      'Press Ctrl+K, or Cmd+K on a Mac, on a Stilltab page, or press the search button in the dock. A box opens in the middle of the page. Type, and results appear in groups.',
      'It does sums, so “12 * (3 + 4)” shows “= 84”. It converts units, so “5 km to mi” and “72 f in c” work. It adds tasks, so “task: book dentist” offers “Add task: book dentist”. It opens and removes widgets, starts the focus timer, jumps to a screen, switches profile and opens any section of the settings.',
      'It also has bangs, which are short codes for searching a particular site. Type “!yt lofi” to search YouTube, “!gh stilltab” for GitHub, “!w moai” for Wikipedia. There are eight built in, including Google, DuckDuckGo, Maps, MDN and npm.',
      'Anything it does not recognise becomes a web search.',
    ],
    tip: 'A setup that works: use it for the three things you do most. Good three to learn are “task: …” for anything that pops into your head mid-meeting, “start focus” for the timer, and a bang for your favourite site. After a week your hands will do it without thinking, and the mouse will feel slow.',
    steps: [
      'Press Ctrl+K (Cmd+K on a Mac) on a new tab.',
      'Type what you want: a sum, “5 km to mi”, “task: buy milk”, “!yt” and a search, or the name of a widget.',
      'Use the arrow keys and press Enter. Press Esc to close the palette.',
    ],
    good: [
      'Sums and conversions run on your device. Nothing is sent anywhere to work them out.',
      'To search your bookmarks and top sites, Chrome asks for permission first. They are read only while the palette is open and are never stored or sent.',
      'Your own bangs are saved on your device. You can keep up to twenty.',
    ],
    related: ['tasks', 'search', 'profiles'],
    alt: 'The Stilltab command palette open with the sum 12 times 3 plus 4 typed in and the answer 84 shown as the top result',
  },
  {
    slug: 'tab-stash',
    group: 'organise',
    name: 'Tab stash',
    keyword: 'save tabs for later',
    title: 'Save tabs for later with the Tab stash widget',
    description:
      'Save tabs for later with Tab stash: park every tab in a window in one click, close them, and reopen the whole set when you are ready. No limit and no account.',
    h1: 'Save tabs for later and clear your window in one click',
    moment: [
      'Thirty tabs are open and nine of them are things you really do want to read. Closing them feels wrong, and leaving them open slows everything down.',
      'This is the moment to save tabs for later, and then close the window.',
    ],
    body: [
      'Tab stash is a widget. Open it and press “Stash this window”. Stilltab saves the title and address of every tab in the current window to a list, and can close them for you at the same time. The list stays in the widget as one named stash, ready to reopen.',
      'A short set of options sits under the button. You can choose to close the tabs after saving, to include pinned tabs, to skip duplicate pages, and to be asked before anything is closed. The confirmation step protects you from closing a window by accident.',
      'You can restore all the tabs in the current window or in a new window, rename a stash, or delete it when you are done. There is no limit to the number of stashes, and no account. They live on your device in the same place as your tasks.',
    ],
    tip: 'A setup that works: stash at the end of the day instead of leaving tabs open overnight. You get a clean window in the morning and a labelled list of what you were doing. Put the Tab stash widget on your Work profile, and the tabs you save there stay with your work.',
    steps: [
      'Open the widget picker in the dock and add “Tab stash”.',
      'Press “Stash this window”. Chrome asks permission the first time.',
      'Come back later and press “Restore all” on the stash, or restore a single tab from the list.',
    ],
    good: [
      'Tab stash needs Chrome’s optional “tabs” permission. Stilltab asks only when you first use it, and you can say no.',
      'The saved list is stored on your device. Stilltab never sends it anywhere.',
      'Stilltab reads the tabs of the current window only, and only when you press the button.',
    ],
    related: ['bookmarks', 'command-palette', 'tasks'],
    alt: 'The Tab stash widget in Stilltab with a Stash this window button and the message No stashes yet',
  },
  {
    slug: 'websites-as-widgets',
    group: 'organise',
    name: 'Websites as widgets',
    keyword: 'website widget',
    title: 'Website widget: keep a page on your new tab',
    description:
      'Add any web page as a website widget on your new tab, in desktop or phone view. If a site will not show inside another page, add it as a shortcut tile instead.',
    h1: 'A website widget: keep a page you check often right on your tab',
    moment: [
      'Every hour you check the same page: a status dashboard, a train timetable, a team calendar. Each time, it costs a tab and a context switch.',
      'A website widget puts that page on your new tab and leaves your tab bar alone.',
    ],
    body: [
      'Press the plus button in the dock, “Add a website”. Type a name and the web address, and a preview appears right in the dialog. Choose “Live page” to show the site inside a widget you can move and resize.',
      'A switch called “Mobile view” shows the site as it looks on a phone. That is often the neatest way to fit a full site into a small widget.',
      'Some sites refuse to be shown inside another page. They are blocking it on purpose, for security. If the preview stays blank, switch to “Shortcut tile”, and Stilltab adds a tile that opens the site in a tab instead.',
      'When a page will not load, or you only want the link, press “Shrink to icon” on the widget. It becomes the site’s icon, and a small button on the icon brings the page back. With two or more websites, the dock shows one icon with a count.',
      'Addresses must start with https, so the page is loaded over a secure connection.',
      'The widget has an “Open in a tab” option and a “Change address” option, so you can change your mind later.',
    ],
    tip: 'A setup that works: put one live page on a second screen, large, as a dashboard. Use mobile view, since phone layouts are designed for narrow spaces. Keep the sites that refuse framing, such as your mail, as shortcut tiles on the first screen.',
    steps: [
      'Press the plus button in the dock to open “Add a website”.',
      'Type a Name and the Web address. Check the preview, and switch on “Mobile view” if you want it.',
      'Press “Add website”. Drag the widget’s edges to resize it.',
    ],
    good: [
      'The page you show is loaded from its own site, like any browser tab. Stilltab does not see or store what is in it.',
      'Use “Open in a tab” on the widget when you want the full site.',
      'The web address is saved on your device with your widgets.',
    ],
    related: ['shortcuts', 'screens', 'tab-stash'],
    alt: 'The Add a website dialog in Stilltab with name and web address fields and options for live page or shortcut tile',
  },
]
