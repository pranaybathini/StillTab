export const DOCK_POSITIONS = ['bottom', 'top'] as const
export const DOCK_ALIGNS = ['left', 'center', 'right'] as const
export type DockPosition = (typeof DOCK_POSITIONS)[number]
export type DockAlign = (typeof DOCK_ALIGNS)[number]
export type DockSettings = { position: DockPosition; align: DockAlign; autoHide: boolean; minimal?: boolean }

export const defaultDock = (): DockSettings => ({ position: 'bottom', align: 'right', autoHide: false })

/** Distance (px) from the dock's screen edge at which an auto-hidden dock slides in, and the larger one at which it leaves again. */
export const DOCK_REVEAL_PX = 56
export const DOCK_HIDE_PX = 160

/** Whether the pointer is close enough to the dock's edge to show it (more forgiving once it is already shown). */
export const dockRevealed = (y: number, viewH: number, position: DockPosition, alreadyShown: boolean): boolean => {
  const distance = position === 'top' ? y : viewH - y
  return distance <= (alreadyShown ? DOCK_HIDE_PX : DOCK_REVEAL_PX)
}
