# Publish workflow

## TikTok (recommended)

| Step | Tool | Human? |
|------|------|--------|
| Upload slides + caption | Upload-Post API | No |
| Land in drafts / inbox | Upload-Post + TikTok | No |
| Add trending sound | TikTok app | **Yes** |
| Tap Post | TikTok app | **Yes** |

Set `uploadPost.tiktokPublishMode: "draft"` in app config.

Why: server-timed auto-publish can reduce reach on new or high-volume accounts. Upload-Post still tracks `request_id` for analytics.

## Instagram

API publish via Upload-Post is usually fine. Include in `uploadPost.platforms`.

## After upload

1. Confirm `meta.json` in post output folder has `requestId`.
2. Next morning: `daily-report.js` cross-checks impressions vs RevenueCat (if enabled).

## Verify Upload-Post TikTok behavior

Confirm in Upload-Post dashboard that photo carousels for your profile go to **draft/inbox**, not live. Adjust API fields if their docs differ from `tiktok_privacy_level: SELF_ONLY`.
