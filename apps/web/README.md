# Stilltab website

Next.js 16 (App Router) + Tailwind v4 + Motion. Landing, compare, pricing, account, device linking, policies, Paddle Billing and Supabase auth.

## Run

```bash
npm install            # from the repo root
cp apps/web/.env.example apps/web/.env.local
npm run dev -w @stilltab/web
```

The online demo at `/try` is the extension's own web build: `predev`/`prebuild` run `npm run build:demo` in `apps/extension`, which writes it to `public/try` (git-ignored). It has its own CSP in `next.config.ts`. First-time visitors get four ready-made profiles with several screens each (`apps/extension/src/features/demo/demoSeed.ts`).

Everything works without keys: account, sign-in and checkout show "opens soon" notices until the env is filled in.

## Free launch

`PAID_PLANS` (`packages/core/src/plans.ts`) is off: pricing, refunds, account, sign-in, device linking and `/api/*` answer 404, and no Pro labels show. Publisher, support email, site address and donation link are in `packages/core/src/project.ts`.

## Deploy on Vercel

1. New project → import the repo → **Root Directory `apps/web`** (Vercel installs from the workspace root automatically).
2. Set `NEXT_PUBLIC_SITE_URL=https://stilltab.pranaybathini.com`, and `NEXT_PUBLIC_CWS_URL` once the listing is published.
3. Add the domain in the project and point a `stilltab` CNAME at Vercel.

## Turning paid plans on later

1. Set `PAID_PLANS` to true; rewrite the privacy, terms, refunds and security pages and the store listing for accounts and payments. Only new features may become Pro.
2. Add the remaining variables from `.env.example`.
3. Supabase: create a project, run `supabase/migrations/*.sql`, enable Email and Google providers, set Site URL and redirect URL `https://<domain>/auth/callback`.
4. Paddle (sandbox first): create the product with monthly, yearly and one-time lifetime prices; client-side token; API key; a notification destination at `/api/paddle/webhook` for `subscription.*`, `transaction.completed`, `adjustment.*`. Request domain approval.
5. Keys: `node apps/web/scripts/gen-entitlement-keys.mjs`, put both in Vercel, and build the extension with `WXT_SITE_URL` and `WXT_ENTITLEMENT_PUBLIC_JWK`.
