import type { ScreenTransition } from '@stilltab/core'
import { Segmented } from '@stilltab/ui'
import { useWorkspace } from '@/state/store'
import { Section } from '@/features/studio/Section'

const HINTS: Record<ScreenTransition, string> = {
  slide: 'The page glides in from the side you swiped toward.',
  fade: 'The page dissolves into the next one.',
  zoom: 'The page gently scales in.',
  none: 'Switches instantly.',
}

/** Screens: swipe sideways with two fingers (or click the dots). Profiles: swipe up or down. Only the animation is a choice. */
export function ScreenTransitionSection() {
  const value = useWorkspace((s) => s.screenTransition)
  const set = useWorkspace((s) => s.set)
  return (
    <Section
      title="Switching"
      hint="Swipe sideways with two fingers to change screen, up or down to change profile. The dots and the profile button work with a click."
    >
      <Segmented<ScreenTransition>
        label="Screen transition"
        size="sm"
        value={value}
        onChange={(v) => set('screenTransition', v)}
        options={[
          { value: 'slide', label: 'Slide' },
          { value: 'fade', label: 'Fade' },
          { value: 'zoom', label: 'Zoom' },
          { value: 'none', label: 'None' },
        ]}
      />
      <p className="text-sm text-fg-subtle">{HINTS[value]}</p>
    </Section>
  )
}
