## Design & Motion

- UI design/redesign work: invoke `design-taste-frontend` first.
- Reviewing or polishing UI (critique, audit, "looks mediocre"): invoke `impeccable`.
- Any animation or interaction work: invoke the `motion` skill. The website
  (`apps/web`) imports from `motion/react`; don't add `framer-motion`.
- All motion respects `prefers-reduced-motion`.

## Visual Quality Gate

A UI change is not done because it compiles. After any visual change:
1. Start the site with `npm run dev -w @stilltab/web` (Next.js on port 3000).
   Note: root `npm run dev` starts the browser extension, not the website.
2. With Playwright, screenshot the affected pages at 390px and 1440px.
3. Fix layout, spacing, overflow and contrast problems you find.
4. Repeat at most 3 rounds, then report what remains instead of continuing.
