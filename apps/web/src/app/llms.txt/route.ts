import { FEATURES, GROUPS } from '@/content'
import { ALTERNATIVES } from '@/content/alternatives'
import { site } from '@/lib/site'

export const dynamic = 'force-static'

/** A plain-text map of the site for AI assistants and agents (llmstxt.org). Built from the same content as the guides. */
export function GET() {
  const lines = [
    `# ${site.name}`,
    '',
    `> ${site.description}`,
    '',
    `${site.name} is a Chrome extension that replaces the new tab page. It is free, needs no account, keeps data on the device, and is a personal project by ${site.publisher}.`,
    '',
    '## Main pages',
    `- [Home](${site.url}/): what it is, with a live demo`,
    `- [Why Stilltab](${site.url}/compare): what it offers that most new tab extensions do not`,
    `- [Guides](${site.url}/blog): one short guide per feature`,
    `- [Privacy](${site.url}/privacy): what is stored, where, and who else is involved`,
    `- [Security](${site.url}/security): how to report a vulnerability`,
    `- [Support](${site.url}/support): ways to support the project, and contact`,
    '',
    '## Alternatives',
    ...ALTERNATIVES.map((a) => `- [${a.title}](${site.url}/alternatives/${a.slug}): ${a.description}`),
    '',
    ...GROUPS.flatMap((g) => [
      `## Guides: ${g.name}`,
      ...FEATURES.filter((f) => f.group === g.id).map((f) => `- [${f.name}](${site.url}/blog/${f.slug}): ${f.description}`),
      '',
    ]),
  ]
  return new Response(lines.join('\n'), { headers: { 'content-type': 'text/plain; charset=utf-8' } })
}
