'use client'
import { GoogleLogo } from '@phosphor-icons/react'
import { useState } from 'react'
import { supabaseBrowser } from '@/lib/supabase/browser'

/** Email link or Google. No passwords to leak. */
export function LoginForm({ next }: { next: string }) {
  const [email, setEmail] = useState('')
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const redirect = () => `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`

  const sendLink = async (e: React.FormEvent) => {
    e.preventDefault()
    setState('sending')
    const { error } = await supabaseBrowser().auth.signInWithOtp({ email, options: { emailRedirectTo: redirect() } })
    setState(error ? 'error' : 'sent')
  }

  if (state === 'sent') {
    return (
      <div role="status" className="rounded-3xl bg-surface p-6 ring-1 ring-line">
        <p className="font-medium">Check your email</p>
        <p className="mt-1 text-sm text-fg-muted">We sent a sign-in link to {email}. It works once and expires in an hour.</p>
      </div>
    )
  }
  return (
    <div className="grid gap-5">
      <button
        type="button"
        onClick={() => supabaseBrowser().auth.signInWithOAuth({ provider: 'google', options: { redirectTo: redirect() } })}
        className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-surface-2 font-medium hover:bg-surface"
      >
        <GoogleLogo size={18} weight="bold" aria-hidden /> Continue with Google
      </button>
      <div className="flex items-center gap-3 text-xs text-fg-subtle">
        <span className="h-px flex-1 bg-line" /> or <span className="h-px flex-1 bg-line" />
      </div>
      <form onSubmit={sendLink} className="grid gap-3">
        <label htmlFor="email" className="text-sm font-medium">
          Email
        </label>
        <input
          id="email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="h-12 rounded-[14px] bg-surface px-4 ring-1 ring-line outline-none focus:ring-2 focus:ring-accent"
          placeholder="you@example.com"
        />
        <button
          type="submit"
          disabled={state === 'sending'}
          className="h-12 rounded-full bg-accent font-medium text-accent-fg disabled:opacity-60"
        >
          {state === 'sending' ? 'Sending…' : 'Email me a sign-in link'}
        </button>
        {state === 'error' && (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            That did not work. Check the address and try again in a minute.
          </p>
        )}
      </form>
    </div>
  )
}
