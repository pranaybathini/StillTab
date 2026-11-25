import { site } from '@/lib/site'

/** Layout for the long-form policy pages. */
export function Policy({ title, intro, children }: { title: string; intro: string; children: React.ReactNode }) {
  return (
    <article className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <header className="mb-10 grid gap-4">
        <h1 className="font-display text-[clamp(2.4rem,5vw,3.6rem)] leading-[1.05] tracking-tight">{title}</h1>
        <p className="text-lg text-fg-muted">{intro}</p>
        <p className="text-sm text-fg-subtle">Last updated {site.policiesUpdated}</p>
      </header>
      <div className="prose-st">{children}</div>
    </article>
  )
}

export const Mail = () => <a href={`mailto:${site.supportEmail}`}>{site.supportEmail}</a>
