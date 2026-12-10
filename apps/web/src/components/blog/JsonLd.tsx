/** Structured data for search engines. The data is our own static content, never user input. */
export function JsonLd({ data }: { data: object }) {
  // The one allowed raw-HTML spot: React would escape the quotes in a script's text, which breaks JSON. The input is our own
  // static data, and `<` is escaped so it can never close the tag.
  // eslint-disable-next-line no-restricted-syntax
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />
}
