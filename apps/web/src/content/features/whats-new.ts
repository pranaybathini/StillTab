import type { Feature } from '../types'

const published = '2026-12-20'

export const whatsNew: Feature[] = [
  {
    slug: 'whats-new-0-2',
    group: 'whats-new',
    published,
    name: 'Stilltab 0.2',
    keyword: 'stilltab 0.2',
    title: 'Stilltab 0.2: make your new tab your own',
    description:
      'See what Stilltab 0.2 lets you build: a glass new tab, coloured shortcuts, a quiet page for focus, grouped bookmarks and websites as small icons.',
    h1: 'Stilltab 0.2: what you can make your new tab do',
    moment: [
      'One new tab cannot suit everyone. Some people want glass and widgets, and some want a lake, the time and nothing else.',
      'Stilltab 0.2 lets you have either, and most things in between.',
    ],
    body: [
      'Start with the look. Search, shortcuts, the dock and widgets share one glass style, so your photo shows through all of them. Set how strong the search and dock tint is, how solid widgets are, and what colour the shortcut tiles take. Or switch glass off for thin outlines.',
      'Then decide how much is on the page. The Game Room button and the Add tile can be hidden. Quiet mode strips the page to a clock, search and settings, with a rain sound if you want it, or hides the time as well.',
      'For your links, the new Bookmarks widget sorts sites into Social, Work, Video and more, as a list or as icons. A website you keep open can shrink to its own icon and sit wherever you like.',
      'The pictures below are the real extension, each set up in a different way. Profiles let you keep several of these and switch between them. Nothing here needs an account, and you can change your mind at any time.',
    ],
    gallery: [
      {
        shot: 'setup-glass',
        alt: 'Stilltab with glass search, shortcuts, dock, tasks and notes over green hills',
        caption: 'Glass everywhere: search, shortcuts, dock and widgets over your photo.',
      },
      {
        shot: 'setup-colour',
        alt: 'Stilltab with warm coloured shortcut tiles over a city at dusk',
        caption: 'Shortcut tiles in your own colour, as solid or as faint as you like.',
      },
      {
        shot: 'setup-quiet',
        alt: 'Stilltab in quiet mode with a large clock, a rain sound control and the dock',
        caption: 'Quiet mode for focus: the time, a rain sound, search and settings.',
      },
      {
        shot: 'setup-bookmarks',
        alt: 'The wide Bookmarks widget with folders at the side and sites in groups',
        caption: 'Bookmarks in groups, with your folders beside them.',
      },
      {
        shot: 'website-icons',
        alt: 'Two website icons placed on a Stilltab new tab',
        caption: 'Websites as small icons, placed where you want them.',
      },
    ],
    tip: 'A setup that works: keep three profiles. Give one glass and widgets for work, one Quiet with rain for reading, and one plain page with only search for calls where you share your screen.',
    steps: [
      'Open “Make it yours” from the dock and go to the Style tab.',
      'Pick a theme, then set the glass and tile sliders.',
      'On the Layout tab, choose what stays on the page.',
    ],
    good: [
      'The update asks for no new permissions. Bookmarks stay optional.',
      'Your profiles, widgets, shortcuts, photos and tasks carry over.',
      'Settings belong to the profile you are in, so experiments stay there.',
    ],
    related: ['glass-new-tab', 'focus-new-tab', 'bookmark-groups'],
    alt: 'The Stilltab 0.2 new tab with the grouped Bookmarks widget over a photo',
  },
  {
    slug: 'glass-new-tab',
    group: 'whats-new',
    published,
    name: 'Glass look',
    keyword: 'glass new tab',
    title: 'Glass new tab: clear, coloured or switched off',
    description:
      'Build a glass new tab: search, shortcuts, widgets and settings let your photo through. Pick tile colours, set opacity, or switch the glass off.',
    h1: 'A glass new tab you can colour, tune or switch off',
    moment: [
      'You pick a photo you love and then cover it with grey boxes. Half the mountain is behind your to-do list.',
      'On a glass new tab the photo stays in view, even where things sit on top of it.',
    ],
    body: [
      'Search is the first thing you see. The bar is a clear pane with a thin line of light on its edge, so the photo carries on behind your words. “Search and dock opacity” sets how much tint it has, and the dock follows the same slider.',
      'Shortcuts are tiles of the same glass. “Shortcut tile colour” takes any colour you like, and “Shortcut tile opacity” decides how strong it is. A faint white suits most photos. A warm clay or a deep teal can tie the row to a sunset or the sea.',
      'Widgets have their own look. “Glass” frosts them, “Clear” lets more through, “Solid” closes them up and “Tinted” washes them with your accent colour. With Glass chosen, “Glass opacity” sets how much of the photo comes through.',
      'The settings panel is glass too, so you can watch the page change behind it while you move a slider. Themes sit above all this: Calm, Paper, Midnight, Bloom and Mono each set the panels, accent and clock font in one click.',
      'Glass is a choice. Turn off “Glass effect” and the blur and shine go. Search, dock and tiles become flat, see-through shapes with thin outlines, and widgets and settings turn solid. Your colours and layout stay as you left them.',
    ],
    gallery: [
      {
        shot: 'setup-colour',
        alt: 'Glass search bar and warm clay shortcut tiles over a city at dusk',
        caption: 'Shortcuts in warm clay, under a clear search bar.',
      },
      {
        shot: 'setup-teal',
        alt: 'Glass search bar and deep teal shortcut tiles over a lake',
        caption: 'The same tiles in deep teal, to match a lake.',
      },
      {
        shot: 'setup-widgets',
        alt: 'Tasks and notes widgets in the tinted style over green hills',
        caption: 'Widgets in the tinted style, picked up from the accent colour.',
      },
      {
        shot: 'setup-controls',
        alt: 'The Style tab with the glass switch and opacity sliders',
        caption: 'The settings panel, with the switch, sliders and tile colour.',
      },
      {
        shot: 'setup-flat',
        alt: 'The same kind of page with glass off and thin outlines',
        caption: 'Glass switched off: flat shapes and thin outlines.',
      },
    ],
    tip: 'A setup that works: on a busy photo, raise the widget opacity and leave the search bar light. On a calm one, lower everything and give the tiles a colour picked from the picture.',
    steps: [
      'Open “Make it yours” and go to the Style tab.',
      'Drag the opacity sliders while you watch the page.',
      'Choose a tile colour, or turn “Glass effect” off.',
    ],
    good: [
      'The settings panel follows the glass switch, but has no opacity slider of its own.',
      'Bright photos can wash out pale text. Raise the opacity or pick a darker photo.',
      'Each profile keeps its own look, so you can try things on a spare one.',
    ],
    related: ['widget-looks', 'themes', 'whats-new-0-2'],
    alt: 'Stilltab with glass search, shortcuts, dock and widgets over a photo of green hills',
  },
  {
    slug: 'focus-new-tab',
    group: 'whats-new',
    published,
    name: 'A page for focus',
    keyword: 'focus new tab',
    title: 'Focus new tab: quiet page, rain, no games',
    description:
      'Set up a focus new tab: hide the games and extra buttons, or go fully quiet with a clock, a rain sound and just search and settings in the dock.',
    h1: 'A focus new tab with less on it',
    moment: [
      'You open a tab to check one thing. There is a game button, a row of sites and a quote, and ten minutes go by.',
      'A focus new tab takes away what pulls at you and keeps what you came for.',
    ],
    body: [
      'Take things off one at a time. On the Layout tab you can hide the Game Room button, the “Add” tile, the quote, the greeting and the shortcuts. Games are there for a break, and are optional.',
      'For less still, choose Quiet. The page becomes your photo and a clock you can drag anywhere. The dock keeps only Search and Settings, so there is no row of widgets or games to tempt you. Under “Quiet page” you can add a focus sound button, which starts with rain and steps through other sounds.',
      'You can hide the time too. Then there is only the picture and the dock, which is a good page for long writing sessions.',
      'Your tasks, timer and notes are not lost. They come back the moment you leave Quiet. If you would rather not see even the two dock buttons, turn on auto-hide.',
      'Profiles make this practical. Keep your busy page as it is and build the quiet one beside it. Switching takes a click, and neither one changes the other.',
    ],
    gallery: [
      {
        shot: 'setup-clean',
        alt: 'Stilltab with no games button, Add tile or quote, only clock, search and shortcuts',
        caption: 'No Game Room button, no Add tile, no quote.',
      },
      {
        shot: 'setup-silent',
        alt: 'Stilltab in quiet mode with only a photo, sound button and two dock buttons',
        caption: 'Quiet with the time hidden.',
      },
    ],
    tip: 'A setup that works: make a profile called “Deep work” with Quiet on and the sound button showing. Switch to it when you sit down, and switch back when you want your tasks.',
    steps: [
      'Open “Make it yours” and go to the Layout tab.',
      'Switch off what you do not want, or choose Quiet for search and settings only.',
      'Under “Quiet page”, set Time and Focus sounds.',
    ],
    good: [
      'Sounds play only after you press the button.',
      'The sounds are bundled, so nothing is streamed.',
      'Your tasks and widgets are kept while they are out of sight, and come back when you leave Quiet.',
    ],
    related: ['quiet-mode', 'focus-timer', 'glass-new-tab'],
    alt: 'Stilltab in quiet mode with a large clock over a misty ridge and a rain sound button',
  },
  {
    slug: 'bookmark-groups',
    group: 'whats-new',
    published,
    name: 'Bookmark groups',
    keyword: 'bookmark groups',
    title: 'Bookmark groups on your new tab, by website',
    description:
      'Bookmark groups sort your saved sites into Social, Work, Video and more on your new tab. Make your own groups too, and your Chrome folders stay put.',
    h1: 'Bookmark groups that sort your saved sites for you',
    moment: [
      'Your bookmarks bar has a folder called “New folder”, another called “stuff”, and three hundred links nobody will file.',
      'Bookmark groups let you find things without tidying any of that first.',
    ],
    body: [
      'Open the Bookmarks widget and it shows your saved sites under plain names: Social, Work, Code, Video, Music, Reading, Shopping and Money. Stilltab picks the group from the web address. A site it does not know goes under Other.',
      'The chips along the top show one group at a time. In a wide widget the groups sit side by side in columns. While all of them are on screen, each one lists its first six, and “more” opens the rest.',
      'The guess is only a start. Right-click any bookmark and choose “Change group…”. Pick another group, or type a new name such as “Daily” or “Trip”. Choose “Automatic, from the website” to undo it.',
      'Nothing here moves your folders. Groups are a second way of looking at the same bookmarks, saved inside Stilltab. Open “Folders” whenever you want the layout you built in Chrome.',
      'Prefer pictures to a list? Press the grid button beside the search box. You get the same groups as icons, with your starred sites first.',
    ],
    gallery: [
      {
        shot: 'setup-bookmarks',
        alt: 'The wide Bookmarks widget with folders at the side and sites in groups',
        caption: 'Made wide, the widget shows your folders beside the groups.',
      },
    ],
    tip: 'A setup that works: make one group of your own for what you open each morning, and keep it to six sites so it never needs a “more” link. Leave everything else to the automatic groups.',
    steps: [
      'Add “Bookmarks” from the widget picker and press “Show my bookmarks”.',
      'Right-click a bookmark and choose “Change group…”.',
      'Type a new group name, save, and press its chip.',
    ],
    good: [
      'Sorting happens on your device, from a list built into Stilltab. No address is looked up online.',
      'Your choices belong to the profile you are in.',
      'Reading bookmarks is an optional Chrome permission, and you can take it back at any time.',
    ],
    related: ['bookmarks', 'shortcuts'],
    alt: 'The Bookmarks widget showing saved sites under Social, Work and Code group headings',
  },
  {
    slug: 'website-icons',
    group: 'whats-new',
    published,
    name: 'Website icons',
    keyword: 'website icon widget',
    title: 'Website icon widget: any site, one small tile',
    description:
      'Turn a website widget into a website icon widget with one click. Place it anywhere on your new tab, and bring the live page back whenever you like.',
    h1: 'A website icon widget you can put anywhere on the page',
    moment: [
      'You add your mail as a widget and get a grey box. The site will not let itself be shown inside another page, and no setting of yours will change its mind.',
      'A website icon widget is the tidy way out: keep the spot, lose the box.',
    ],
    body: [
      'Every website widget now has a “Shrink to icon” button in its header. Press it and the widget becomes a small tile with the site’s own icon. Click the tile to open the site in this tab.',
      'You can drag the tile anywhere on the page, so it can sit beside the clock or in a corner, apart from the shortcut row. Making a widget very small by hand does the same thing.',
      'To get the page back, point at the tile and press the small expand button at its top right. The address is remembered, so there is nothing to type again. Unpinning the tile takes it off the page.',
      'If you keep two or more websites, the dock does not fill up with them. It shows one button with a count, and that opens a short list where you can show or remove each one.',
    ],
    tip: 'A setup that works: put three tiles in a row under your tasks, for the sites that belong to that work. Keep the shortcut row for the places you go all day, whatever you happen to be doing.',
    steps: [
      'Press the plus button in the dock and add a website.',
      'In the widget’s header, press “Shrink to icon”.',
      'Drag the tile to where you want it.',
    ],
    good: [
      'The icon comes from Chrome’s own cache, so it appears after you have visited the site.',
      'A site that refuses to be framed still will. The tile opens it directly instead.',
      'The address is saved on your device with your widgets.',
    ],
    related: ['websites-as-widgets', 'shortcuts'],
    alt: 'Two website icon tiles placed on a Stilltab new tab over a photo',
  },
]
