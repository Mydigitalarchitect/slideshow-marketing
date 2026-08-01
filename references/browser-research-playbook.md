# Browser research playbook (Cursor @Browser)

Use this when the user asks to research TikTok slideshow formats for an app under `slideshow-marketing/apps/<app>/`.

## Before starting

1. Read `apps/<app>/research/tiktok-searches.json` and `research/filters.json`.
2. Read `references/browser-blocks.md` — stop and ask user to log into TikTok (and Pinterest if sourcing images) if not already logged in.
3. Output folder: `apps/<app>/research/formats.jsonl` (append one JSON line per candidate).

## Phase A — TikTok discovery

For each search query in `tiktok-searches.json`:

1. Navigate: `https://www.tiktok.com/search?q=<encoded query>`
2. Dismiss **Allow all** cookies if shown.
3. Close login modal (**Close** / X) if shown — note results may be limited.
4. Click **Photo** tab (slideshows).
5. If logged in: apply **Most recent** first (4-week window), then **Most liked** for validation pass.
6. Scroll 3–5 times; snapshot after each scroll.
7. For each promising post record:

```json
{
  "discoveredAt": "YYYY-MM-DD",
  "app": "taskist",
  "query": "productivity slideshow",
  "url": "https://www.tiktok.com/@user/video/123",
  "likesVisible": 1416,
  "viewsVisible": null,
  "postedAt": null,
  "isSlideshow": true,
  "hookText": "first slide text if visible",
  "status": "candidate",
  "rejectReason": null
}
```

8. **Validate** (human or logged-in detail page):
   - views ≥ 100,000
   - posted within last **28 days**
   - slideshow format
   - easy to recreate
   - set `status`: `validated` or `rejected`

Append validated lines to `formats.jsonl`.

## Phase B — Download (SnapTik)

For each `validated` URL:

1. Go to https://snaptik.app/
2. Paste URL in textbox (`Paste TikTok video link here...`)
3. Click **Download** (or use TikTok Slide Downloader for photo carousels)
4. Note download path; update jsonl entry: `"status": "downloaded"`, `"downloadDir": "..."`

Prefer saving into repo path: `apps/<app>/research/downloads/<date>-<short-id>/`

## Phase C — Hook extraction (not browser)

User runs Claude with prompts from `references/hook-prompts.md` on downloaded slides.

Save to: `apps/<app>/hooks/<date>-<format-name>.md`

Optional Claude follow-up — Pinterest queries from validated format.

## Phase D — Pinterest (after login)

For each query in `apps/<app>/research/pinterest-queries.json` (or registry):

1. `https://www.pinterest.com/search/pins/?q=<query>`
2. Click **Show filters** if logged in — prefer portrait-oriented pins.
3. Do **not** bulk-download without user approval (licensing).
4. Log pin URLs in `apps/<app>/research/pinterest-candidates.jsonl` for user to pick.

## Phase E — Production (local scripts)

User picks images → copies to `pinterest_images/` → runs:

```bash
node scripts/generate-slides.js --config apps/<app>/config.json
```

## Agent stop conditions

- Login required and user not available → list queries to run manually, stop.
- No posts pass 28-day + view threshold → report niche gap, suggest new search terms.
- SnapTik fails → log URL, try TikTok Slide Downloader link, escalate to user.

## Search URL helper

```bash
node scripts/research-urls.js taskist
```

Prints ready-to-open TikTok + Pinterest URLs for that app.
