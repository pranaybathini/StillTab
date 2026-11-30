import { PAID_PLANS } from '@stilltab/core'
import { CssSection } from './CssSection'
import { NotificationsSection } from './NotificationsSection'
import { TabSection } from './TabSection'
import { SyncSection } from '@/features/sync/SyncSection'
import { AccountSection } from '@/features/account/AccountSection'
import { SupportSection } from './SupportSection'

export function AdvancedTab() {
  return (
    <>
      <TabSection />
      <NotificationsSection />
      <CssSection />
      <SyncSection />
      {PAID_PLANS && <AccountSection />}
      <SupportSection />
    </>
  )
}
