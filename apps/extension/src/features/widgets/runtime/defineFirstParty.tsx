import { useMemo, type ComponentType } from 'react'
import type { LucideIcon } from 'lucide-react'
import { isWidgetId, type widgetDefinition as wd, type WidgetId } from '@stilltab/core'
import { BLOCK_RENDERERS } from './blocks'
import type { BlockContext } from './context'
import type { FieldBindings } from './useField'
import { useWidgetId } from './widgetId'

export type DefinedWidget = { id: WidgetId; title: string; description: string; icon: LucideIcon; Component: ComponentType }

/**
 * Turn a validated definition into a registry entry. `bind` is only for
 * widgets whose data already lives under a workspace key; every other field
 * goes in the per-widget bucket. Bindings are checked here, at module load,
 * so a mistake fails the build rather than rendering blank.
 */
export function defineFirstParty(def: wd.WidgetDefinition, icon: LucideIcon, bind: FieldBindings = {}): DefinedWidget {
  for (const name of Object.keys(bind))
    if (!(name in def.data)) throw new Error(`Widget "${def.id}": binding "${name}" is not a declared data field`)
  const ctx: BlockContext = {
    field: (n) => def.data[n],
    where: (n) => (bind[n] ? { kind: 'workspace', key: bind[n] } : { kind: 'bucket', widget: def.id, name: n }),
  }

  function DefinitionWidget() {
    // A copy of this widget (`countdown~abc`) keeps its fields in its own bucket.
    const wid = useWidgetId(def.id as WidgetId)
    const here = useMemo<BlockContext>(
      () => (wid === def.id ? ctx : { ...ctx, where: (n) => (bind[n] ? { kind: 'workspace', key: bind[n] } : { kind: 'bucket', widget: wid, name: n }) }),
      [wid],
    )
    return <DefinitionBlocks def={def} ctx={here} />
  }
  if (!isWidgetId(def.id)) throw new Error(`Widget "${def.id}" is not a valid widget id`)
  return { id: def.id, title: def.name, description: def.description, icon, Component: DefinitionWidget }
}

/** The blocks of a definition, top to bottom, through the shared renderers. */
export function DefinitionBlocks({ def, ctx }: { def: wd.WidgetDefinition; ctx: BlockContext }) {
  return (
    <div className="grid gap-3">
      {def.blocks.map((block, i) => {
        const Render = BLOCK_RENDERERS[block.type] as (p: { block: typeof block; ctx: BlockContext }) => React.ReactElement
        return <Render key={i} block={block} ctx={ctx} />
      })}
    </div>
  )
}

/** Where a custom (or any bucket-only) widget keeps its fields: the per-widget bucket. */
export const bucketContext = (def: wd.WidgetDefinition): BlockContext => ({
  field: (n) => def.data[n],
  where: (n) => ({ kind: 'bucket', widget: def.id, name: n }),
})
