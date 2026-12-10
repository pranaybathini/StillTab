# Security policy

## Reporting a vulnerability

Please report security problems **privately**, not in a public issue.

- Use GitHub's **private vulnerability reporting**: the *Security* tab of this repository, then *Report a vulnerability*. (The maintainer must have this switched on in the repository settings.)
- Or email **pranaybathini.dev@gmail.com** with the subject `Stilltab security`.

Include what you found, how to reproduce it, the affected version (see `apps/extension/package.json`) and the impact you expect. Please do not test against other people's data or accounts.

This is a one-person, volunteer project. Expect an acknowledgement within a week and a fix or a clear answer as soon as is practical. Please give a reasonable time to fix before disclosing publicly. There is no bounty programme.

The same contact is published at `https://stilltab.pranaybathini.com/.well-known/security.txt` and on the site's security page.

## Supported versions

Only the latest release receives fixes.

## Scope

In scope: the extension (`apps/extension`), the shared packages, and the website (`apps/web`).

Particularly relevant: anything that lets a web page or another extension reach the extension's storage or privileges; unsafe handling of imported backups, custom CSS, calendar feeds or Todoist data; permission escalation; leakage of the Todoist token or calendar feed address; XSS or open redirects on the website.

Out of scope: issues that need a compromised browser profile or physical access (the extension stores data unencrypted in Chrome's extension storage, which is documented); vulnerabilities in Chrome, Open-Meteo, Todoist, calendar providers or other third-party services; findings from automated scanners without a demonstrated impact; denial of service by a user against their own browser.

## How the extension limits risk

- No accounts, no Stilltab server, no analytics.
- Manifest V3 with a strict extension-page CSP: `script-src 'self'; object-src 'self'; img-src 'self' data: blob: chrome-extension:; media-src 'self' blob:; font-src 'self'`. No remote code.
- Required permissions are `storage`, `favicon`, `search`, `alarms` and `geolocation`. Everything else is optional and requested from a click. Host access is limited to named calendar providers and Todoist, requested one at a time. See [`docs/PERMISSIONS.md`](docs/PERMISSIONS.md).
- Secrets (Todoist token, calendar link) are stored apart from the workspace and are excluded from backups, snapshots and sync.
- Imported backups are validated against a strict schema; shortcut URLs are limited to http(s).

