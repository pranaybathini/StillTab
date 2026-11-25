/**
 * Sites that refuse to be shown inside another page (X-Frame-Options or a CSP frame-ancestors rule).
 * A Website widget for one of these starts as a shortcut tile rather than a blank frame. Not exhaustive:
 * any other site can be switched to a tile from the widget itself.
 */
const REFUSES = [
  'google.com',
  'youtube.com',
  'gmail.com',
  'x.com',
  'twitter.com',
  'facebook.com',
  'instagram.com',
  'linkedin.com',
  'reddit.com',
  'github.com',
  'gitlab.com',
  'amazon.com',
  'amazon.in',
  'netflix.com',
  'chatgpt.com',
  'openai.com',
  'claude.ai',
  'notion.so',
  'slack.com',
  'discord.com',
  'whatsapp.com',
  'web.whatsapp.com',
  'outlook.com',
  'live.com',
  'office.com',
  'microsoft.com',
  'apple.com',
  'icloud.com',
  'paypal.com',
  'stackoverflow.com',
  'medium.com',
  'figma.com',
  'trello.com',
  'atlassian.net',
  'zoom.us',
  'spotify.com',
  'twitch.tv',
  'pinterest.com',
  'tiktok.com',
  'flipkart.com',
  'ebay.com',
  'nytimes.com',
  'bbc.com',
  'bbc.co.uk',
  'theguardian.com',
  'canva.com',
  'dropbox.com',
]

export const hostOfUrl = (url: string): string => {
  try {
    return new URL(url).hostname.replace(/^www\./, '').toLowerCase()
  } catch {
    return ''
  }
}

/** True when the site is known to stay blank inside a frame (the host or any parent domain is listed). */
export const refusesFraming = (url: string): boolean => {
  const host = hostOfUrl(url)
  return !!host && REFUSES.some((d) => host === d || host.endsWith(`.${d}`))
}

/** A readable name from an address: "en.wikipedia.org" → "Wikipedia". */
export const siteName = (url: string): string => {
  const parts = hostOfUrl(url).split('.').filter(Boolean)
  const core = parts.length > 2 ? parts[parts.length - 2] : (parts[0] ?? '')
  return core ? core.charAt(0).toUpperCase() + core.slice(1) : ''
}
