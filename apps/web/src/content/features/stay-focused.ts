import type { Feature } from '../types'

export const stayFocused: Feature[] = [
  {
    slug: 'focus-timer',
    group: 'stay-focused',
    name: 'Focus timer',
    keyword: 'pomodoro timer',
    title: 'Pomodoro timer on your new tab, with calm sounds',
    description:
      'Use a Pomodoro timer on your new tab: 25-minute sessions, short and long breaks, ambient sound, and a notification when time is up, even if the tab is closed.',
    h1: 'A Pomodoro timer that keeps time even when the tab is closed',
    moment: [
      'Two-fifteen, and the report is due at five. You know what a good afternoon looks like: one hour with no messages, and then a break.',
      'A Pomodoro timer helps, if it is easy enough to start that you actually start it.',
    ],
    body: [
      'Open the Focus widget and you see 25:00 and a Start button. Press it, and the ring begins to fill. Along the top, three tabs switch between Focus, Short break and Long break. A skip button moves to the next phase, and a reset button starts again.',
      'Under the timer, a Sound control plays an ambient background while you work: Rain, River, Ocean, Fire, City or White noise. It starts off, and you choose. A line at the bottom counts how many sessions you finished today.',
      'The timer keeps going when you close the tab. Stilltab sets a Chrome alarm, so when the time is up you get a notification, such as “Nice work. Take a breather.” You can change the wording, and turn the break message on or off, on the More tab.',
      'While a session runs, the time also shows in the tab’s title, so you can see how long is left from any other tab.',
    ],
    tip: 'A setup that works: start the timer from the keyboard, so there is no friction. Set the top-left hot corner to “Start focus session”, or press Ctrl+K and type “focus”. Choose a sound, put the phone in another room, and write one task on the page. When the notification arrives, stand up.',
    steps: [
      'Press the Focus button in the dock, then press Start.',
      'Open Sound and choose Rain, River, Ocean, Fire, City or White noise, if you want one.',
      'When it ends, take the break. Use the tabs to switch to Short break or Long break.',
    ],
    good: [
      'Notifications are optional. Chrome asks the first time, and the timer works without them.',
      'Stilltab’s sounds are part of the extension, so they play offline.',
      'To count time against a task, pick it under “Working on” and the Time tracker adds it up.',
    ],
    related: ['breathe', 'time-tracker', 'hot-corners'],
    alt: 'The Focus widget in Stilltab showing a running timer at 24:58 with a Pause button and a sound control',
  },
  {
    slug: 'breathe',
    group: 'stay-focused',
    name: 'Breathe',
    keyword: 'breathing exercise',
    title: 'Breathing exercise on your new tab: box and 4-7-8',
    description:
      'Try a guided breathing exercise on your new tab. Choose box or 4-7-8 breathing, for one, three or five minutes, and follow the circle. Sound is optional.',
    h1: 'A one-minute breathing exercise, right on your new tab',
    moment: [
      'The message you just read made your shoulders rise. You are about to reply, and you can feel that the reply would be sharp.',
      'A one-minute breathing exercise is a good thing to do first, and it is easier when a circle tells you when.',
    ],
    body: [
      'The Breathe widget shows a soft circle that grows and shrinks. Press Begin and follow it. “Breathe in” while it grows, and “Breathe out” while it shrinks, with a short “Hold” where the pattern asks for one.',
      'There are two patterns. Box breathing is four seconds in, four seconds of holding, four seconds out and four seconds of holding. It is a steady pattern used to settle before something stressful. The 4-7-8 pattern is four in, seven held and eight out. The long exhale tends to feel the most calming.',
      'Choose the length too: one minute, three minutes or five. Under the circle, a Guidance sound control is set to silent. Switch it on if you want a soft cue for each phase.',
      'It is not medical advice. It is a short pause with a shape to follow.',
    ],
    tip: 'A setup that works: use a one-minute session before a meeting or a hard email, and a five-minute one when the day has gone wrong. On the Study profile, keep it in the dock beside the countdown. If you want to build a habit, tie it to something you already do, like the end of a focus session.',
    steps: [
      'Press the Breathe button in the dock.',
      'Choose Box or 4-7-8, and 1 min, 3 min or 5 min.',
      'Press Begin and follow the circle. Press Stop when you are done.',
    ],
    good: [
      'Everything runs on your device, with no network.',
      'The guidance sound is off until you turn it on.',
      'If you feel dizzy, stop and breathe normally. If you have a medical condition that affects breathing, check with your doctor first.',
    ],
    related: ['focus-timer', 'gratitude', 'quiet-mode'],
    alt: 'The Breathe widget in Stilltab with a glowing circle, Box and 4-7-8 patterns and a Stop button',
  },
  {
    slug: 'quiet-mode',
    group: 'stay-focused',
    name: 'Quiet mode and screensaver',
    keyword: 'quiet mode',
    title: 'Quiet mode with a movable clock and dock',
    description:
      'Choose Quiet for a movable clock and a bottom dock over your photo. Or let Stilltab go calm, or show a drifting screensaver clock, after a few idle minutes.',
    h1: 'Quiet mode with a movable clock',
    moment: [
      'Some tabs do not need a search box, six shortcuts and a dock. Some tabs need a picture of a lake and the time. That is quiet mode.',
      'Quiet keeps Search and Settings within reach. Turn on auto-hide to show it only when you move to the edge.',
    ],
    body: [
      'There are three ways to get a quiet page. The first is the Quiet layout. On the Layout tab, under Composition, choose Quiet, and the page opens with a movable clock and a bottom dock that holds only Search and Settings. You can turn on auto-hide under Dock. Click the clock to reopen Layout and choose another composition.',
      'Under “Quiet page” on the Layout tab you can also hide the time, or add a focus sound button. The first sound is rain, and you can step through the others.',
      'The second is “Go calm after”, under “When idle”. Choose a time from 1 minute to 60 minutes, or Never. After that long without a key or a mouse move, the page calms down. Any input brings it back.',
      'The third is the style of that calm. Quiet leaves only the time and background visible. Screensaver dims the photo and shows a large clock that drifts slowly across the screen.',
      'You can also toggle the page by hand with a hot corner set to “Hide / show the page”.',
    ],
    tip: 'A setup that works: keep the normal layout on your work screen, and use Quiet on a second screen that you open to rest your eyes. On a big monitor, set “Go calm after” to 5 minutes with the Screensaver style, so your desk looks tidy when you step away.',
    steps: [
      'Open “Make it yours” and go to the Layout tab.',
      'Choose Quiet under Composition, or set “Go calm after” and an idle style.',
      'Click the clock to change the Quiet layout. For idle mode, move the pointer or press a key to wake the page.',
    ],
    good: [
      'The idle setting only watches for keyboard and pointer movement on the Stilltab page. It does not look at anything else.',
      'The screensaver clock drifts slowly to avoid leaving the same pixels lit for a long time.',
      'Motion follows your computer’s reduced motion setting.',
    ],
    related: ['hot-corners', 'layout-and-dock', 'clock-and-fonts'],
    alt: 'Stilltab in quiet mode with only a large clock over a lake photo and the Layout settings closed',
  },
  {
    slug: 'hot-corners',
    group: 'stay-focused',
    name: 'Hot corners',
    keyword: 'hot corners',
    title: 'Hot corners: one mouse move, one action',
    description:
      'Set hot corners on your new tab. Rest the pointer in a corner to start a focus session, hide the page, open settings, jump to search or start a screensaver.',
    h1: 'Hot corners: one move of the mouse, one action',
    moment: [
      'Hands on the mouse, and you want to start a timer. Reaching for the keyboard, finding the shortcut and clicking a button is three steps for something that should be one.',
      'Hot corners make it one: put the pointer in a corner, and wait for a moment.',
    ],
    body: [
      'On the Layout tab, under “Hot corners”, each of the four corners has a menu. The choices are Nothing, Open Customise, Focus search, Start focus session, Hide / show the page and Screensaver. By default every corner does nothing, so you decide.',
      'The pointer has to rest in the corner for about a third of a second. That stops a drive-by from setting anything off. While it waits, a soft quarter-circle fills in the corner, so you can see something is about to happen.',
      'It listens on the page without blocking clicks, so the things in the corners, such as the weather pill, still work as usual.',
      'Some people want this and some find it annoying. It is off by default, and it is one tap per corner to turn it off again.',
    ],
    tip: 'A setup that works: bottom-right for “Start focus session”, because your mouse often ends up there when you are done reading, and top-left for “Hide / show the page” when someone walks up behind you. Keep a corner free of an action if you often rest the mouse there.',
    steps: [
      'Open “Make it yours” and go to the Layout tab.',
      'Scroll to “Hot corners” and choose an action for a corner.',
      'Rest the pointer in that corner for a moment. A quarter-circle fills in, and the action runs.',
    ],
    good: [
      'Hot corners only work on a Stilltab page. They do not change any other tab or your desktop.',
      'They are off until you set one.',
      'They are saved on your device with the rest of your settings.',
    ],
    related: ['quiet-mode', 'focus-timer', 'layout-and-dock'],
    alt: 'The Layout tab in Stilltab showing the Hot corners menus for the four corners of the page',
  },
]
