import {
  draftToDefinition,
  newCustomId,
  removeCustomWidget,
  saveCustomWidget,
  uid,
  type CustomSlice,
  type WidgetDraft,
} from '@stilltab/core'
import { useWorkspace } from '@/state/store'

const slice = (): CustomSlice => {
  const { customWidgets, enabled, pinned, placements, widgetData, screens } = useWorkspace.getState()
  return { customWidgets, enabled, pinned, placements, widgetData, screens }
}

export type SaveOutcome = { ok: true; id: string } | { ok: false; errors: string[] }

/** Create (no `id`) or update a custom widget from the builder's draft. A new widget is switched on. */
export function saveDraft(draft: WidgetDraft, id?: string): SaveOutcome {
  const before = slice()
  const existing = id ? before.customWidgets.find((d) => d.id === id) : undefined
  const widgetId =
    existing?.id ??
    newCustomId(
      before.customWidgets.map((d) => d.id),
      uid,
    )
  const built = draftToDefinition(draft, widgetId, existing ? existing.version + 1 : 1)
  if (!built.ok) return built
  const next = saveCustomWidget(before, built.definition)
  if (!next) return { ok: false, errors: ['You have reached the limit of custom widgets. Delete one to make room.'] }
  useWorkspace.setState(next)
  return { ok: true, id: widgetId }
}

/** Delete a custom widget with its data, pin and position. */
export function deleteCustomWidget(id: string): void {
  useWorkspace.setState(removeCustomWidget(slice(), id))
}
