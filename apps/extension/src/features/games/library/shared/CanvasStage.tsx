import type { PointerEventHandler, ReactNode, RefObject } from 'react'

/** The canvas, its "press to start" cover, and an optional touch pad that only shows on touch screens. */
export function CanvasStage({
  canvasRef,
  width,
  height,
  label,
  started,
  startText,
  onStart,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  className = 'w-full max-w-[40rem]',
  children,
}: {
  canvasRef: RefObject<HTMLCanvasElement | null>
  width: number
  height: number
  label: string
  started: boolean
  startText: string
  onStart: () => void
  onPointerDown?: PointerEventHandler<HTMLCanvasElement>
  onPointerMove?: PointerEventHandler<HTMLCanvasElement>
  onPointerUp?: PointerEventHandler<HTMLCanvasElement>
  onPointerCancel?: PointerEventHandler<HTMLCanvasElement>
  className?: string
  children?: ReactNode
}) {
  return (
    <div className="grid justify-items-center gap-3">
      <div className={`relative overflow-hidden rounded-[16px] bg-black/25 ${className}`} style={{ aspectRatio: `${width} / ${height}` }}>
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={label}
          className="block size-full touch-none select-none"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerCancel}
        />
        {!started && (
          <button type="button" onClick={onStart} className="absolute inset-0 grid place-items-center bg-surface-strong/60 text-center">
            <span className="px-4 font-display text-xl text-fg sm:text-2xl">{startText}</span>
          </button>
        )}
      </div>
      {children}
    </div>
  )
}

/** Hold-to-press buttons for touch screens. `flags` holds which are down; read it from the game's update. */
export function TouchPad({ buttons, flags }: { buttons: { id: string; label: string }[]; flags: RefObject<Set<string>> }) {
  return (
    <div className="hidden w-full max-w-md grid-flow-col gap-2 [@media(pointer:coarse)]:grid" role="group" aria-label="Touch controls">
      {buttons.map((b) => (
        <button
          key={b.id}
          type="button"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            flags.current?.add(b.id)
          }}
          onPointerUp={() => flags.current?.delete(b.id)}
          onPointerCancel={() => flags.current?.delete(b.id)}
          className="h-14 touch-none rounded-field bg-surface-sunken text-sm font-medium text-fg active:bg-surface-hover"
        >
          {b.label}
        </button>
      ))}
    </div>
  )
}
