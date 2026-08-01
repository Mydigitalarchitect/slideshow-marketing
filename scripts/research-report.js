#!/usr/bin/env node
/** Compact markdown report from formats.jsonl — no API calls. */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');

const app = process.argv[2];
if (!app) {
  console.error('Usage: node scripts/research-report.js <app>');
  process.exit(1);
}

const filters = JSON.parse(fs.readFileSync(path.join(root, 'research', 'filters.json'), 'utf-8'));
const file = path.join(root, 'apps', app, 'research', 'formats.jsonl');
if (!fs.existsSync(file)) {
  console.log(`No research yet: ${file}`);
  process.exit(0);
}

const rows = fs.readFileSync(file, 'utf-8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l));
const maxAge = filters.recency.maxAgeDays;
const minViews = filters.validation.minViews;

const now = Date.now();
const isRecent = (d) => {
  if (!d) return null;
  const t = new Date(d).getTime();
  if (Number.isNaN(t)) return null;
  return (now - t) / 86400000 <= maxAge;
};

let md = `# Research report — ${app} — ${new Date().toISOString().slice(0, 10)}\n\n`;
md += `Rules: ≤${maxAge}d · ≥${minViews.toLocaleString()} views · slideshow\n\n`;
md += `| Status | URL | Views | Posted | Query |\n|--------|-----|-------|--------|-------|\n`;

for (const r of rows) {
  const recent = isRecent(r.postedAt);
  const recentLabel = recent === null ? '?' : recent ? 'ok' : 'old';
  md += `| ${r.status} | ${(r.url || '').slice(0, 40)}… | ${r.viewsVisible ?? '—'} | ${r.postedAt ?? recentLabel} | ${r.query ?? '—'} |\n`;
}

const out = path.join(root, 'apps', app, 'research', 'report.md');
fs.writeFileSync(out, md);
console.log(md);
console.log(`\nSaved ${path.relative(root, out)}`);
