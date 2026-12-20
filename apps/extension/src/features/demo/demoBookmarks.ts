import type { BookmarkNode } from '@stilltab/core'

/** The online demo has no browser to read from, so the Bookmarks widget shows these. They are not editable. */
const folder = (id: string, title: string, sites: [string, string][]): BookmarkNode => ({
  id,
  title,
  children: sites.map(([name, host], i) => ({ id: `${id}-${i}`, title: name, url: `https://${host}/`, dateAdded: 1000 - i })),
})

export const DEMO_BOOKMARKS: BookmarkNode[] = [
  {
    id: 'root',
    title: '',
    children: [
      folder('daily', 'Everyday', [
        ['Gmail', 'mail.google.com'],
        ['YouTube', 'youtube.com'],
        ['Instagram', 'instagram.com'],
        ['Reddit', 'reddit.com'],
        ['Spotify', 'open.spotify.com'],
      ]),
      folder('work', 'Projects', [
        ['Figma', 'figma.com'],
        ['Notion', 'notion.so'],
        ['Linear', 'linear.app'],
        ['GitHub', 'github.com'],
      ]),
      folder('read', 'Read later', [
        ['Wikipedia', 'wikipedia.org'],
        ['Hacker News', 'news.ycombinator.com'],
        ['The Guardian', 'theguardian.com'],
      ]),
    ],
  },
]
