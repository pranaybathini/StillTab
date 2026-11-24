import { widgetDefinition as wd } from '@stilltab/core'

/** Data-only description of the Notes widget. Stored in workspace.note as a string. */
export const notesDefinition = wd.defineWidget({
  schemaVersion: 1,
  id: 'notes',
  version: 1,
  name: 'Notes',
  description: 'A scratchpad that stays on this device',
  data: { body: { kind: 'text', maxLength: 1_000_000 } },
  blocks: [
    {
      type: 'textArea',
      field: 'body',
      label: 'Notes',
      placeholder: 'Jot something down. It stays on this device.',
      savedLabel: 'Saved on this device',
    },
  ],
})
