/**
 * Web search through the browser's own default search provider
 * (`chrome.search.query`, needs the "search" permission). The extension never
 * picks an engine or sees the results. Not available in the plain web build,
 * where callers fall back to the engine picker.
 */
type SearchApi = { query: (info: { text: string; disposition: 'CURRENT_TAB' }) => Promise<void> | void }

const api = (): SearchApi | undefined => {
  const c = (globalThis as { chrome?: { runtime?: { id?: string }; search?: SearchApi } }).chrome
  return c?.runtime?.id ? c.search : undefined
}

export const hasBrowserSearch = (): boolean => !!api()

export const browserSearch = async (text: string): Promise<void> => {
  await api()?.query({ text, disposition: 'CURRENT_TAB' })
}
