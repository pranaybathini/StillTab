import { PROJECT } from '@stilltab/core'
import { Button } from '@stilltab/ui'
import { Block } from './Block'

const feedbackLink = `mailto:${PROJECT.supportEmail}?subject=${encodeURIComponent('Stilltab feedback')}&body=${encodeURIComponent(
  'What would you like Stilltab to do, or do better?\n\n',
)}`

/** Quiet ways to help: feedback goes by email, support is a link. Only here in Settings: never a pop-up, never on the page itself. */
export function SupportSection() {
  return (
    <Block
      title="Feedback and support"
      hint="Missing a feature, or found a bug? Tell me by email. Stilltab is free; if you enjoy it, a donation helps keep it going. Nothing is locked either way."
    >
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => (window.location.href = feedbackLink)}>Send feedback</Button>
        {PROJECT.donateUrl && (
          <Button onClick={() => window.open(PROJECT.donateUrl, '_blank', 'noopener,noreferrer')}>Support Stilltab</Button>
        )}
      </div>
    </Block>
  )
}
