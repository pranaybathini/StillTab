# Stilltab website

Next.js 16 (App Router), Tailwind v4 and Motion. A static site: landing page, blog and feature guides, "Why Stilltab", privacy, terms, security, support, `llms.txt`, sitemap and robots, plus the online demo at `/try`. There is no database, no accounts and no payments.

## Run

```bash
npm install            # from the repo root
npm run dev -w @stilltab/web
```

No environment variables are required. To override the site address or Web Store link, copy `.env.example` to `.env.local`.

The online demo at `/try` is the extension's own web build: `predev`/`prebuild` run `npm run build:demo` in `apps/extension`, which writes it to `public/try` (git-ignored). It has its own, narrower CSP in `next.config.ts`. First-time visitors get four ready-made profiles with several screens each (`apps/extension/src/features/demo/demoSeed.ts`).

Publisher, support email, site address, Chrome Web Store link and donation link live in `packages/core/src/project.ts`.

## Build

```bash
npm run build -w @stilltab/web
```

## Deploy

Any host that runs Next.js works. On Vercel: import the repository, set **Root Directory** to `apps/web`, and set `NEXT_PUBLIC_SITE_URL` to your domain. Install links point to the Chrome Web Store listing in `packages/core/src/project.ts`; set `NEXT_PUBLIC_CWS_URL` only to override it.
