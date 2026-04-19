# QualityPilot — Browser Extension

A tiny Chrome / Firefox extension that adds a **"Try QualityPilot fix"**
button next to every failing check on a GitHub Pull Request.

When a PR's CI fails, click the button and you land on
[`qlens.dev/playground`](https://www.qlens.dev/playground?from=ext) with the
failing test name pre-filled. The playground produces an AI-generated fix
suggestion. **No account required.**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

---

## Why

Developers spend hours per day inside GitHub PR pages. When something
fails, the path to "ask an AI to help me fix it" is at minimum: copy the
log, switch tabs, find the right tool, paste, prompt. This extension
collapses that to a single click on the page where the failure lives.

## Install

### From Chrome Web Store

Pending submission. Use "Load unpacked" until then.

### From Firefox Add-ons (AMO)

Pending submission. Use "Load Temporary Add-on" until then.

### Manual install — Chrome / Edge / Brave / Arc

1. Clone or download this repo.
2. Open `chrome://extensions`.
3. Enable **Developer mode** (top right).
4. Click **Load unpacked** and choose this folder.
5. Open any GitHub PR with a failing check.

### Manual install — Firefox

1. Clone this repo.
2. Open `about:debugging#/runtime/this-firefox`.
3. Click **Load Temporary Add-on…** and pick `manifest.json`.

The temporary install survives until Firefox restarts. For a permanent
unpacked install you need an unbranded / Developer Edition build.

## Usage

Visit any GitHub PR that has at least one failing check. A small
**Try QualityPilot fix** button is added next to each failing check row.
Clicking it opens the QualityPilot Playground in a new tab with the
failing check name pre-filled. Paste the failing test output and click
Generate.

The popup (extension icon) shows connection status and a settings field
for an optional API key. The playground itself does **not** require a key
— the field is for the paid `/api/v1/*` tier.

## Development

```bash
npm install        # only dev deps: vitest + jsdom + eslint
npm test           # runs the jsdom test suite
npm run lint       # eslint over JS files
npm run build      # writes dist/qlens-extension.zip for store submission
```

### Files

| File | Purpose |
|------|---------|
| `manifest.json` | Manifest V3 — Chrome + Firefox compatible |
| `content.js` | Injects the fix button on GitHub PR pages |
| `background.js` | Service worker — install hook + message relay |
| `popup.html` / `popup.js` | Toolbar popup with optional API key field |
| `icons/` | 16 / 48 / 128 px placeholder PNGs (operator swaps for branded) |
| `scripts/build.sh` | Builds `dist/qlens-extension.zip` |
| `tests/content.test.js` | Vitest + jsdom unit tests |

### Permissions

| Permission | Why |
|------------|-----|
| `storage` | Persist optional API key via `chrome.storage.local` |
| `activeTab` | Reserved for future "scan this page" actions |
| `https://github.com/*` | Content script host — needed to read PR DOM |

We deliberately do **not** request `<all_urls>` or any GitHub API token
permissions. The extension never reads your private repo content beyond
what is already on the page you opened.

## Privacy

The extension does not phone home. Clicking the button opens a new tab
to `qlens.dev/playground?from=ext&example=<failing test name>`. The
failing test name is the only data leaving your browser, and only when
you click. The optional API key, if set, is stored in
`chrome.storage.local` and never transmitted by the extension itself.

## Release process

1. Bump `version` in `manifest.json` and `package.json`.
2. Add an entry to `CHANGELOG.md`.
3. Run `npm run build` — produces `dist/qlens-extension.zip`.
4. Upload to Chrome Web Store and Firefox AMO (manual operator step).
5. Tag the release: `git tag v0.1.0 && git push --tags`.

## Roadmap

- Chrome Web Store + Firefox AMO submissions (operator)
- Real branded icons replacing the "QP" placeholders
- GitLab MR page support
- Bitbucket Cloud PR page support
- Optional API-key flow (call `/api/v1/auto-fix` directly from the popup)

## License

MIT — see [LICENSE](LICENSE).
