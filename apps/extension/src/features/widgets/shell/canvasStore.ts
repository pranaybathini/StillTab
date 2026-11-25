import { create } from 'zustand'
import type { Rect, Size, WidgetId } from '@stilltab/core'

/** A widget being moved or resized right now. Lives only while the pointer is down. */
export type ActiveEdit = { id: WidgetId; mode: 'move' | 'resize'; rect: Rect }

type CanvasState = {
  /** The layer widgets are positioned in. All rectangles are relative to its top-left. */
  layer: HTMLElement | null
  size: Size
  /** The clock, search and shortcuts: placed widgets never enter this. */
  zones: Rect[]
  /** Where each widget currently is, so others keep clear of it. */
  placed: Partial<Record<WidgetId, Rect>>
  /** Pinned widgets that fit nowhere clear of the zones right now (a small window); the dock shows them instead. */
  unplaced: WidgetId[]
  /** Set once when a drag or resize starts and cleared when it ends (not on every pointer move). */
  active?: ActiveEdit
  /** Screen whose drop target the dragged widget is over (to send the widget there). */
  overScreen?: string
  /** Most recently touched widget, drawn on top. */
  raised?: WidgetId
  /** Briefly outlined after its dock icon is clicked, so you can see where it is. */
  flash?: WidgetId
}

/** Transient canvas state (never persisted). The persisted part is `workspace.placements`. */
export const useCanvas = create<CanvasState>(() => ({ layer: null, size: { w: 0, h: 0 }, zones: [], placed: {}, unplaced: [] }))
