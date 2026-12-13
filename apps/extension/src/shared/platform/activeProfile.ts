/**
 * The id of the active profile. It keys the things a profile keeps outside its workspace: the custom photo, its credit and the
 * custom video. "main" until the profile index has loaded, which is the id a first install gets.
 */
let active = 'main'

export const activeProfileId = (): string => active

/** Returns true when the active profile actually changed. */
export const setActiveProfileId = (id: string): boolean => {
  const changed = id !== active
  active = id
  return changed
}
