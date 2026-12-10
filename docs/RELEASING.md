# Releasing

Versioning follows [Semantic Versioning](https://semver.org). The version lives in `apps/extension/package.json`; WXT writes it into the
manifest. Release notes live in [`CHANGELOG.md`](../CHANGELOG.md) ([Keep a Changelog](https://keepachangelog.com) format).

1. **Prepare.** Branch is up to date with `main` and the working tree is clean.
2. **Changelog.** Move **Unreleased** entries under a new `## [x.y.z] - YYYY-MM-DD` heading.
3. **Version.** Set the same `version` in `apps/extension/package.json` and, to keep them aligned, the other workspace `package.json` files; then `npm install` to refresh the lockfile.
4. **Validate.**
   ```bash
   npm ci
   npm run check
   npm run test:e2e -w @stilltab/extension
   npm run build -w @stilltab/web
   npm audit
   ```
5. **Permissions and privacy.** Compare `apps/extension/wxt.config.ts` with [`PERMISSIONS.md`](PERMISSIONS.md), [`PRIVACY.md`](PRIVACY.md), [`STORE-LISTING.md`](STORE-LISTING.md) and the website's privacy page. They must agree. A new permission needs the store's justification text.
6. **Package.** `npm run zip -w @stilltab/extension`; record the SHA-256 of the zip (`shasum -a 256`).
7. **Manual pass in real Chrome** with a fresh profile and the zip: install, new tab, weather and location, two tabs at once, focus timer across a browser restart, each optional permission (grant, deny, disconnect), backup/export/import, "Erase all data", Incognito, offline, and upgrading over data from the previous build. The checklist in [`RELEASE-v0.1.0.md`](RELEASE-v0.1.0.md) is a worked example.
8. **Deploy the website first** if the privacy page changed, so the published policy matches the build you submit.
9. **Tag and publish.** Commit, tag `vX.Y.Z`, push the tag, create a GitHub Release with the changelog entry and the zip, then upload the zip in the Chrome Web Store dashboard (copy from [`STORE-LISTING.md`](STORE-LISTING.md)).
10. Start a new empty **Unreleased** section.
