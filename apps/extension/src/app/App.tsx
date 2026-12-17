import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { Background } from '@/features/home/Background'
import { Clock } from '@/features/home/Clock'
import { DailyCredit } from '@/features/home/DailyCredit'
import { SoundToggle } from '@/features/home/SoundToggle'
import { customBackground, customCredit } from '@/shared/platform/storage'
import { Search } from '@/features/home/Search'
import { Shortcuts } from '@/features/home/Shortcuts'
import { Toast } from '@/shared/toast/Toast'
import { SaveWarning } from '@/app/SaveWarning'
import { TopBar } from '@/features/home/TopBar'
import { Studio, type StudioTab } from '@/features/studio/Studio'
import { Dock } from '@/features/widgets/shell/Dock'
import { CANVAS_MIN_WIDTH, type CornerAction, type DockAlign, type IdleMode, type WidgetId } from '@stilltab/core'
import { cn, useIdle, useMediaQuery } from '@stilltab/ui'
import { useWeatherSync } from '@/features/widgets/weather/useWeatherSync'
import { Canvas } from '@/features/widgets/shell/Canvas'
import { ScreenSlide } from '@/features/screens/ScreenSlide'
import { ScreenDropTargets } from '@/features/screens/ScreenDropTargets'
import { useScreenNav } from '@/features/screens/useScreenNav'
import { useBackground, useCanvasInk, useResolvedAppearance } from '@/state/selectors'
import { useWorkspace } from '@/state/store'
import { FocusWatcher } from '@/features/widgets/focus/FocusWatcher'
import { CornerHint, useHotCorners } from '@/features/shell/useHotCorners'
import { useIdleMode } from '@/features/shell/useIdleMode'
import { Screensaver } from '@/features/shell/Screensaver'
import { CommandPalette } from '@/features/palette/CommandPalette'
import { GameRoom } from '@/features/games/GameRoom'
import { DemoBar } from '@/features/demo/DemoBar'
import { isDemo } from '@/shared/platform/asset'

/** A cell of a three-part row: left, centre and right. */
const CELL: Record<DockAlign, string> = { left: 'justify-start', center: 'justify-center', right: 'justify-end' }

