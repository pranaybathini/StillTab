import { hostName, type BookmarkItem } from './bookmarks'

/** Matched on this device from the address alone. A longer entry wins, so docs.google.com is Work and google.com is not. */
const SITES: Record<string, string> = {
  Social:
    'facebook.com instagram.com x.com twitter.com linkedin.com reddit.com threads.net bsky.app mastodon.social tiktok.com snapchat.com pinterest.com discord.com whatsapp.com telegram.org quora.com tumblr.com',
  Work: 'mail.google.com gmail.com calendar.google.com docs.google.com drive.google.com meet.google.com outlook.com outlook.live.com office.com slack.com notion.so figma.com linear.app atlassian.net trello.com asana.com zoom.us teams.microsoft.com dropbox.com airtable.com miro.com canva.com',
  Code: 'github.com gitlab.com bitbucket.org stackoverflow.com stackexchange.com npmjs.com developer.mozilla.org vercel.com netlify.com codepen.io replit.com leetcode.com hackerrank.com docker.com cloudflare.com console.aws.amazon.com console.cloud.google.com',
  Video: 'youtube.com youtu.be netflix.com twitch.tv primevideo.com hotstar.com disneyplus.com vimeo.com hulu.com',
  Music: 'spotify.com soundcloud.com music.apple.com music.youtube.com bandcamp.com gaana.com jiosaavn.com',
  Reading:
    'medium.com substack.com wikipedia.org news.ycombinator.com nytimes.com theguardian.com bbc.com bbc.co.uk theverge.com techcrunch.com thehindu.com indiatimes.com dev.to arstechnica.com',
  Shopping: 'amazon.com amazon.in flipkart.com ebay.com etsy.com myntra.com aliexpress.com walmart.com',
  Money: 'paypal.com zerodha.com groww.in paytm.com wise.com stripe.com moneycontrol.com coinbase.com',
}

export const OTHER_GROUP = 'Other'
export const GROUP_NAMES = Object.keys(SITES)

const BY_HOST = new Map(GROUP_NAMES.flatMap((g) => SITES[g].split(' ').map((host) => [host, g] as const)))

export const suggestGroup = (url: string): string => {
  // en.wikipedia.org, then wikipedia.org.
  const parts = hostName(url).split('.')
  for (let i = 0; i < parts.length - 1; i++) {
    const found = BY_HOST.get(parts.slice(i).join('.'))
    if (found) return found
  }
  return OTHER_GROUP
}

export type BookmarkGroup = { name: string; links: BookmarkItem[] }

/** `chosen` (address to name) wins over the suggestion. Built-in groups come first, then your own, Other last; none empty. */
export const groupBookmarks = (links: readonly BookmarkItem[], chosen: Record<string, string> = {}): BookmarkGroup[] => {
  const byName = new Map<string, BookmarkItem[]>()
  for (const link of links) {
    const url = link.url!
    const name = (Object.hasOwn(chosen, url) && chosen[url]) || suggestGroup(url)
    byName.set(name, [...(byName.get(name) ?? []), link])
  }
  const rank = (name: string) => (name === OTHER_GROUP ? 1000 : GROUP_NAMES.includes(name) ? GROUP_NAMES.indexOf(name) : 500)
  return [...byName].sort(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b)).map(([name, list]) => ({ name, links: list }))
}
