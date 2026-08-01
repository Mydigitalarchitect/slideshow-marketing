# Browser research — blocks and workarounds

Tested July 2026 with Cursor `@Browser`. Honest limits before you expect full automation.

## What works without login

| Step | Site | Browser OK? | Notes |
|------|------|-------------|-------|
| TikTok search (limited) | tiktok.com | Partial | Results appear but login modal + cookie banner block clicks |
| TikTok view counts | tiktok.com | **No** | Need login or open each video; likes ≠ views |
| TikTok sort (Most liked / recent) | tiktok.com | **No** | Sort filters need logged-in session |
| TikTok Photo tab (slideshows) | tiktok.com | Partial | Tab exists; overlay blocks until dismissed |
| Pinterest grid | pinterest.com | **No** | Redirects to login wall for full search |
| SnapTik paste + download | snaptik.app | **Yes** | Textbox + Download fully automatable |
| SnapTik Slide Downloader | snaptik.app | **Yes** | Use once you have a slideshow URL |

## Hard blocks (need you)

1. **TikTok login** — For Most Recent / Most Liked, reliable view counts, and favoriting formats. Log in once in the Browser tab; session persists.
2. **Pinterest login** — Grid and high-res pins need an account. Alternative: PinDown extension on your Chrome (manual), or Apify actor (comment on Frydberg thread).
3. **28-day filter** — TikTok has no stable public URL param for “last 4 weeks”. Workaround:
   - Logged in → sort **Most recent**, scroll until posts are older than 28 days, stop.
   - Or open each candidate → check post date on video page.
4. **100k view threshold** — Only visible on video detail or with analytics tools. Search grid often shows likes only (e.g. 545, not 100k views).
5. **Captcha / rate limits** — SnapTik and TikTok may throttle heavy automated downloads.

## Recommended hybrid

```
YOU (once):     Log into TikTok + Pinterest in Browser tab
AGENT:          Dismiss cookies → search → Photo tab → scroll → log candidates
YOU:            Confirm view count + date on promising URLs
AGENT:          SnapTik download → save to apps/<app>/research/downloads/
YOU / CLAUDE:   Hook extraction on downloaded slides
AGENT:          Pinterest only after you’re logged in, or use pre-filled queries manually
```

## Cookie / modal dismissal (agent steps)

1. TikTok: click **Allow all** cookies → click **Close** on login modal (limited results remain).
2. Pinterest: skip until logged in — otherwise every search hits login page.

## SnapTik slideshow URL

After validating a TikTok URL, use:

- Main: https://snaptik.app/ — paste link → Download  
- Slideshow-specific: https://snaptik.app/ → **TikTok Slide Downloader** (footer tools)

Save files to: `apps/<app>/research/downloads/<YYYY-MM-DD>-<slug>/`

## If we want less manual work later

| Option | Pros | Cons |
|--------|------|------|
| Apify Pinterest actor | Bulk images, $5 free tier | Extra cost, setup |
| TikTok Creative Center | Trend data | Not slideshow-specific |
| Logged-in Browser session | Fits Frydberg flow | You log in once per machine |
| Manual phone scroll | Best signal | Not automatable |

## 4-week recency rule (operational)

When logging candidates in `formats.jsonl`:

- Set `postedAt` from video page when visible.
- If `postedAt` unknown, status stays `candidate` not `validated`.
- Reject if `postedAt` &gt; 28 days ago.
- Prefer **Most recent** sort when researching so the feed matches the window.
