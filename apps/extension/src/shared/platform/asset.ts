/**
 * URL of a file in `public/`. The extension serves them from its root; the online demo on the website serves
 * the same build under `/try/`. Vite's BASE_URL carries the difference, so callers never hard-code a leading `/`.
 */
export const asset = (path: string) => `${import.meta.env.BASE_URL.replace(/\/?$/, '/')}${path.replace(/^\//, '')}`

/** True in the online demo build (`vite build --mode demo`), never in the extension. */
export const isDemo = import.meta.env.MODE === 'demo'
