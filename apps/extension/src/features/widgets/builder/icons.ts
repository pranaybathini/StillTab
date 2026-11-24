import {
  BookOpen,
  Compass,
  Coffee,
  Dumbbell,
  Flag,
  Heart,
  Leaf,
  Lightbulb,
  Moon,
  Music,
  Pencil,
  Smile,
  Sparkles,
  Star,
  Sun,
  Target,
  type LucideIcon,
} from 'lucide-react'
import { CUSTOM_ICON_KEYS, DEFAULT_CUSTOM_ICON, type CustomIconKey } from '@stilltab/core'

/** The curated icons a custom widget can use. Keys come from core's allowlist; the type below keeps the two in step. */
export const CUSTOM_ICONS: Record<CustomIconKey, LucideIcon> = {
  sparkles: Sparkles,
  star: Star,
  heart: Heart,
  book: BookOpen,
  coffee: Coffee,
  dumbbell: Dumbbell,
  leaf: Leaf,
  music: Music,
  lightbulb: Lightbulb,
  target: Target,
  pencil: Pencil,
  smile: Smile,
  moon: Moon,
  sun: Sun,
  flag: Flag,
  compass: Compass,
}

export const ICON_CHOICES = CUSTOM_ICON_KEYS

/** Unknown keys (an older or edited file) fall back to the default icon. */
export const customIcon = (key: string | undefined): LucideIcon =>
  (CUSTOM_ICON_KEYS as readonly string[]).includes(key ?? '') ? CUSTOM_ICONS[key as CustomIconKey] : CUSTOM_ICONS[DEFAULT_CUSTOM_ICON]
