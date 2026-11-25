import type { Metadata } from 'next'
import Link from 'next/link'
import { Notice } from '@/components/Notice'
import { safeNext } from '@/lib/entitlement'
import { accountsReady } from '@/lib/env'
import { LoginForm } from './LoginForm'

export const metadata: Metadata = { title: 'Sign in', robots: { index: false } }

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const sp = await searchParams
  return (
    <div className="mx-auto grid min-h-[calc(100dvh-4rem)] max-w-md content-center gap-8 px-4 py-16">
      <header className="grid gap-3">
        <h1 className="font-display text-4xl tracking-tight">Sign in</h1>
        <p className="text-fg-muted">
          An account is only for Pro: it holds your plan and the browsers you link. Your tabs, tasks and notes never come here.
        </p>
      </header>
      {sp.error && (
        <Notice tone="error" title="That sign-in link did not work">
          It may have expired or been used already. Ask for a new one below.
        </Notice>
      )}
      {accountsReady() ? (
        <LoginForm next={safeNext(sp.next)} />
      ) : (
        <Notice title="Accounts open with Pro">Sign-in is not switched on yet. Everything in Stilltab works without an account.</Notice>
      )}
      <p className="text-xs text-fg-subtle">
        By continuing you agree to the{' '}
        <Link className="underline" href="/terms">
          terms
        </Link>{' '}
        and{' '}
        <Link className="underline" href="/privacy">
          privacy policy
        </Link>
        .
      </p>
    </div>
  )
}
