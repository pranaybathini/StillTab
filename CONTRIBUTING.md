# Contributing to Stilltab

Thanks for helping. Stilltab is maintained by one person, so small, focused pull requests and clear bug reports are the most useful things you can send.

By taking part you agree to the [Code of Conduct](CODE_OF_CONDUCT.md). Security problems go through [`SECURITY.md`](SECURITY.md), not public issues.

## Before you start

- **Bugs and small fixes:** open a pull request directly, or an issue first if you are unsure.
- **New features or large changes:** open an issue first and describe the problem. Stilltab is deliberately small and calm. The extension has a single purpose (one customisable new tab), no accounts, no analytics and no server, so features that need any of those are unlikely to be accepted.
- **Permissions and network access:** anything that adds a Chrome permission, a host permission or a new network request needs a clear justification, and updates to [`docs/PERMISSIONS.md`](docs/PERMISSIONS.md), [`docs/PRIVACY.md`](docs/PRIVACY.md) and the website's privacy page. These are reviewed strictly.

## Set up

You need Node.js 22 or newer and npm. Full instructions: [`docs/DEVELOPMENT.md`](docs/DEVELOPMENT.md).

```bash
git clone https://github.com/<your-fork>/StillTab.git
cd StillTab
npm install
npm run dev     # then load apps/extension/.output/chrome-mv3-dev in chrome://extensions
```

## Making a change

1. Branch from `main` (`fix/short-name` or `feat/short-name`).
2. Read [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md). The main rules: pure logic lives in `packages/core` and takes time as a parameter; the extension talks to Chrome only through `apps/extension/src/shared/platform`; features do not import each other (ESLint enforces the boundaries).
3. Add or update tests. Bug fixes need a regression test that fails without the fix.
4. Persisted data changes are additive: bump `WORKSPACE_VERSION`, add a migration step and a test, and never drop user fields.
5. Run everything before you push:

   ```bash
   npm run check                                   # prettier, eslint, typecheck, unit tests, extension build
   npm run test:e2e -w @stilltab/extension         # browser tests against the built extension
   ```

   Run `npx playwright install chromium` once for the second command. If you changed the website, also run `npm run build -w @stilltab/web`.
6. Update [`CHANGELOG.md`](CHANGELOG.md) under **Unreleased** for anything a user would notice.
7. Open a pull request using the template. Keep it to one concern.

## Standards

- TypeScript is strict; no `any`. No `dangerouslySetInnerHTML`, inline scripts, `eval` or remote code in the extension.
- Styling uses the design tokens (`bg-surface`, `text-fg-muted`), not hard-coded colours.
- Accessibility is part of done: visible focus, labels on icon buttons, keyboard access.
- All motion respects `prefers-reduced-motion`. The website uses `motion/react`; do not add another animation library.
- Comments explain why, not what.
- Formatting is Prettier (`npm run format`).
- Do not add dependencies without a clear reason. Mention licence and size in the pull request. Dependencies must be GPL-3.0 compatible.

For UI changes, attach screenshots and check them at 390 px and 1440 px wide.

## Assets

Only add images, sounds, fonts or video whose licence permits redistribution in a GPL project's repository, and record the source and licence in [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) in the same pull request. Do not add anything you cannot show the licence for.

## Licence of contributions

Stilltab is licensed under [GPL-3.0-only](LICENSE). By submitting a contribution you agree that it is licensed under the same terms, and that you have the right to submit it. There is no separate contributor agreement.

Commit messages follow the existing style: `type(scope): summary`, for example `fix(web): …` or `feat: …`.
