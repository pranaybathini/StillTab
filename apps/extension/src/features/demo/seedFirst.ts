import { isDemo } from '@/shared/platform/asset'
import { seedDemo } from './demoSeed'

/**
 * Imported first in main.tsx: the store begins reading saved data the moment its module loads, so the demo's
 * starting profiles and screens must be written before that. A no-op outside the demo build.
 */
if (isDemo) seedDemo()
