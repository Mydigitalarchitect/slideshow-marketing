# Hybrid pipeline

## Research (manual + Claude)

1. Scroll TikTok niche — favorite viral slideshows (100k+ views, last 30 days).
2. Download with SnapTik / SSSTik.
3. Upload slides to Claude — extract hook structure, write 5–7 variations.
4. Ask Claude for 5 Pinterest search queries matching the aesthetic.
5. Save hooks to `apps/<name>/hooks/`.

## Production

1. Download Pinterest images → `apps/<name>/pinterest_images/`.
2. Edit `slides-config.json` (6 slides: hook → problem → 3 tips → CTA).
3. `node scripts/generate-slides.js --config apps/<name>/config.json`
4. Optional post-process: 2–3% grain, 1080p export, Telegram compress.

## Distribution

1. `node scripts/post-to-platforms.js --config ... --dir .../output --caption "..."`
2. TikTok: verify draft landed in app → add trending sound → Post manually.
3. Instagram: can publish via Upload-Post when listed in `platforms`.

## Measurement

1. `node scripts/check-analytics.js --config apps/<name>/config.json`
2. `node scripts/daily-report.js --config apps/<name>/config.json`
3. Apply matrix → change hooks, CTA, or format accordingly.

## Multi-app

Each InnerPlay product gets `apps/<name>/` with its own config, hooks, and posts. Shared scripts live in `scripts/`.
