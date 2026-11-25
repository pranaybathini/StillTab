import { hostOfUrl } from '@stilltab/core'
import { hasOrigin, requestOrigin, revokeOrigin } from '@/shared/platform/network'

/**
 * "Let this site load here": most big sites send headers that forbid being shown inside another page. For a site
 * the person picks, one at a time and from a click, Stilltab asks the browser for that one site's access and adds a
 * rule that removes those headers, only for frames opened from Stilltab's own pages. Nothing else changes: the
 * rule does not touch the site in a normal tab, and handing the access back (or removing the widget) removes it.
 */

type Rule = { id: number; priority: number; action: unknown; condition: { requestDomains?: string[] } }
type Dnr = { updateDynamicRules(o: { addRules?: Rule[]; removeRuleIds?: number[] }): Promise<void>; getDynamicRules(): Promise<Rule[]> }
const chromeApi = () => (globalThis as { chrome?: { declarativeNetRequest?: Dnr; runtime?: { id?: string } } }).chrome

/** Only the installed extension can do this; the web preview has no such API. */
export const canUnblock = (): boolean => !!chromeApi()?.declarativeNetRequest && !!chromeApi()?.runtime?.id

/** The one site the access covers: its exact host, never a wildcard over the web. */
export const originPattern = (url: string): string | null => {
  const host = hostOfUrl(url)
  return host && /^https:\/\//i.test(url) ? `https://${new URL(url).hostname}/*` : null
}

const ruleId = (host: string): number => {
  let h = 7
  for (const ch of host) h = (Math.imul(31, h) + ch.charCodeAt(0)) | 0
  return (Math.abs(h) % 1_000_000) + 1
}

const rule = (host: string, extensionId: string): Rule => ({
  id: ruleId(host),
  priority: 1,
  action: {
    type: 'modifyHeaders',
    responseHeaders: [
      { header: 'x-frame-options', operation: 'remove' },
      { header: 'content-security-policy', operation: 'remove' },
    ],
  },
  condition: { requestDomains: [host], resourceTypes: ['sub_frame'], initiatorDomains: [extensionId] } as Rule['condition'],
})

/** Ask for the site's access. Call straight from a click, before anything is awaited. */
export const askAccess = (url: string): Promise<boolean> => {
  const p = originPattern(url)
  return p ? requestOrigin(p) : Promise.resolve(false)
}

/** Switches the rule on for a site that has been granted access. */
export const applyRule = async (url: string): Promise<boolean> => {
  const api = chromeApi()
  const p = originPattern(url)
  const id = api?.runtime?.id
  if (!api?.declarativeNetRequest || !p || !id || !(await hasOrigin(p))) return false
  const host = new URL(url).hostname
  try {
    await api.declarativeNetRequest.updateDynamicRules({ removeRuleIds: [ruleId(host)], addRules: [rule(host, id)] })
    return true
  } catch {
    return false
  }
}

/** Removes the rule and hands the site's access back. */
export const releaseSite = async (url: string): Promise<void> => {
  const p = originPattern(url)
  if (!p) return
  try {
    await chromeApi()?.declarativeNetRequest?.updateDynamicRules({ removeRuleIds: [ruleId(new URL(url).hostname)] })
  } catch {
    /* nothing to remove */
  }
  await revokeOrigin(p)
}

/** Clean-up at start: rules and access for sites no Website widget uses any more are removed. */
export const pruneSites = async (inUse: readonly string[]): Promise<void> => {
  const api = chromeApi()?.declarativeNetRequest
  if (!api) return
  const keep = new Set(inUse.map((u) => (originPattern(u) ? new URL(u).hostname : '')).filter(Boolean))
  try {
    const stale = (await api.getDynamicRules()).filter((r) => !r.condition.requestDomains?.some((d) => keep.has(d)))
    if (!stale.length) return
    await api.updateDynamicRules({ removeRuleIds: stale.map((r) => r.id) })
    await Promise.all(stale.flatMap((r) => (r.condition.requestDomains ?? []).map((d) => revokeOrigin(`https://${d}/*`))))
  } catch {
    /* best effort */
  }
}
