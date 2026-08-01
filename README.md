# Slideshow marketing

Cross-app TikTok / Instagram slideshow pipeline for InnerPlay products. Combines:

- **Production (Frydberg):** TikTok research → Claude hooks → Pinterest images → Node canvas → UGC post-process
- **Distribution + metrics (Larry / Upload-Post):** upload, track `request_id`, daily conversion matrix

Each app gets its own workspace under `apps/<name>/`. See [`apps/README.md`](apps/README.md) for all products.

```bash
cd slideshow-marketing
npm install
npm run bootstrap

# Pick an app — copy config and add Upload-Post API key
cp apps/taskist/config.example.json apps/taskist/config.json
```

# 1. Put Pinterest JPGs in apps/taskist/pinterest_images/
# 2. Edit apps/taskist/slides-config.json (see slides-config.example.json)
node scripts/generate-slides.js --config apps/taskist/config.json

# 3. Upload to Upload-Post (TikTok → drafts; publish manually on phone)
node scripts/post-to-platforms.js \
  --config apps/taskist/config.json \
  --dir apps/taskist/posts/latest/output \
  --caption "Your caption #fyp"

# 4. Morning report
node scripts/daily-report.js --config apps/taskist/config.json --days 3
```

## Per-app layout

```
apps/taskist/
├── config.json              # secrets — gitignored
├── config.example.json
├── slides-config.json       # slide copy + image paths
├── pinterest_images/        # sourced backgrounds
├── posts/
│   └── 2026-07-27-hook-a/
│       ├── output/          # slide_01.png … slide_06.png
│       └── meta.json        # Upload-Post request_id
├── reports/                 # daily-report output
└── hooks/                   # saved hook variations (manual / Claude)
```

## TikTok publish rule

Automate upload and scheduling. **Publish from the TikTok app on your phone** (draft → add sound → Post). Upload-Post tracks the upload; the final tap stays human.

Other platforms (Instagram, etc.) can publish via API when `uploadPost.platforms` includes them.

## Scripts

| Script | Purpose |
|--------|---------|
| `init-app.js` | Create `apps/<name>/` workspace |
| `generate-slides.js` | Render 1080×1920 PNGs from `slides-config.json` |
| `post-to-platforms.js` | Upload carousel via Upload-Post API |
| `check-analytics.js` | Platform stats + upload history |
| `daily-report.js` | Views × conversions diagnostic matrix |

## References

- [`references/pipeline.md`](references/pipeline.md) — full hybrid workflow
- [`references/hook-prompts.md`](references/hook-prompts.md) — Claude extraction prompts
- [`references/publish-workflow.md`](references/publish-workflow.md) — draft vs API publish
- [`references/browser-research-playbook.md`](references/browser-research-playbook.md) — @Browser agent steps
- [`references/browser-blocks.md`](references/browser-blocks.md) — login limits and workarounds
- [`research/filters.json`](research/filters.json) — 28-day / 100k view rules

## Credits

Production flow adapted from [Noah Frydberg's slideshow guide](https://x.com/maverickecom). Distribution scripts adapted from [upload-post-larry-marketing-skill](https://github.com/Upload-Post/upload-post-larry-marketing-skill) (MIT).
