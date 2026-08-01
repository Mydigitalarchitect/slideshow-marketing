# CDP snippets (paste into @Browser browser_cdp)

One CDP call beats multiple snapshots. Use `Runtime.evaluate` with `returnByValue: true`.

## List photo results (after Photo tab search)

```javascript
(() => {
  const links = [...document.querySelectorAll('a[href*="/photo/"], a[href*="/video/"]')];
  return links.slice(0, 15).map((a) => ({
    href: a.href.split('?')[0],
    text: (a.innerText || '').trim().slice(0, 20),
  }));
})()
```

## Detail page — caption, date, likes (single navigation)

```javascript
(() => {
  const text = document.body?.innerText || '';
  const dateMatch = text.match(/·\s*(\d{4}-\d{1,2}-\d{1,2}|\d{1,2}-\d{1,2}|\d{1,2}w ago)/);
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  return {
    url: location.href.split('?')[0],
    title: document.title,
    postedAt: dateMatch ? dateMatch[1] : null,
    preview: lines.slice(0, 30),
  };
})()
```

## Auto-reject old posts (28d)

After detail extract, reject if `postedAt` is `YYYY-M-D` and older than 28 days, or contains `2024`.

## Import to repo

Save CDP list as `candidates.json`, then:

```bash
node scripts/import-candidates.js taskist candidates.json
node scripts/research-report.js taskist
```

## Credit budget per query

| Step | Calls |
|------|-------|
| Search + Photo tab | 1 navigate, 1 click |
| Extract grid | 1 CDP |
| Detail check top 2 | 2 navigate + 2 CDP |
| Import + report | local shell |

**Total ~6 browser actions per query** — not 6 queries at once.
