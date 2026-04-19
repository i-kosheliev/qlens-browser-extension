# Changelog

All notable changes to this project will be documented in this file.

The format is loosely based on [Keep a Changelog](https://keepachangelog.com/),
and this project adheres to [Semantic Versioning](https://semver.org/).

## [0.1.0] - 2026-04-19

### Added

- Initial Manifest V3 scaffold for Chrome and Firefox.
- Content script that scans GitHub PR pages for failing check-runs and
  injects a "Try QualityPilot fix" button next to each failure.
- Button opens `https://www.qlens.dev/playground?example=<name>&from=ext`
  in a new tab — the playground works without an account.
- Background service worker (minimal — opens a welcome tab on first
  install and relays `ping` messages).
- Popup with status line and an optional API-key field stored via
  `chrome.storage.local` (paid tier — playground works without it).
- MutationObserver keeps buttons attached as GitHub re-renders check
  panels (Turbo navigation, deferred fetch).
- Vitest + jsdom test suite: URL building, failure detection, button
  injection, idempotency, octicon fallback.
- ESLint config, `.gitignore`, MIT license.
- `scripts/build.sh` — builds `dist/qlens-extension.zip` for Chrome Web
  Store and Firefox AMO submissions.

### Notes

- Chrome Web Store + Firefox AMO submission is a manual operator step
  (requires developer accounts). Local "Load unpacked" works today.
- GitLab support intentionally deferred to a future release — keeps the
  v0.1.0 surface area small.
