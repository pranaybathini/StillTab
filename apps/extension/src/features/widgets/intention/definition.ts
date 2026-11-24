import { widgetDefinition as wd } from '@stilltab/core'

/** Data-only description of the Intention widget. Stored in workspace.intention as { day, text }. */
export const intentionDefinition = wd.defineWidget({
  schemaVersion: 1,
  id: 'intention',
  version: 1,
  name: 'Intention',
  description: 'One line to set the tone of your day',
  data: { text: { kind: 'dailyText', maxLength: 2000 } },
  blocks: [
    {
      type: 'lineInput',
      field: 'text',
      prompt: 'What deserves your attention today?',
      placeholder: 'Finish the first draft, slowly',
      hint: 'Press Enter to set it. It clears tomorrow.',
      setHint: 'Today’s intention. Select to change it.',
    },
  ],
})
