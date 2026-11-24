import { widgetDefinition as wd } from '@stilltab/core'

/**
 * Data-only description of the Gratitude widget. It is the first widget whose
 * data lives in the per-widget bucket (`workspace.widgetData.gratitude.text`),
 * so it needed no workspace key, schema entry or migration.
 */
export const gratitudeDefinition = wd.defineWidget({
  schemaVersion: 1,
  id: 'gratitude',
  version: 1,
  name: 'Gratitude',
  description: 'One good thing from today',
  data: { text: { kind: 'dailyText', maxLength: 500 } },
  blocks: [
    {
      type: 'lineInput',
      field: 'text',
      prompt: 'What went well today?',
      placeholder: 'A long walk, a good coffee',
      hint: 'Press Enter to keep it. It clears tomorrow.',
      setHint: 'Today’s good thing. Select to change it.',
    },
  ],
})
