import type { FeedProvider } from '@stilltab/core'

export type GuideTab = { id: FeedProvider; label: string; steps: string[]; note?: string; placeholder: string }

/** Plain-language steps for getting a calendar's private iCal link. Wording follows each product's current menus. */
export const GUIDE_TABS: readonly GuideTab[] = [
  {
    id: 'google',
    label: 'Google',
    placeholder: 'https://calendar.google.com/calendar/ical/…/basic.ics',
    steps: [
      'On a computer, open Google Calendar and click the gear, then Settings.',
      'On the left, under “Settings for my calendars”, click the calendar you want.',
      'Scroll to “Integrate calendar” and copy “Secret address in iCal format”.',
      'Paste it below.',
    ],
    note: 'If that section is missing, your Google Workspace admin may have switched it off.',
  },
  {
    id: 'outlook',
    label: 'Outlook',
    placeholder: 'https://outlook.office365.com/owa/calendar/…/calendar.ics',
    steps: [
      'Open Outlook on the web, click the gear, then Calendar, then Shared calendars.',
      'Under “Publish a calendar”, choose the calendar and “Can view all details”, then Publish.',
      'Copy the ICS link (not the HTML one).',
      'Paste it below.',
    ],
    note: 'Work or school accounts can only do this if the organisation allows publishing.',
  },
  {
    id: 'apple',
    label: 'Apple',
    placeholder: 'webcal://p12-caldav.icloud.com/published/…',
    steps: [
      'In the Calendar app on a Mac, or on iCloud.com, find the calendar in the sidebar.',
      'Right-click it, choose Share Calendar (iCloud.com: the share icon), and tick Public Calendar.',
      'Click Copy Link.',
      'Paste it below. A webcal:// address is fine.',
    ],
    note: 'A public calendar can be read by anyone who has the link, so only share it with Stilltab.',
  },
  {
    id: 'proton',
    label: 'Other',
    placeholder: 'https://calendar.proton.me/api/calendar/v1/url/…',
    steps: [
      'Proton Calendar: Settings, Calendars, then “Share via link”, and copy the link.',
      'Paste it below.',
    ],
    note: 'Stilltab can read calendars from Google, Outlook, iCloud and Proton only. Fastmail and other hosts aren’t supported yet.',
  },
]
