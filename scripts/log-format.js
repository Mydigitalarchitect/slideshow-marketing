#!/usr/bin/env node
/** Append one research candidate. Keeps browser sessions short — log and move on. */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');

const args = process.argv.slice(2);
const app = args[0];
if (!app) {
  console.error('Usage: node scripts/log-format.js <app> \'{"url":"...", ...}\'');
  process.exit(1);
}

let payload = args.slice(1).join(' ');
if (!payload) {
  console.error('Missing JSON payload');
  process.exit(1);
}

const entry = JSON.parse(payload);
entry.app = entry.app ?? app;
entry.discoveredAt = entry.discoveredAt ?? new Date().toISOString().slice(0, 10);
entry.status = entry.status ?? 'candidate';

const dir = path.join(root, 'apps', app, 'research');
fs.mkdirSync(dir, { recursive: true });
const file = path.join(dir, 'formats.jsonl');
fs.appendFileSync(file, JSON.stringify(entry) + '\n');
console.log(`Logged → ${path.relative(root, file)}`);
