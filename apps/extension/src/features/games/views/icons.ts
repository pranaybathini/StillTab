import type { ComponentType } from 'react'
import {
  Brain,
  CalendarCheck,
  Compass,
  Crown,
  Flame,
  Gamepad2,
  LayoutGrid,
  Medal,
  Play,
  Sparkles,
  Star,
  TrendingUp,
  Trophy,
  Zap,
} from 'lucide-react'
import type { arcade } from '@stilltab/core'

type Icon = ComponentType<{ size?: number; strokeWidth?: number; className?: string }>

const ACHIEVEMENT_ICONS: Record<string, Icon> = {
  Play,
  Trophy,
  Gamepad2,
  Medal,
  Sparkles,
  Zap,
  Brain,
  Flame,
  LayoutGrid,
  TrendingUp,
  CalendarCheck,
  Compass,
  Star,
  Crown,
}

export const achievementIcon = (name: string): Icon => ACHIEVEMENT_ICONS[name] ?? Star

/** One hue per category, applied as a soft wash on tiles. Never violet. */
export const CATEGORY_HUE: Record<arcade.Category, string> = {
  arcade: 'oklch(0.72 0.16 45)',
  classic: 'oklch(0.7 0.12 165)',
  logic: 'oklch(0.7 0.12 235)',
  casual: 'oklch(0.8 0.13 90)',
}
