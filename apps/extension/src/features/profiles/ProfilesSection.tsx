import { useState } from 'react'
import { Check, Pencil, Trash2 } from 'lucide-react'
import { MAX_PROFILE_NAME, MAX_PROFILES, type Profile } from '@stilltab/core'
import { Button, Dialog, IconButton, TextField } from '@stilltab/ui'
import { Section } from '@/features/studio/Section'
import { ScreensSection } from '@/features/screens/ScreensSection'
import { ScreenTransitionSection } from '@/features/screens/ScreenTransitionSection'
import { useProfileActions } from './useProfileActions'

/** Disabled buttons drop their fill and get a dashed outline, so they never read as clickable. */
const disabledLook =
  'disabled:border disabled:border-dashed disabled:border-line disabled:bg-transparent disabled:text-fg-subtle disabled:opacity-100! disabled:cursor-not-allowed'

/** Studio > Profiles: each profile is a whole separate workspace, plus its screens and how you switch them. */
export function ProfilesSection() {
  const a = useProfileActions()
  const [renaming, setRenaming] = useState<string>()
  const [draft, setDraft] = useState('')
  const [newName, setNewName] = useState('')
  const [doomed, setDoomed] = useState<Profile>()
  const { index } = a
  if (!index)
    return (
      <>
        <ScreensSection />
        <ScreenTransitionSection />
      </>
    )
  const full = index.profiles.length >= MAX_PROFILES
  const blocked = full || !newName.trim()

  const commitRename = async (id: string) => {
    if (await a.rename(id, draft)) setRenaming(undefined)
  }
  const create = async (mode: 'fresh' | 'duplicate') => {
    if (await a.create(newName, mode)) setNewName('')
  }

  return (
    <>
      <Section title="Profiles" hint="Work, Personal, Study: each keeps its own photo, widgets, shortcuts, tasks and style.">
        <ul className="grid gap-1.5">
          {index.profiles.map((p) => {
            const active = p.id === index.activeId
            return (
              <li key={p.id} className="flex items-center gap-1 rounded-field bg-surface-sunken p-1 pl-3">
                {renaming === p.id ? (
                  <form
                    className="flex min-w-0 flex-1 items-center gap-1"
                    onSubmit={(e) => {
                      e.preventDefault()
                      void commitRename(p.id)
                    }}
                  >
                    <input
                      autoFocus
                      aria-label="Profile name"
                      value={draft}
                      maxLength={MAX_PROFILE_NAME}
                      onChange={(e) => setDraft(e.target.value)}
                      onKeyDown={(e) => e.key === 'Escape' && (e.stopPropagation(), setRenaming(undefined))}
                      className="h-8 min-w-0 flex-1 rounded-control bg-surface-hover px-2 text-base text-fg outline-none"
                    />
                    <IconButton label="Save name" size="sm" type="submit">
                      <Check size={14} />
                    </IconButton>
                  </form>
                ) : (
                  <>
                    <span className="min-w-0 flex-1 truncate text-base text-fg">{p.name}</span>
                    {active ? (
                      <span className="px-2 text-sm text-fg-subtle">Current</span>
                    ) : (
                      <Button size="sm" onClick={() => void a.switchTo(p.id)}>
                        Switch
                      </Button>
                    )}
                    <IconButton
                      label={`Rename ${p.name}`}
                      size="sm"
                      onClick={() => {
                        setRenaming(p.id)
                        setDraft(p.name)
                      }}
                    >
                      <Pencil size={14} />
                    </IconButton>
                    <IconButton
                      label={`Delete ${p.name}`}
                      size="sm"
                      disabled={active || index.profiles.length <= 1}
                      onClick={() => setDoomed(p)}
                    >
                      <Trash2 size={14} />
                    </IconButton>
                  </>
                )}
              </li>
            )
          })}
        </ul>
      </Section>

      <Section title="New profile" hint={full ? `You have ${MAX_PROFILES} profiles, the most allowed.` : 'Switches to it right away.'}>
        <TextField
          label="Name"
          value={newName}
          maxLength={MAX_PROFILE_NAME}
          placeholder="Study"
          disabled={full}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && newName.trim() && void create('fresh')}
        />
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" disabled={blocked} className={disabledLook} onClick={() => void create('fresh')}>
            Start fresh
          </Button>
          <Button disabled={blocked} className={disabledLook} onClick={() => void create('duplicate')}>
            Copy this one
          </Button>
        </div>
        {blocked && (
          <p className="text-sm text-fg-subtle">
            {full ? `Delete a profile first: ${MAX_PROFILES} is the limit.` : 'Type a name to enable these.'}
          </p>
        )}
      </Section>

      <ScreensSection />
      <ScreenTransitionSection />

      <Section title="Good to know">
        <ul className="grid list-disc gap-1 pl-4 text-sm text-fg-subtle">
          <li>Export and import cover the current profile only.</li>
          <li>Calendar and Todoist connections are shared by all profiles.</li>
          <li>
            Reset removes every profile and the custom photo or video; Earlier versions can bring the profiles back, not the photo or video.
          </li>
        </ul>
      </Section>

      <Dialog
        open={!!doomed}
        onClose={() => setDoomed(undefined)}
        title={`Delete ${doomed?.name ?? 'profile'}?`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setDoomed(undefined)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={async () => {
                if (doomed) await a.remove(doomed.id)
                setDoomed(undefined)
              }}
            >
              Delete profile
            </Button>
          </>
        }
      >
        <p className="text-base text-fg-muted">
          Its photo, widgets, shortcuts, tasks and notes are removed from this device. This cannot be undone.
        </p>
      </Dialog>
    </>
  )
}
