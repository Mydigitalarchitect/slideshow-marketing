#!/usr/bin/env node
/**
 * Import CDP-extracted candidates from stdin or JSON file.
 * Agent runs CDP once, pipes results here — no repeated browser turns.
 *
 * Usage:
 *   node scripts/import-candidates.js taskist candidates.json
 *   echo '[{"url":"...","likesVisible":"27.1K"}]' | node scripts/import-candidates.js taskist
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');

const app = process.argv[2];
const fileArg = process.argv[3];

if (!app) {
  console.error('Usage: node scripts/import-candidates.js <app> [candidates.json]');
  process.exit(1);
}

async function readInput() {
  if (fileArg) {
    return JSON.parse(fs.readFileSync(fileArg, 'utf-8'));
  }
  const chunks = [];
  for await (const c of process.stdin) chunks.push(c);
  const raw = chunks.join('').trim();
  if (!raw) throw new Error('No stdin JSON');
  return JSON.parse(raw);
}

const filters = JSON.parse(fs.readFileSync(path.join(root, 'research', 'filters.json'), 'utf-8'));
const queryMeta = fs.existsSync(path.join(root, 'apps', app, 'research', 'tiktok-searches.json'))
  ? JSON.parse(fs.readFileSync(path.join(root, 'apps', app, 'research', 'tiktok-searches.json'), 'utf-8'))
  : {};

const items = await readInput();
const outDir = path.join(root, 'apps', app, 'research');
fs.mkdirSync(outDir, { recursive: true });
const outFile = path.join(outDir, 'formats.jsonl');

const existing = fs.existsSync(outFile)
  ? new Set(fs.readFileSync(outFile, 'utf-8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l).url))
  : new Set();

let added = 0;
for (const item of items) {
  const url = item.href ?? item.url;
  if (!url || existing.has(url)) continue;
  const entry = {
    discoveredAt: new Date().toISOString().slice(0, 10),
    app,
    query: item.query ?? queryMeta.lastQuery ?? null,
    url,
    likesVisible: item.text ?? item.likesVisible ?? null,
    viewsVisible: item.viewsVisible ?? null,
    postedAt: item.postedAt ?? null,
    isSlideshow: url.includes('/photo/'),
    hookText: item.hookText ?? null,
    status: item.status ?? 'candidate',
    rejectReason: item.rejectReason ?? null,
    downloadDir: null,
  };
  fs.appendFileSync(outFile, JSON.stringify(entry) + '\n');
  existing.add(url);
  added++;
}

console.log(`Imported ${added} new candidates → ${path.relative(root, outFile)}`);
