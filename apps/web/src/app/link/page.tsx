import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { Notice } from '@/components/Notice'
import { linkCheck } from '@stilltab/core'
import { isLinkCode } from '@/lib/entitlement'
import { accountsReady } from '@/lib/env'
import { currentUser } from '@/lib/supabase/server'

export const metadata: Metadata = { title: 'Link your browser', robots: { index: false } }

/** The extension opens this page with a random code. Approving connects that browser to this account. */
export default async function LinkPage({ searchParams }: { searchParams: Promise<{ code?: string; done?: string; error?: string }> }) {
  const sp = await searchParams
  const wrap = (body: React.ReactNode) => (
    <div className="mx-auto grid min-h-[calc(100dvh-4rem)] max-w-md content-center gap-6 px-4 py-16">{body}</div>
  )
  if (sp.done) {
    return wrap(
      <>
        <h1 className="font-display text-4xl tracking-tight">Linked</h1>
        <p className="text-fg-muted">Go back to your new tab. It will pick up your plan within a few seconds. You can close this page.</p>
      </>,
    )
  }
  if (!accountsReady()) return wrap(<Notice title="Accounts open with Pro">Linking is not switched on yet.</Notice>)
  if (sp.error || !isLinkCode(sp.code)) {
    return wrap(
      <Notice tone="error" title="This link has expired or is not valid">
        Open Settings → Account in Stilltab and choose “Link this browser” again.
      </Notice>,
    )
  }
  const user = await currentUser()
  if (!user) redirect(`/login?next=${encodeURIComponent(`/link?code=${sp.code}`)}`)
  return wrap(
    <>
      <h1 className="font-display text-4xl tracking-tight">Link this browser?</h1>
      <p className="text-fg-muted">
        Stilltab in this browser will be able to see your plan (Free or Pro) as <strong className="text-fg">{user.email}</strong>. It will
        not send your tabs, notes or settings here.
      </p>
      <div className="rounded-3xl bg-surface p-5 ring-1 ring-line">
        <p className="text-sm text-fg-muted">Check that Stilltab shows this code:</p>
        <p className="mt-1 font-mono text-3xl tracking-[0.2em]">{linkCheck(sp.code)}</p>
      </div>
      <p className="text-sm text-fg-subtle">
        Only approve if you just chose “Link this browser” in Stilltab yourself and the codes match. Never approve a link someone sent you.
      </p>
      <form action="/api/device/approve" method="post" className="grid gap-3">
        <input type="hidden" name="code" value={sp.code} />
        <label htmlFor="label" className="text-sm font-medium">
          Name for this browser
        </label>
        <input
          id="label"
          name="label"
          maxLength={60}
          defaultValue="Chrome"
          className="h-12 rounded-[14px] bg-surface px-4 ring-1 ring-line outline-none focus:ring-2 focus:ring-accent"
        />
        <button type="submit" className="h-12 rounded-full bg-accent font-medium text-accent-fg">
          Approve
        </button>
      </form>
    </>,
  )
}
