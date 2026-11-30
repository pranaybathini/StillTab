import { PROJECT } from '@stilltab/core'
import { Button } from '@stilltab/ui'
import { Block } from './Block'

/** A quiet way to support the work. Only here in Settings: never a pop-up, never on the page itself. */
export function SupportSection() {
  if (!PROJECT.donateUrl) return null
  return (
    <Block title="Support Stilltab" hint="Stilltab is free. If you enjoy it, a donation helps keep it going. Nothing is locked either way.">
      <Button onClick={() => window.open(PROJECT.donateUrl, '_blank', 'noopener,noreferrer')}>Donate</Button>
    </Block>
  )
}
