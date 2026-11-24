import { AudioLines, Building2, CloudRain, Droplets, Flame, Waves, type LucideIcon } from 'lucide-react'
import type { SoundId } from '@stilltab/core'

export const SOUNDS: { id: SoundId; label: string; icon: LucideIcon }[] = [
  { id: 'rain', label: 'Rain', icon: CloudRain },
  { id: 'river', label: 'River', icon: Droplets },
  { id: 'ocean', label: 'Ocean', icon: Waves },
  { id: 'fire', label: 'Fire', icon: Flame },
  { id: 'city', label: 'City', icon: Building2 },
  { id: 'white', label: 'White noise', icon: AudioLines },
]
