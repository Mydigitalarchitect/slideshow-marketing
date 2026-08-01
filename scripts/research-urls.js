#!/usr/bin/env node
/**
 * Print browser-ready research URLs for an app.
 *
 * Usage: node scripts/research-urls.js taskist
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');

const appKey = process.argv[2];
if (!appKey) {
  console.error('Usage: node scripts/research-urls.js <app-key>');
  process.exit(1);
}

const registry = JSON.parse(fs.readFileSync(path.join(root, 'apps', 'registry.json'), 'utf-8'));
const profile = registry.apps[appKey];
if (!profile) {
  console.error(`Unknown app: ${appKey}`);
  process.exit(1);
}

const researchDir = path.join(root, 'apps', appKey, 'research');
const searchesPath = path.join(researchDir, 'tiktok-searches.json');
const searches = fs.existsSync(searchesPath)
  ? JSON.parse(fs.readFileSync(searchesPath, 'utf-8'))
  : { queries: [] };

const filters = JSON.parse(fs.readFileSync(path.join(root, 'research', 'filters.json'), 'utf-8'));

console.log(`# Research URLs — ${profile.app.name}`);
console.log(`Recency: ${filters.recency.label} (${filters.recency.maxAgeDays} days)`);
console.log(`Min views: ${filters.validation.minViews.toLocaleString()}`);
console.log(`TikTok tab: ${filters.tiktok.preferredTab}\n`);

console.log('## TikTok (open in @Browser — log in first)\n');
for (const q of searches.queries ?? []) {
  const encoded = encodeURIComponent(q);
  console.log(`- ${q}`);
  console.log(`  https://www.tiktok.com/search?q=${encoded}`);
  console.log(`  → Click Photo tab → sort Most recent (4-week window)\n`);
}

console.log('## Pinterest (log in first)\n');
const pinterest = searches.pinterestQueries ?? profile.pinterestQueries ?? [];
for (const q of pinterest) {
  console.log(`- ${q}`);
  console.log(`  https://www.pinterest.com/search/pins/?q=${encodeURIComponent(q)}\n`);
}

console.log('## SnapTik (paste validated URLs here)\n');
console.log('https://snaptik.app/\n');

console.log('## Intake file\n');
console.log(`apps/${appKey}/research/formats.jsonl`);
