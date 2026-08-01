#!/usr/bin/env node
/** Auto-tag formats.jsonl with rejectReason (age, not slideshow). No browser. */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');

const app = process.argv[2];
if (!app) {
  console.error('Usage: node scripts/validate-formats.js <app>');
  process.exit(1);
}

const filters = JSON.parse(fs.readFileSync(path.join(root, 'research', 'filters.json'), 'utf-8'));
const maxAge = filters.recency.maxAgeDays;
const file = path.join(root, 'apps', app, 'research', 'formats.jsonl');
if (!fs.existsSync(file)) {
  console.log('No formats.jsonl');
  process.exit(0);
}

const now = new Date();

function parsePostedAt(raw) {
  if (!raw) return null;
  if (/^\d{4}-\d{1,2}-\d{1,2}$/.test(raw)) return new Date(raw);
  if (/^\d{1,2}-\d{1,2}$/.test(raw)) {
    const [m, d] = raw.split('-').map(Number);
    return new Date(now.getFullYear(), m - 1, d);
  }
  const rel = raw.match(/^(\d+)\s*([hdwm])\s*ago$/i);
  if (rel) {
    const n = Number(rel[1]);
    const unit = rel[2].toLowerCase();
    const dt = new Date(now);
    if (unit === 'h') dt.setHours(dt.getHours() - n);
    else if (unit === 'd') dt.setDate(dt.getDate() - n);
    else if (unit === 'w') dt.setDate(dt.getDate() - n * 7);
    else if (unit === 'm') dt.setMonth(dt.getMonth() - n);
    return dt;
  }
  return null;
}

const lines = fs.readFileSync(file, 'utf-8').trim().split('\n').filter(Boolean);
const updated = lines.map((line) => {
  const row = JSON.parse(line);
  if (!row.url?.includes('/photo/') && !row.url?.includes('/video/')) {
    row.isSlideshow = false;
    row.status = 'rejected';
    row.rejectReason = 'not slideshow';
    return JSON.stringify(row);
  }
  const posted = parsePostedAt(row.postedAt);
  if (posted) {
    const ageDays = (now - posted) / 86400000;
    row.ageDays = Math.round(ageDays);
    if (ageDays > maxAge) {
      row.status = 'rejected';
      row.rejectReason = `older than ${maxAge}d (${row.ageDays}d)`;
    } else if (row.viewsVisible && row.viewsVisible >= filters.validation.minViews) {
      row.status = 'validated';
      row.rejectReason = null;
    }
  }
  if (row.hookText && row.status === 'candidate' && row.ageDays != null && row.ageDays <= maxAge) {
    row.status = 'candidate';
    row.rejectReason = row.rejectReason ?? 'needs view count';
  }
  return JSON.stringify(row);
});

fs.writeFileSync(file, updated.join('\n') + '\n');
console.log(`Validated ${updated.length} rows in ${file}`);
