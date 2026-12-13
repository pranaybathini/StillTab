import type { Metadata } from 'next'
import { mailTo, site } from '@/lib/site'

export const metadata: Metadata = {
  title: 'Support Stilltab',
  description: 'Stilltab is free. If it makes your day calmer, you can help keep it going.',
  alternates: { canonical: '/support' },
}

const LINKS = [
  ['https://github.com/sponsors/pranaybathini', 'Sponsor on GitHub'],
  ['https://ko-fi.com/pranaybathini', 'Tip on Ko-fi'],
  ['https://buymeacoffee.com/pranaybathini', 'Buy me a coffee'],
] as const

const UPI = 'upi://pay?pa=pranaybathini007@axl&pn=Pranay%20Bathini&cu=INR'

const button =
  'inline-flex h-12 items-center justify-center rounded-full border border-line px-6 font-medium text-fg transition-transform duration-200 ease-calm hover:-translate-y-px active:translate-y-px motion-reduce:transition-none'

export default function SupportPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 pt-12 pb-6 sm:px-6 sm:py-16">
      <header className="mb-10 grid gap-4 text-center sm:text-left">
        <h1 className="font-display text-[clamp(2.4rem,5vw,3.6rem)] leading-[1.05] tracking-tight">Support Stilltab</h1>
        <p className="mx-auto max-w-[54ch] text-lg text-fg-muted sm:mx-0">
          Stilltab is a personal project by{' '}
          <a href={site.homeUrl} className="text-fg underline decoration-accent decoration-2 underline-offset-4">
            {site.homeHost}
          </a>
          , and it is completely free, with no ads and no accounts. I build and maintain it in my spare time. If it makes your day a little
          calmer, a donation helps me keep it going. Nothing is locked either way.
        </p>
      </header>

      <div className="flex flex-col flex-wrap gap-3 sm:flex-row">
        <a
          href={LINKS[0][0]}
          target="_blank"
          rel="noreferrer noopener"
          className="inline-flex h-12 items-center justify-center rounded-full bg-accent px-6 font-medium text-accent-fg transition-transform duration-200 ease-calm hover:-translate-y-px active:translate-y-px motion-reduce:transition-none"
        >
          {LINKS[0][1]}
        </a>
        {LINKS.slice(1).map(([href, label]) => (
          <a key={href} href={href} target="_blank" rel="noreferrer noopener" className={button}>
            {label}
          </a>
        ))}
      </div>

      <section className="mt-14 grid max-w-sm justify-items-center gap-4 border-t border-line pt-10 text-center max-sm:mx-auto sm:justify-items-start sm:text-left">
        <h2 className="font-display text-2xl">Paying from India</h2>
        <p className="text-sm text-fg-muted">Scan this code with any UPI app, or tap the link below if you are on your phone.</p>
        <img
          src="/support/upi-qr.svg"
          alt="UPI QR code to pay Pranay Bathini"
          width={208}
          height={208}
          className="rounded-lg bg-white p-3"
        />
        <a href={UPI} className="text-sm font-medium underline decoration-accent underline-offset-4">
          Pay with a UPI app
        </a>
      </section>

      <p className="mt-14 text-center text-sm text-fg-subtle sm:text-left">
        Want a feature that is missing?{' '}
        <a href={mailTo('Stilltab feature request')} className="underline decoration-accent underline-offset-4 hover:text-fg">
          Email the developer
        </a>
        . Payments happen on those services, under their own privacy policies. Stilltab never sees them. Questions:{' '}
        <a href={`mailto:${site.supportEmail}`} className="underline decoration-accent underline-offset-4">
          {site.supportEmail}
        </a>
        .
      </p>
    </div>
  )
}
