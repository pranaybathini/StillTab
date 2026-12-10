'use client'
import { useEffect, useState } from 'react'
import { BookOpenText, Moon, Sun } from '@phosphor-icons/react/dist/ssr'

export const THEME_KEY = 'stilltab-theme'
const THEME_EVENT = 'stilltab-theme-change'
const THEMES = [
  { id: 'light', label: 'Light', Icon: Sun },
  { id: 'dark', label: 'Dark', Icon: Moon },
  { id: 'paper', label: 'Paper', Icon: BookOpenText },
] as const
type Theme = (typeof THEMES)[number]['id']

/** Light, Dark or Paper. Remembered on this device. Dark unless you choose otherwise. */
export function ThemeSwitch({
  compact = false,
  onPhoto = false,
  className = '',
}: {
  compact?: boolean
  onPhoto?: boolean
  className?: string
}) {
  const [theme, setTheme] = useState<Theme | null>(null)
  useEffect(() => {
    const saved = document.documentElement.dataset.theme as Theme | undefined
    setTheme(saved ?? 'dark')
    // every switch on the page (nav, footer, post) shows the same choice
    const on = (e: Event) => setTheme((e as CustomEvent<Theme>).detail)
    window.addEventListener(THEME_EVENT, on)
    return () => window.removeEventListener(THEME_EVENT, on)
  }, [])
  const pick = (t: Theme) => {
    document.documentElement.dataset.theme = t
    window.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: t }))
    try {
      localStorage.setItem(THEME_KEY, t)
    } catch {
      /* private mode: the choice lasts until the page closes */
    }
  }
  return (
    <div
      role="radiogroup"
      aria-label="Colour theme"
      className={`inline-flex items-center gap-0.5 rounded-full p-0.5 ring-1 ${onPhoto ? 'ring-white/25' : 'ring-line'} ${className}`}
    >
      {THEMES.map(({ id, label, Icon }) => {
        const on = theme === id
        return (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={compact ? `${label} theme` : undefined}
            title={`${label} theme`}
            onClick={() => pick(id)}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full text-sm font-medium transition-[background-color,color] duration-200 ${compact ? 'size-8 justify-center' : 'h-9 px-3.5'} ${on ? (onPhoto ? 'bg-white text-black' : 'bg-fg text-bg') : onPhoto ? 'text-white/80 hover:text-white' : 'text-fg-muted hover:text-fg'}`}
          >
            <Icon size={16} weight={on ? 'fill' : 'regular'} aria-hidden />
            {!compact && label}
          </button>
        )
      })}
    </div>
  )
}
