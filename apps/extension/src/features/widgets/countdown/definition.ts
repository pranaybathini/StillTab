import { widgetDefinition as wd } from '@stilltab/core'

/** Data-only description of the Countdown widget; stored in `workspace.widgetData.countdown`. */
export const countdownDefinition = wd.defineWidget({
  schemaVersion: 1,
  id: 'countdown',
  version: 1,
  name: 'Countdown',
  description: 'Days until something that matters',
  data: { label: { kind: 'text', maxLength: 40 }, date: { kind: 'date' } },
  blocks: [
    {
      type: 'countdown',
      labelField: 'label',
      dateField: 'date',
      labelPrompt: 'What are you counting down to?',
      labelPlaceholder: 'Holiday in Lisbon',
    },
  ],
})
