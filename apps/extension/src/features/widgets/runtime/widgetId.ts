import { createContext, useContext } from 'react'
import type { WidgetId } from '@stilltab/core'

/**
 * The id of the widget being drawn, provided by `WidgetFrame`. A widget that can be added more than once
 * reads its data from the bucket under this id, so each copy keeps its own.
 */
export const WidgetIdContext = createContext<WidgetId | null>(null)
export const useWidgetId = (fallback: WidgetId): WidgetId => useContext(WidgetIdContext) ?? fallback
