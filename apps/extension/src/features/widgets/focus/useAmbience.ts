import { useEffect, useState } from 'react'
import type { SoundId } from '@stilltab/core'
import { ambience } from './ambience'

export const useAmbience = () => {
  const [playing, setPlaying] = useState<SoundId | null>(ambience.current)
  useEffect(() => ambience.subscribe(setPlaying), [])
  return playing
}
