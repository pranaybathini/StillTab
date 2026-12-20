export type GroupId = 'whats-new' | 'make-it-yours' | 'organise' | 'get-things-done' | 'stay-focused' | 'take-a-break' | 'yours-alone'

export type Group = { id: GroupId; name: string; intro: string }

/** One feature, one post. Plain data: the template renders every field, the tests check every field. */
export type Feature = {
  /** URL slug, and the name of the screenshot in `public/blog/<slug>.jpg`. */
  slug: string
  group: GroupId
  /** The day this post went live, if later than the first guides. */
  published?: string
  /** Short name used in lists and links ("Focus timer"). */
  name: string
  /** The phrase people search for. Must appear in the title, the h1 and the opening scene. */
  keyword: string
  /** Page title without the site suffix. */
  title: string
  description: string
  h1: string
  /** The opening scene: one ordinary moment, two or three short paragraphs. */
  moment: string[]
  /** What Stilltab does about it. */
  body: string[]
  /** One concrete setup worth trying: a short paragraph of real advice. */
  tip: string
  /** Three steps, using the exact names of the controls. */
  steps: [string, string, string]
  /** Permissions, what is stored, what leaves the device, limits. */
  good: string[]
  /** Slugs of two or three related posts. */
  related: string[]
  alt: string
  /** More screenshots, for posts about a whole setup. `shot` names `public/blog/<shot>.jpg`. */
  gallery?: { shot: string; alt: string; caption: string }[]
}
