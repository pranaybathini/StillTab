import { useSyncExternalStore } from 'react'
import { EARLY_ACCESS, linkCheck, newLinkCode, verifyEntitlement, type Entitlement, type PlanTier } from '@stilltab/core'
import { secrets } from './secrets'

/**
 * The optional link between this browser and a Stilltab account (only needed for Pro).
 *
 * Flow: the extension makes a random code and opens the website's /link page with it. The user signs in there and
 * approves; meanwhile the extension polls /api/device/poll with the code and receives a device token. It then swaps
 * that token for a signed, 7-day statement of the plan (/api/entitlement), which it checks with the public key built
 * in at build time. Nothing about the workspace is ever sent. Without the build settings, the feature stays hidden.
 *
 * Build settings: WXT_SITE_URL (e.g. https://stilltab.app) and WXT_ENTITLEMENT_PUBLIC_JWK (JSON). No host
 * permission is needed: the site answers this extension's origin with CORS.
 */
const SITE = String(import.meta.env.WXT_SITE_URL ?? '').replace(/\/$/, '')
const PUBLIC_JWK = (() => {
  try {
    return JSON.parse(String(import.meta.env.WXT_ENTITLEMENT_PUBLIC_JWK ?? '')) as JsonWebKey
  } catch {
    return null
  }
})()
export const accountsAvailable = SITE.startsWith('https://') && !!PUBLIC_JWK
export const siteUrl = (path = '') => `${SITE}${path}`

type State = {
  status: 'unlinked' | 'linking' | 'linked'
  entitlement: Entitlement | null
  error?: string
  /** Shown here and on the website, so the user can tell it is their own request. */ check?: string
}
let state: State = { status: 'unlinked', entitlement: null }
const listeners = new Set<() => void>()
const setState = (s: Partial<State>) => {
  state = { ...state, ...s }
  listeners.forEach((l) => l())
}
let pollTimer: number | undefined

const REFRESH_MS = 24 * 60 * 60 * 1000

async function fetchEntitlement(token: string): Promise<'ok' | 'revoked' | 'offline'> {
  try {
    const res = await fetch(siteUrl('/api/entitlement'), {
      method: 'POST',
      headers: { authorization: `Bearer ${token}` },
      credentials: 'omit',
    })
    if (res.status === 401) return 'revoked'
    if (!res.ok) return 'offline'
    const body = (await res.json()) as { token?: string }
    const ent = body.token && PUBLIC_JWK ? await verifyEntitlement(body.token, PUBLIC_JWK) : null
    if (!ent) return 'offline'
    await secrets.set('account-entitlement', body.token!)
    setState({ status: 'linked', entitlement: ent, error: undefined })
    return 'ok'
  } catch {
    return 'offline'
  }
}

/** Load the cached plan, then refresh it in the background if it is a day old. */
export async function loadAccount() {
  if (!accountsAvailable) return
  const [token, cached] = await Promise.all([secrets.get('account-token'), secrets.get('account-entitlement')])
  if (!token) return setState({ status: 'unlinked', entitlement: null })
  const ent = cached && PUBLIC_JWK ? await verifyEntitlement(cached, PUBLIC_JWK) : null
  setState({ status: 'linked', entitlement: ent })
  const issued = ent ? ent.exp * 1000 - 7 * REFRESH_MS : 0
  if (!ent || Date.now() - issued > REFRESH_MS) {
    if ((await fetchEntitlement(token)) === 'revoked') await unlinkAccount()
  }
}

/** Opens the website to approve this browser, then waits (up to 10 minutes) for the approval. */
export function startLinking() {
  if (!accountsAvailable || state.status === 'linking') return
  const code = newLinkCode()
  window.open(siteUrl(`/link?code=${code}`), '_blank', 'noopener')
  setState({ status: 'linking', error: undefined, check: linkCheck(code) })
  const until = Date.now() + 10 * 60_000
  const tick = async () => {
    if (state.status !== 'linking') return
    if (Date.now() > until) return setState({ status: 'unlinked', error: 'The link expired. Try again.' })
    try {
      const res = await fetch(siteUrl('/api/device/poll'), {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ code }),
        credentials: 'omit',
      })
      const body = (await res.json()) as { status?: string; token?: string }
      if (body.status === 'linked' && typeof body.token === 'string') {
        await secrets.set('account-token', body.token)
        await fetchEntitlement(body.token)
        if (state.status === 'linking') setState({ status: 'linked' })
        return
      }
    } catch {
      /* offline: keep trying */
    }
    pollTimer = window.setTimeout(tick, 3000)
  }
  pollTimer = window.setTimeout(tick, 3000)
}

export function cancelLinking() {
  window.clearTimeout(pollTimer)
  if (state.status === 'linking') setState({ status: 'unlinked' })
}

/** Forgets the account on this browser. (Removing it from the account is done on the website.) */
export async function unlinkAccount() {
  window.clearTimeout(pollTimer)
  await Promise.all([secrets.remove('account-token'), secrets.remove('account-entitlement')])
  setState({ status: 'unlinked', entitlement: null })
}

export const useAccount = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => state,
  )

/** The plan in effect. During early access everyone has every feature, so this only drives labels. */
export const usePlan = (): PlanTier => (useAccount().entitlement?.plan === 'pro' ? 'pro' : 'free')
export const useHasPro = () => {
  const plan = usePlan()
  return EARLY_ACCESS || plan === 'pro'
}