export default function App() {
  const appearance = useResolvedAppearance()
  const ink = useCanvasInk()
  const bg = useBackground()
  const accent = useWorkspace((s) => s.accent)
  const widgetStyle = useWorkspace((s) => s.widgetStyle)
  const glassOpacity = useWorkspace((s) => s.glassOpacity)
  const shortcutOpacity = useWorkspace((s) => s.shortcutOpacity)
  const shortcutColor = useWorkspace((s) => s.shortcutColor)
  const clockFont = useWorkspace((s) => s.clockFont)
  const layout = useWorkspace((s) => s.layout)
  const showSearch = useWorkspace((s) => s.showSearch)
  const showShortcuts = useWorkspace((s) => s.showShortcuts)
  const focusRef = useRef<HTMLDivElement>(null)
  const topRef = useRef<HTMLDivElement>(null)
  const dockRef = useRef<HTMLDivElement>(null)
  const demoRef = useRef<HTMLDivElement>(null)
  // What widgets keep clear of (hard zones): the top bar, the dock, the focus area (clock, greeting, quote, search,
  // shortcuts) and, in the online demo, its bar.
  const zoneRefs = useMemo(() => [topRef, dockRef, focusRef, demoRef], [])
  const dock = useWorkspace((s) => s.dock)
  const idleSetting = useWorkspace((s) => s.idle)
  const hotCorners = useWorkspace((s) => s.hotCorners)
  const startFocus = useWorkspace((s) => s.startFocus)
  const resumeFocus = useWorkspace((s) => s.resumeFocus)
  const set = useWorkspace((s) => s.set)
  useWeatherSync()

  const [studio, setStudio] = useState<StudioTab | null>(null)
  const [openWidget, setOpenWidget] = useState<WidgetId | null>(null)
  const [weatherOpen, setWeatherOpen] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [gamesOpen, setGamesOpen] = useState(false)
  const canvasOn = useMediaQuery(`(min-width: ${CANVAS_MIN_WIDTH}px)`)

  const quiet = layout === 'quiet'
  const busy = !!studio || !!openWidget || weatherOpen || pickerOpen || paletteOpen || gamesOpen
  // Quiet opens with only the time showing; any movement brings the rest back for a few seconds.
  const idle = useIdle(2800, quiet && !busy, true)
  // Calm mode: from the idle timer, or asked for by a hot corner (`forced`). Any input ends it.
  const idleCalm = useIdleMode(idleSetting.minutes, !busy)
  const [forced, setForced] = useState<IdleMode | null>(null)
  const calm: IdleMode | null = forced ?? (idleCalm ? idleSetting.mode : null)
  const screensaver = calm === 'screensaver'
  useScreenNav(canvasOn && !studio)
  const hideChrome = (quiet && idle) || calm !== null
  const align = layout === 'anchored' ? 'start' : 'center'

  useEffect(() => {
    if (!forced) return
    const since = Date.now()
    const origin = { x: -1, y: -1 }
    const exit = () => setForced(null)
    // A pointer that is merely settling after the corner dwell must not end it at once.
    const onMove = (e: PointerEvent) => {
      if (origin.x < 0) Object.assign(origin, { x: e.clientX, y: e.clientY })
      if (forced === 'screensaver' && Date.now() - since > 1000 && Math.hypot(e.clientX - origin.x, e.clientY - origin.y) > 24) exit()
    }
    const events = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const
    events.forEach((e) => window.addEventListener(e, exit))
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => {
      events.forEach((e) => window.removeEventListener(e, exit))
      window.removeEventListener('pointermove', onMove)
    }
  }, [forced])

  const openStudio = (tab: StudioTab = 'background') => {
    setForced(null)
    setOpenWidget(null)
    setWeatherOpen(false)
    setPickerOpen(false)
    setStudio(tab)
    set('hintDismissed', true)
  }

  const onCorner = (a: CornerAction) => {
    if (a === 'studio') openStudio()
    else if (a === 'toggle-quiet') setForced((f) => (f ? null : 'quiet'))
    else if (a === 'screensaver') setForced('screensaver')
    else if (a === 'search') document.querySelector<HTMLInputElement>('[role="search"] input')?.focus()
    else if (a === 'focus-start') {
      const f = useWorkspace.getState().focus
      if (f.status === 'idle') startFocus()
      else if (f.status === 'paused') resumeFocus()
    }
  }
  const armedCorner = useHotCorners(hotCorners, onCorner, !studio && calm === null)

  const chrome = cn('transition-opacity duration-700 ease-calm', hideChrome && 'pointer-events-none opacity-0')
  const pinnedFade = cn(chrome, 'transition-[opacity,visibility] duration-300', openWidget && 'invisible pointer-events-none opacity-0')

  const creditSide: DockAlign = dock.position === 'bottom' && dock.align === 'left' ? 'right' : 'left'
  // Repaints when the photo (and so its credit) is replaced or the profile changes.
  useSyncExternalStore(customBackground.subscribe, customBackground.get)
  const savedCredit = bg.kind === 'custom' ? customCredit.get() : null
  const credit: ReactNode = (
    <p className="st-canvas-text hidden min-w-0 shrink truncate text-xs text-canvas-subtle sm:block">
      {bg.kind === 'photo' ? (
        <>
          {bg.title}, from{' '}
          <a href="https://unsplash.com" className="underline decoration-canvas-line underline-offset-2 hover:text-canvas-muted">
            Unsplash
          </a>
        </>
      ) : bg.kind === 'custom' ? (
        savedCredit ? (
          <a
            href={savedCredit.url}
            target="_blank"
            rel="noreferrer noopener"
            className="underline decoration-canvas-line underline-offset-2 hover:text-canvas-muted"
          >
            {savedCredit.text}
          </a>
        ) : (
          'Your photo'
        )
      ) : bg.kind === 'daily' ? (
        <DailyCredit />
      ) : null}
    </p>
  )
  const dockEl = (
    <Dock
      open={openWidget}
      setOpen={(id) => {
        setOpenWidget(id)
        if (id) setWeatherOpen(false)
      }}
      picker={pickerOpen}
      setPicker={(v) => {
        setPickerOpen(v)
        if (v) setWeatherOpen(false)
      }}
      onCustomise={(tab) => openStudio(tab)}
      onSearch={() => setPaletteOpen(true)}
      onGames={() => setGamesOpen(true)}
      pinnedVisible={canvasOn}
      zoneRef={dockRef}
    />
  )

  return (
    <div
      id="st-root"
      data-appearance={appearance}
      data-accent={accent}
      data-widget-style={widgetStyle}
      style={{ ['--st-glass-opacity' as string]: `${Math.round(glassOpacity * 100)}%`, ['--st-shortcut-opacity' as string]: `${shortcutOpacity * 100}%`, ['--st-shortcut-color' as string]: shortcutColor }}
      data-clock-font={clockFont}
      data-ink={ink}
      className="relative h-full overflow-clip"
    >
      <Background />
      <FocusWatcher />

      {canvasOn && (
        <ScreenSlide>
          <Canvas zoneRefs={zoneRefs} className={pinnedFade} />
        </ScreenSlide>
      )}

      <div className="grid h-full grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)_auto] gap-4 p-[var(--st-edge)]">
        <div className={cn('grid grid-cols-[1fr_auto_1fr] items-start gap-4', chrome)}>
          {(['left', 'center'] as const).map((a) => (
            <div
              key={a}
              className={cn(
                'flex gap-3',
                CELL[a],
                // On a phone the demo bar takes the whole first row, so the weather is not squeezed out.
                isDemo && a === 'center' && 'max-sm:col-[1/-1] max-sm:row-start-1',
                isDemo && a === 'left' && 'max-sm:col-start-1 max-sm:row-start-2',
              )}
            >
              {dock.position === 'top' && dock.align === a && dockEl}
              {isDemo && a === 'center' && (
                <div ref={demoRef}>
                  <DemoBar onProfiles={() => openStudio('profiles')} />
                </div>
              )}
            </div>
          ))}
          <div className={cn('flex items-start justify-end gap-3', isDemo && 'max-sm:col-start-3 max-sm:row-start-2')}>
            {dock.position === 'top' && dock.align === 'right' && dockEl}
            <div ref={topRef}>
              <TopBar
                weatherOpen={weatherOpen}
                setWeatherOpen={(v) => {
                  setWeatherOpen(v)
                  if (v) {
                    setOpenWidget(null)
                    setPickerOpen(false)
                  }
                }}
              />
            </div>
          </div>
        </div>

        <main
          id="st-screen-main"
          className={cn('flex min-h-0 min-w-0', layout === 'anchored' ? 'items-end pb-2 sm:pl-2' : 'items-center justify-center pb-[4vh]')}
        >
          <div
            ref={focusRef}
            data-zone-content
            className={cn(
              'st-anim-fade grid w-full max-w-[var(--st-column)] grid-cols-[minmax(0,1fr)] gap-[clamp(1.5rem,4.5vh,2.5rem)]',
              align === 'center' ? 'justify-items-center' : 'justify-items-start',
            )}
          >
            <div data-zone-part className={cn('transition-opacity duration-700 ease-calm', screensaver && 'opacity-0')}>
              <Clock align={align} bare={quiet && idle} />
            </div>
            {(showSearch || showShortcuts) && (
              <div
                className={cn(
                  'grid w-full grid-cols-[minmax(0,1fr)] gap-[clamp(1.25rem,3.5vh,2rem)]',
                  align === 'center' ? 'justify-items-center' : 'justify-items-start',
                  chrome,
                )}
              >
                {showSearch && <Search />}
                {showShortcuts && <Shortcuts align={align} />}
              </div>
            )}
          </div>
        </main>

        <div className={cn('grid grid-cols-[1fr_auto_1fr] items-end gap-4', chrome)}>
          <div
            className={cn('flex min-w-0 max-sm:col-[1/-1]! max-sm:row-start-2!', CELL[creditSide])}
            style={{ gridColumn: creditSide === 'left' ? 1 : 3 }}
          >
            <SoundToggle />
            {credit}
          </div>
          {(['left', 'center', 'right'] as const).map((a) =>
            dock.position === 'bottom' && dock.align === a ? (
              <div
                key={a}
                className={cn('flex max-sm:col-[1/-1]!', CELL[a])}
                style={{ gridColumn: a === 'left' ? 1 : a === 'center' ? 2 : 3, gridRow: 1 }}
              >
                {dockEl}
              </div>
            ) : null,
          )}
        </div>
      </div>

      {canvasOn && <ScreenDropTargets />}
      {screensaver && <Screensaver />}
      <CornerHint corner={armedCorner} />
      {gamesOpen && <GameRoom onClose={() => setGamesOpen(false)} />}
      {studio && <Studio tab={studio} setTab={setStudio} onClose={() => setStudio(null)} />}
      <CommandPalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        host={{
          openStudio,
          openWidget: (id) => {
            setForced(null)
            setStudio(null)
            setWeatherOpen(false)
            setPickerOpen(false)
            setOpenWidget(id)
          },
          openWeather: () => {
            setOpenWidget(null)
            setPickerOpen(false)
            setWeatherOpen(true)
          },
          quietNow: () => setForced((f) => (f ? null : 'quiet')),
          screensaverNow: () => setForced('screensaver'),
          canvasOn,
        }}
      />
      <Toast />
      <SaveWarning />
    </div>
  )
}
