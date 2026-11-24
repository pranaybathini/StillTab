import type { PauseReason } from '@stilltab/core'

/** Plain-language reasons shown when syncing is paused or could not start. */
export const PAUSE_COPY: Record<PauseReason, string> = {
  'newer-format':
    'Your synced settings were saved by a newer version of Stilltab. Update the extension on this device to keep syncing. Nothing was changed.',
  'newer-app':
    'Your synced settings were saved by a newer version of Stilltab. Update the extension on this device to keep syncing. Nothing was changed.',
  unavailable:
    'This browser is not giving Stilltab access to sync right now. It will try again by itself. Check that you are signed in to Chrome with sync turned on.',
  'rate-limited': 'You are changing things faster than Chrome allows syncing. Stilltab will catch up in about a minute.',
  'storage-full': 'Chrome sync has no room left for these settings. Remove some shortcuts or custom CSS, then try Sync now.',
  error: 'Something went wrong while syncing. Stilltab will try again; your settings on this device are safe.',
}

export const WHAT_IS_SYNCED = [
  'Photo choice, theme, accent, clock and quote style, tab title and icon',
  'Layout: dock, hot corners, idle mode, screen transition',
  'Shortcuts (a shortcut deleted on one device is deleted on the others)',
  'Which widgets are on, their screens and positions, your own widgets, countdown, timer lengths, weather unit',
  'Custom CSS',
]

export const WHAT_IS_NOT_SYNCED = [
  'Tasks, notes, daily intention and gratitude',
  'Focus timer and its history',
  'Your weather location, calendar and Todoist links and keys',
  'Photos or videos you uploaded',
  'Which profile is active, and the other profiles (each profile is its own workspace)',
]
