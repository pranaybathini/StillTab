import { useRef, useState } from 'react'
import { Download, RotateCcw, X } from 'lucide-react'
import { Button, Dialog, IconButton, Segmented, useDismiss } from '@stilltab/ui'
import { useToast } from '@/shared/toast/toastStore'
import { ProfileSwitchSelect } from '@/features/profiles/ProfileSwitchSelect'
import { ProfilesSection } from '@/features/profiles/ProfilesSection'
import { AdvancedTab } from '@/features/advanced/AdvancedTab'
import { downloadBackup } from './backup'
import { EarlierVersions } from './EarlierVersions'
import { EraseAllData } from './EraseAllData'
import { resetWorkspace } from './workspaceActions'
import { ImportBackup } from './ImportBackup'
import { AppearanceTab } from './tabs/AppearanceTab'
import { BackgroundTab } from './tabs/BackgroundTab'
import { LayoutTab } from './tabs/LayoutTab'

export type StudioTab = 'background' | 'appearance' | 'layout' | 'profiles' | 'advanced'
const TABS: { value: StudioTab; label: string }[] = [
  { value: 'background', label: 'Photo' },
  { value: 'appearance', label: 'Style' },
  { value: 'layout', label: 'Layout' },
  { value: 'profiles', label: 'Profiles' },
  { value: 'advanced', label: 'More' },
]

type Props = { tab: StudioTab; setTab: (t: StudioTab) => void; onClose: () => void }

/** Studio edits the same workspace the page renders from: every change is live. */
export function Studio({ tab, setTab, onClose }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const [confirmReset, setConfirmReset] = useState(false)
  const [eraseOpen, setEraseOpen] = useState(false)
  useDismiss(ref, onClose, !confirmReset && !eraseOpen)

  return (
    <div
      ref={ref}
      role="dialog"
      aria-label="Customise"
      className="st-surface st-anim-drawer fixed top-3 right-3 bottom-3 z-40 flex w-[min(22rem,calc(100vw-1.5rem))] xl:w-[min(24rem,calc(100vw-1.5rem))] flex-col overflow-hidden st-glass-panel"
    >
      <header className="flex items-center justify-between px-5 pt-5 pb-4">
        <h2 className="font-display text-lg text-fg" style={{ fontVariationSettings: "'opsz' 36, 'SOFT' 100" }}>
          Make it yours
        </h2>
        <div className="flex items-center gap-2">
          <ProfileSwitchSelect />
          <IconButton label="Close" size="sm" onClick={onClose} className="-mr-1.5">
            <X size={16} />
          </IconButton>
        </div>
      </header>
      <div className="px-5 pb-4">
        <Segmented label="Customise section" value={tab} onChange={setTab} options={TABS} />
      </div>
      <div className="st-scroll min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-5 pb-6">
        {tab === 'background' && <BackgroundTab />}
        {tab === 'appearance' && <AppearanceTab />}
        {tab === 'layout' && <LayoutTab />}
        {tab === 'profiles' && <ProfilesSection />}
        {tab === 'advanced' && <AdvancedTab />}
      </div>
      <footer className="flex items-center justify-between gap-2 border-t border-line px-3 py-3">
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" icon={<RotateCcw size={14} />} onClick={() => setConfirmReset(true)}>
            Reset
          </Button>
          <EraseAllData onOpenChange={setEraseOpen} />
        </div>
        <div className="flex items-center gap-1">
          <EarlierVersions />
          <ImportBackup />
          <Button variant="ghost" size="sm" icon={<Download size={14} />} onClick={downloadBackup}>
            Export
          </Button>
        </div>
      </footer>
      <div className="flex justify-center gap-3 border-t border-line px-3 py-2 text-xs text-fg-subtle">
        <a href="https://github.com/pranaybathini/StillTab" target="_blank" rel="noreferrer" className="hover:text-fg">
          GitHub
        </a>
        <a href="https://stilltab.pranaybathini.com/blog" target="_blank" rel="noreferrer" className="hover:text-fg">
          Blog
        </a>
        <a href="https://github.com/pranaybathini/StillTab/issues/new/choose" target="_blank" rel="noreferrer" className="hover:text-fg">
          Report a bug
        </a>
        <a href="https://stilltab.pranaybathini.com/privacy" target="_blank" rel="noreferrer" className="hover:text-fg">
          Privacy
        </a>
      </div>

      <Dialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        title="Reset all profiles and settings?"
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmReset(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={async () => {
                const ok = await resetWorkspace()
                setConfirmReset(false)
                useToast.getState().show({
                  message: ok
                    ? 'Reset. Restore it from Earlier versions if you change your mind'
                    : 'Could not save a safety copy first. Nothing was changed',
                })
              }}
            >
              Reset workspace
            </Button>
          </>
        }
      >
        <p className="text-base text-fg-muted">
          This removes every profile and returns to a single fresh Main with the default look, widgets, shortcuts, tasks and notes. Your
          custom background photo or video is deleted too. A safety copy is saved first, so Earlier versions can bring back your profiles,
          settings and tasks, but not the photo or video.
        </p>
        <p className="text-sm text-fg-subtle">
          Not affected: Calendar and Todoist connections and cached data. To remove those as well, use the bin button, Erase all data.
        </p>
      </Dialog>
    </div>
  )
}
