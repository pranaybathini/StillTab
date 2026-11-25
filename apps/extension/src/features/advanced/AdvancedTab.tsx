import { CssSection } from './CssSection'
import { NotificationsSection } from './NotificationsSection'
import { TabSection } from './TabSection'
import { SyncSection } from '@/features/sync/SyncSection'
import { AccountSection } from '@/features/account/AccountSection'

export function AdvancedTab() {
  return (
    <>
      <TabSection />
      <NotificationsSection />
      <CssSection />
      <SyncSection />
      <AccountSection />
    </>
  )
}
