# Browser research (lightweight)

**Proven without login:** Photo search URL + CDP extract + local import.

## Credit budget: ~6 actions per query

1. `browser_navigate` → `https://www.tiktok.com/search/photo?q=<query>`
2. `Escape` if login modal
3. `browser_cdp` → list links ([snippet](references/browser-cdp-snippet.md))
4. Open **top 1–2** detail pages only → CDP date + hook
5. `import-candidates.js` + `validate-formats.js` + `research-report.js`

No screenshots. One query per session.

## Commands

```bash
node scripts/import-candidates.js taskist apps/taskist/research/candidates-batch-1.json
node scripts/validate-formats.js taskist
node scripts/research-report.js taskist
```

## Login unlocks (optional)

Credentials live in `.env` (`TIKTOK_EMAIL` / `TIKTOK_PASSWORD`) — gitignored.

- Log in once in @Browser → **Most recent** sort (true 28d window)
- View counts on detail pages
- Pinterest image grid (separate account if needed)

## Current gap

Without login, search returns **older viral** slideshows. `@oliver.merrick` second-brain post is strong format reference but **33d old** (borderline). Log in once to get true 4-week window.

See [browser-blocks.md](references/browser-blocks.md).
