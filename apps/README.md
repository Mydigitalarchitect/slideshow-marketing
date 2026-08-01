# App workspaces

One folder per InnerPlay product. Each has its own niche, hooks, Pinterest images, posts, and Upload-Post profile.

| App | Folder | Category | Upload-Post profile |
|-----|--------|----------|---------------------|
| Taskist | [`taskist/`](taskist/) | productivity | `taskist` |
| Tend | [`tend/`](tend/) | relationship | `tend` |
| Tone Finder | [`tone-finder/`](tone-finder/) | music | `tone_finder` |
| Sleek | [`sleek/`](sleek/) | lifestyle | `sleek` |
| InnerPlay | [`innerplay/`](innerplay/) | wellness | `innerplay` |

Canonical metadata lives in [`registry.json`](registry.json).

## Add or refresh all apps

```bash
node scripts/bootstrap-apps.js --update
```

## Per-app commands

Replace `<app>` with `taskist`, `tend`, etc.

```bash
cp apps/<app>/config.example.json apps/<app>/config.json
# Edit config — set uploadPost.apiKey and verify profile name in Upload-Post dashboard

cp apps/<app>/slides-config.example.json apps/<app>/slides-config.json
node scripts/generate-slides.js --config apps/<app>/config.json
node scripts/post-to-platforms.js \
  --config apps/<app>/config.json \
  --dir apps/<app>/posts/$(date +%F)/output \
  --caption "..."
node scripts/daily-report.js --config apps/<app>/config.json
```

## Upload-Post profiles

Create a separate profile per app in the [Upload-Post dashboard](https://upload-post.com) so analytics and history stay isolated. The profile slug must match `uploadPost.profile` in each app's config.

## Browser research (@Browser)

Step 1 of the Frydberg pipeline (find viral formats) can be partially automated:

```bash
node scripts/research-urls.js taskist
```

Each app has `research/tiktok-searches.json` with niche queries and **28-day / Most recent** sort instructions.

**Before asking the agent to research:** log into TikTok (and Pinterest for images) in the Cursor Browser tab once. See [`references/browser-blocks.md`](../references/browser-blocks.md) for what works without login.

Log candidates to `apps/<app>/research/formats.jsonl` (gitignored).

## Repo mapping

| Marketing slug | Source code |
|----------------|-------------|
| `taskist` | `/taskist` |
| `tend` | `/tend` |
| `tone-finder` | `/tone-finder` |
| `sleek` | `/sleek` |
| `innerplay` | `/my-app` |
