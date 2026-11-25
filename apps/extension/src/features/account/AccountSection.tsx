import { useEffect } from 'react'
import { ExternalLink } from 'lucide-react'
import { EARLY_ACCESS } from '@stilltab/core'
import { Button } from '@stilltab/ui'
import { Section } from '@/features/studio/Section'
import { accountsAvailable, cancelLinking, loadAccount, siteUrl, startLinking, unlinkAccount, useAccount } from '@/shared/platform/account'

/** Settings → More → Account. Hidden in builds without a website configured. */
export function AccountSection() {
  const { status, entitlement, error, check } = useAccount()
  useEffect(() => {
    void loadAccount()
  }, [])
  if (!accountsAvailable) return null
  const pro = entitlement?.plan === 'pro'
  return (
    <Section
      title="Account"
      hint={
        EARLY_ACCESS
          ? 'Every Pro feature is open to everyone during early access. An account is only for buying Pro.'
          : 'Only needed for Pro. Your tasks, notes and settings stay on this device.'
      }
    >
      {status === 'linked' ? (
        <div className="grid gap-3">
          <p className="text-sm text-fg">
            Linked · <span className="font-medium">{pro ? 'Pro' : 'Free'}</span>
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="secondary"
              icon={<ExternalLink size={14} />}
              onClick={() => window.open(siteUrl('/account'), '_blank', 'noopener')}
            >
              Manage
            </Button>
            <Button size="sm" variant="ghost" onClick={() => void unlinkAccount()}>
              Unlink this browser
            </Button>
          </div>
        </div>
      ) : status === 'linking' ? (
        <div className="grid gap-3">
          <p className="text-sm text-fg-muted">
            Approve this browser on the page that just opened, if it shows the code{' '}
            <span className="font-mono font-semibold text-fg">{check}</span>. This updates by itself.
          </p>
          <Button size="sm" variant="ghost" onClick={cancelLinking}>
            Cancel
          </Button>
        </div>
      ) : (
        <div className="grid gap-3">
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="primary" onClick={startLinking}>
              Link this browser
            </Button>
            <Button
              size="sm"
              variant="ghost"
              icon={<ExternalLink size={14} />}
              onClick={() => window.open(siteUrl('/pricing'), '_blank', 'noopener')}
            >
              See Pro
            </Button>
          </div>
          {error && <p className="text-sm text-fg-muted">{error}</p>}
        </div>
      )}
    </Section>
  )
}
