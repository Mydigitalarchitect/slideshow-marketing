# Research intake

Per-app TikTok format discovery before production.

## Files

| File | Purpose |
|------|---------|
| `tiktok-searches.json` | Niche queries + 28-day sort rules |
| `formats.jsonl` | One JSON object per line — candidates (gitignored) |
| `downloads/` | SnapTik saves (gitignored) |
| `pinterest-candidates.jsonl` | Pin URLs to review (gitignored) |

## Quick start

```bash
node scripts/research-urls.js <app>
```

Open URLs in @Browser (TikTok logged in → Photo tab → **Most recent**).

## Validation (from `research/filters.json`)

- Posted within **28 days**
- **100k+ views** (check video detail page)
- Slideshow / photo carousel
- Easy to recreate
- Format repeats across multiple creators

## Schema

See [`research/intake-schema.json`](../../research/intake-schema.json).
