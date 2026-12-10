import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { arcade } from '@stilltab/core'
import { cn, Select } from '@stilltab/ui'
import { useArcade } from '@/state/arcadeStore'
import { DEFS, POPULAR } from '../platform/registry'
import type { DailyPlay } from '../platform/GameShell'
import type { GameDef } from '../platform/types'
import { GameCard } from './GameCard'

type Sort = 'popular' | 'recent' | 'az'
const rank = (id: string) => {
  const i = (POPULAR as readonly string[]).indexOf(id)
  return i < 0 ? 99 : i
}

export function Explore({ onPlay }: { onPlay: (d: GameDef, daily?: DailyPlay) => void }) {
  const state = useArcade((s) => s.state)
  const [q, setQ] = useState('')
  const [cat, setCat] = useState<arcade.Category | 'all'>('all')
  const [levels, setLevels] = useState(false)
  const [sort, setSort] = useState<Sort>('popular')

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase()
    const out = DEFS.filter((d) => {
      const m = arcade.gameMeta(d.id)!
      if (cat !== 'all' && m.category !== cat) return false
      if (levels && !m.tiers) return false
      return !needle || `${m.name} ${m.blurb}`.toLowerCase().includes(needle)
    })
    const name = (d: GameDef) => arcade.gameMeta(d.id)!.name
    return out.sort((a, b) =>
      sort === 'az'
        ? name(a).localeCompare(name(b))
        : sort === 'recent'
          ? (state.games[b.id]?.lastAt ?? 0) - (state.games[a.id]?.lastAt ?? 0) || name(a).localeCompare(name(b))
          : rank(a.id) - rank(b.id) || name(a).localeCompare(name(b)),
    )
  }, [q, cat, levels, sort, state.games])

  const chip = (active: boolean) =>
    cn(
      'rounded-full px-4 py-1.5 text-sm transition-colors',
      active ? 'bg-fg text-surface-strong' : 'bg-surface-sunken text-fg-muted hover:text-fg',
    )
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex h-10 min-w-56 flex-1 items-center gap-2 rounded-control bg-surface-sunken px-3 text-fg-muted focus-within:outline-2 focus-within:outline-accent sm:max-w-sm">
          <Search size={16} aria-hidden />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search games"
            aria-label="Search games"
            className="min-w-0 flex-1 bg-transparent text-base text-fg outline-none placeholder:text-fg-subtle"
          />
        </label>
        <div className="ml-auto flex items-center gap-2">
          <span className="text-sm text-fg-subtle">Sort</span>
          <Select
            label="Sort games"
            hideLabel
            value={sort}
            onChange={(v) => setSort(v as Sort)}
            options={[
              { value: 'popular', label: 'Popular' },
              { value: 'recent', label: 'Recently played' },
              { value: 'az', label: 'A to Z' },
            ]}
          />
        </div>
      </div>
      <div role="group" aria-label="Filter games" className="flex flex-wrap gap-1.5">
        <button type="button" aria-pressed={cat === 'all'} className={chip(cat === 'all')} onClick={() => setCat('all')}>
          All
        </button>
        {arcade.CATEGORIES.map((c) => (
          <button key={c.id} type="button" aria-pressed={cat === c.id} className={chip(cat === c.id)} onClick={() => setCat(c.id)}>
            {c.name}
          </button>
        ))}
        <button type="button" aria-pressed={levels} className={chip(levels)} onClick={() => setLevels((v) => !v)}>
          Has levels
        </button>
      </div>
      {list.length ? (
        <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4 [&>*]:min-w-0">
          {list.map((d) => (
            <li key={d.id}>
              <GameCard def={d} onPlay={() => onPlay(d)} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-10 text-center text-fg-muted">No game matches that. Try fewer words or clear a filter.</p>
      )}
    </div>
  )
}
