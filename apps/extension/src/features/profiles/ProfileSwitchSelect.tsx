import { Select } from '@stilltab/ui'
import { useProfileActions } from './useProfileActions'

/** Compact profile switcher for the Customise header (the dock's quick-switch is hidden while it is open). Hidden with one profile. */
export function ProfileSwitchSelect() {
  const { index, switchTo } = useProfileActions()
  if (!index || index.profiles.length < 2) return null
  return (
    <div className="w-36">
      <Select
        size="sm"
        hideLabel
        label="Profile"
        value={index.activeId}
        options={index.profiles.map((p) => ({ value: p.id, label: p.name }))}
        onChange={(id) => void switchTo(id)}
      />
    </div>
  )
}
