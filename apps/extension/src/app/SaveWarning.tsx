import { useSyncExternalStore } from 'react'
import { retryFailedSave, saveStatus } from '@/shared/platform/storage'

/** Stays on screen while the latest change could not be saved (storage full), so it is never lost without a word. */
export function SaveWarning() {
  const failed = useSyncExternalStore(saveStatus.subscribe, saveStatus.failed)
  if (!failed) return null
  return (
    <div role="alert" className="pointer-events-none fixed inset-x-0 top-4 z-50 flex justify-center px-4">
      <div className="st-surface st-surface-solid pointer-events-auto flex max-w-xl items-center gap-4 py-2.5 pr-2.5 pl-4 text-sm">
        <span className="text-fg">
          Couldn’t save your latest changes: this device’s storage is full. Remove a custom photo or video, or export a backup, then try
          again.
        </span>
        <button
          type="button"
          onClick={() => void retryFailedSave()}
          className="shrink-0 rounded-[10px] bg-surface-sunken px-3 py-1.5 font-medium text-fg hover:bg-surface-hover"
        >
          Try again
        </button>
      </div>
    </div>
  )
}
