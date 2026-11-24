import { useEffect, useMemo, useRef, useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { CSS_REMOVAL_LABELS, MAX_CSS_LENGTH, sanitizeCss } from '@stilltab/core'
import { Button, cn } from '@stilltab/ui'
import { useWorkspace } from '@/state/store'
import { Block } from './Block'

/** The stable hooks: custom properties set on `#st-root` (which also carries data-appearance, data-accent and data-ink). */
const TOKENS: [string, string][] = [
  ['--st-clock-ink', 'clock colour'],
  ['--st-canvas-fg', 'text on the photo'],
  ['--st-accent', 'accent colour'],
  ['--st-surface', 'widget and menu panels'],
  ['--st-fg', 'text on panels'],
  ['--st-radius-surface', 'panel corner radius'],
  ['--st-radius-tile', 'shortcut tile radius'],
  ['--st-font-ui', 'interface typeface'],
  ['--st-text-clock', 'clock size'],
  ['--st-edge', 'distance from the window edge'],
]

const EXAMPLE = '#st-root {\n  --st-clock-ink: #ffd9a0;\n  --st-radius-surface: 8px;\n}'
const DEBOUNCE_MS = 300

export function CssSection() {
  const saved = useWorkspace((s) => s.customCss)
  const set = useWorkspace((s) => s.set)
  const [draft, setDraft] = useState(saved)
  const lastWritten = useRef(saved)

  // Live preview: apply the sanitized draft shortly after typing stops.
  useEffect(() => {
    const t = window.setTimeout(() => {
      lastWritten.current = sanitizeCss(draft).css
      if (lastWritten.current !== saved) set('customCss', lastWritten.current)
    }, DEBOUNCE_MS)
    return () => window.clearTimeout(t)
    // `saved` is deliberately not a dependency: only typing should schedule a write.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft, set])

  // Follow outside changes (reset, backup import, another tab) but not our own writes.
  useEffect(() => {
    if (saved !== lastWritten.current) {
      lastWritten.current = saved
      setDraft(saved)
    }
  }, [saved])

  const removed = useMemo(() => sanitizeCss(draft).removed, [draft])

  return (
    <Block title="Custom CSS" hint="Restyle the page with your own stylesheet. It applies as you type.">
      <textarea
        aria-label="Custom CSS"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        maxLength={MAX_CSS_LENGTH}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        placeholder={EXAMPLE}
        rows={9}
        className="st-scroll min-h-32 w-full resize-y rounded-field border border-transparent bg-surface-sunken p-3 font-mono text-xs leading-relaxed text-fg outline-none placeholder:text-fg-subtle hover:bg-surface-hover focus:border-line-strong focus:bg-surface-hover"
      />
      <div className="flex items-center justify-between gap-3">
        <span className={cn('text-xs tabular-nums text-fg-subtle', draft.length >= MAX_CSS_LENGTH && 'text-danger')}>
          {draft.length.toLocaleString()} / {MAX_CSS_LENGTH.toLocaleString()}
        </span>
        <Button variant="ghost" size="sm" icon={<RotateCcw size={14} />} disabled={!draft} onClick={() => setDraft('')}>
          Reset CSS
        </Button>
      </div>
      {removed.length > 0 && (
        <p role="status" className="rounded-field bg-surface-sunken p-3 text-xs text-fg-muted">
          For your privacy, some parts were not applied: {removed.map((r) => `${CSS_REMOVAL_LABELS[r.kind]} (${r.count})`).join('; ')}. This
          page never loads anything from the web.
        </p>
      )}
      <details className="text-sm text-fg-muted">
        <summary className="cursor-pointer text-fg">What can I change?</summary>
        <p className="mt-2">
          Override these variables on <code className="font-mono text-xs">#st-root</code>:
        </p>
        <ul className="mt-1.5 grid gap-0.5">
          {TOKENS.map(([name, what]) => (
            <li key={name}>
              <code className="font-mono text-xs text-fg">{name}</code> <span className="text-fg-subtle">{what}</span>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-fg-subtle">
          <code className="font-mono text-xs">#st-root</code> also carries <code className="font-mono text-xs">data-appearance</code>,{' '}
          <code className="font-mono text-xs">data-accent</code> and <code className="font-mono text-xs">data-ink</code> for per-theme
          rules.
        </p>
      </details>
    </Block>
  )
}
