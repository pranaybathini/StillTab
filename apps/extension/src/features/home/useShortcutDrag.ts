import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { shortcuts as shortcutRules } from '@stilltab/core'
import { useReducedMotion } from '@stilltab/ui'

export type DragView = { id: string; x: number; y: number; w: number; h: number; offX: number; offY: number }

const MOUSE_SLOP = 6
const TOUCH_HOLD_MS = 320
const TOUCH_SLOP = 10

/**
 * Pointer-based reordering for a wrapped row of tiles. Mouse drags after a few pixels; touch and pen
 * need a short press so scrolling and screen swipes are not hijacked. While dragging, `previewIds`
 * is the order the drop would produce and the tiles glide to it (FLIP, skipped under reduced motion).
 */
export function useShortcutDrag(ids: string[], listRef: RefObject<HTMLUListElement | null>, commit: (id: string, toIndex: number) => void) {
  const reduced = useReducedMotion()
  const [drag, setDrag] = useState<DragView | null>(null)
  const [slot, setSlot] = useState(0)
  const justDragged = useRef(false)
  const idsRef = useRef(ids)
  idsRef.current = ids
  const cancelRef = useRef<(() => void) | null>(null)

  const slotAt = useCallback(
    (id: string, cx: number, cy: number) => {
      const ul = listRef.current
      if (!ul) return 0
      const box = ul.getBoundingClientRect()
      const centres = Array.from(ul.querySelectorAll<HTMLElement>('li[data-sid]'))
        .filter((li) => li.dataset.sid !== id)
        .map((li) => ({ x: li.offsetLeft + li.offsetWidth / 2, y: li.offsetTop + li.offsetHeight / 2, h: li.offsetHeight }))
      return shortcutRules.slotForPoint(centres, cx - box.left, cy - box.top)
    },
    [listRef],
  )

  const onPointerDown = useCallback(
    (e: React.PointerEvent<HTMLElement>, id: string) => {
      if (e.button !== 0 || !e.isPrimary) return
      const li = e.currentTarget.closest('li')
      if (!li) return
      const rect = li.getBoundingClientRect()
      const start = { x: e.clientX, y: e.clientY }
      const touchLike = e.pointerType !== 'mouse'
      let live = false
      let hold: number | undefined

      const begin = (x: number, y: number) => {
        live = true
        document.body.style.userSelect = 'none'
        const view = { id, w: rect.width, h: rect.height, offX: start.x - rect.left, offY: start.y - rect.top }
        setSlot(Math.max(0, idsRef.current.indexOf(id)))
        setDrag({ ...view, x: x - view.offX, y: y - view.offY })
      }
      const move = (ev: PointerEvent) => {
        if (!live) {
          const far = Math.hypot(ev.clientX - start.x, ev.clientY - start.y)
          if (touchLike) {
            if (far > TOUCH_SLOP) stop(false)
          } else if (far > MOUSE_SLOP) begin(ev.clientX, ev.clientY)
          return
        }
        ev.preventDefault()
        setDrag((d) => (d ? { ...d, x: ev.clientX - d.offX, y: ev.clientY - d.offY } : d))
        setSlot(slotAt(id, ev.clientX, ev.clientY))
      }
      const stop = (apply: boolean, ev?: PointerEvent) => {
        window.clearTimeout(hold)
        window.removeEventListener('pointermove', move)
        window.removeEventListener('pointerup', up)
        window.removeEventListener('pointercancel', cancel)
        window.removeEventListener('keydown', key, true)
        cancelRef.current = null
        document.body.style.userSelect = ''
        if (live) {
          if (apply && ev) commit(id, slotAt(id, ev.clientX, ev.clientY))
          // The click that follows a drag must not follow the link.
          justDragged.current = true
          window.setTimeout(() => (justDragged.current = false), 60)
          setDrag(null)
        }
      }
      const up = (ev: PointerEvent) => stop(true, ev)
      const cancel = () => stop(false)
      const key = (ev: KeyboardEvent) => {
        if (ev.key === 'Escape') {
          ev.stopPropagation()
          stop(false)
        }
      }
      window.addEventListener('pointermove', move, { passive: false })
      window.addEventListener('pointerup', up)
      window.addEventListener('pointercancel', cancel)
      window.addEventListener('keydown', key, true)
      cancelRef.current = cancel
      if (touchLike) hold = window.setTimeout(() => begin(start.x, start.y), TOUCH_HOLD_MS)
    },
    [commit, slotAt],
  )

  useEffect(() => () => cancelRef.current?.(), [])

  const previewIds = drag ? withSlot(ids, drag.id, slot) : ids

  // FLIP: remember where every tile sat, and glide from there after the order changes.
  const prev = useRef(new Map<string, { x: number; y: number }>())
  const orderKey = previewIds.join('|')
  useLayoutEffect(() => {
    const ul = listRef.current
    if (!ul) return
    const next = new Map<string, { x: number; y: number }>()
    ul.querySelectorAll<HTMLElement>('li[data-sid]').forEach((li) => {
      const id = li.dataset.sid as string
      const p = { x: li.offsetLeft, y: li.offsetTop }
      next.set(id, p)
      const old = prev.current.get(id)
      if (!reduced && old && (old.x !== p.x || old.y !== p.y) && typeof li.animate === 'function') {
        li.animate([{ transform: `translate(${old.x - p.x}px, ${old.y - p.y}px)` }, { transform: 'none' }], {
          duration: 220,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
        })
      }
    })
    prev.current = next
  }, [orderKey, reduced, listRef])

  return { drag, previewIds, onPointerDown, wasDragged: () => justDragged.current }
}

function withSlot(ids: string[], id: string, slot: number): string[] {
  const rest = ids.filter((x) => x !== id)
  rest.splice(Math.max(0, Math.min(rest.length, slot)), 0, id)
  return rest
}
