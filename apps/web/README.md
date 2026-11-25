# Stilltab website

Next.js 16 (App Router) + Tailwind v4 + Motion. Landing, compare, pricing, account, device linking, policies, Paddle Billing and Supabase auth.

## Run

```bash
npm install            # from the repo root
cp apps/web/.env.example apps/web/.env.local
npm run dev -w @stilltab/web
```

Everything works without keys: account, sign-in and checkout show "opens soon" notices until the env is filled in.

## Deploy on Vercel

1. New project → import the repo → **Root Directory `apps/web`** (Vercel installs from the workspace root automatically).
2. Add the variables from `.env.example` for Production and Preview.
3. Supabase: create a project, run `supabase/migrations/*.sql`, enable Email and Google providers, set Site URL and redirect URL `https://<domain>/auth/callback`.
4. Paddle (sandbox first): create the product with monthly, yearly and one-time lifetime prices; client-side token; API key; a notification destination at `/api/paddle/webhook` for `subscription.*`, `transaction.completed`, `adjustment.*`. Request domain approval (needs this site live with pricing, terms, privacy and refunds).
5. Keys: `node apps/web/scripts/gen-entitlement-keys.mjs`, put both in Vercel, and build the extension with `WXT_SITE_URL` and `WXT_ENTITLEMENT_PUBLIC_JWK`.

## Fill before launch

`NEXT_PUBLIC_PUBLISHER` (legal name), `NEXT_PUBLIC_SUPPORT_EMAIL`, `[JURISDICTION]` in `src/app/terms/page.tsx`, the store URL. Keep `src/lib/advantages.ts` true to the current extension.
