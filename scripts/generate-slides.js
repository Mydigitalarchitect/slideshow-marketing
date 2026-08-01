#!/usr/bin/env node
/**
 * Generate 1080×1920 slideshow PNGs from slides-config.json.
 *
 * Usage:
 *   node scripts/generate-slides.js --config apps/taskist/config.json
 *   node scripts/generate-slides.js --config apps/taskist/config.json --out apps/taskist/posts/week-01/output
 */

import { createCanvas, loadImage } from '@napi-rs/canvas';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');

const args = process.argv.slice(2);
function getArg(name) {
  const idx = args.indexOf(`--${name}`);
  return idx !== -1 ? args[idx + 1] : null;
}

const configPath = getArg('config');
const outOverride = getArg('out');

if (!configPath) {
  console.error('Usage: node scripts/generate-slides.js --config <config.json> [--out <output-dir>]');
  process.exit(1);
}

const config = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
const appDir = path.dirname(path.resolve(configPath));
const slidesConfigRel = config.production?.slidesConfig ?? 'slides-config.json';
const slidesConfigPath = path.isAbsolute(slidesConfigRel)
  ? slidesConfigRel
  : path.resolve(root, slidesConfigRel.startsWith('apps/') ? slidesConfigRel : path.join(appDir, slidesConfigRel));

if (!fs.existsSync(slidesConfigPath)) {
  console.error(`Missing slides config: ${slidesConfigPath}`);
  console.error('Copy slides-config.example.json to slides-config.json');
  process.exit(1);
}

const outputDir = outOverride
  ? path.resolve(outOverride)
  : path.join(appDir, 'posts', new Date().toISOString().slice(0, 10), config.production?.outputSubdir ?? 'output');

const W = 1080;
const H = 1920;
const OVERLAY = `rgba(0,0,0,${config.production?.overlayOpacity ?? 0.52})`;
const slides = JSON.parse(fs.readFileSync(slidesConfigPath, 'utf-8'));

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function resolveImagePath(imagePath) {
  if (path.isAbsolute(imagePath)) return imagePath;
  return path.resolve(path.dirname(slidesConfigPath), imagePath);
}

async function generateSlide(slide, index) {
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');
  const imgPath = resolveImagePath(slide.imagePath);

  if (!fs.existsSync(imgPath)) {
    throw new Error(`Image not found: ${imgPath}`);
  }

  const img = await loadImage(imgPath);
  const scale = Math.max(W / img.width, H / img.height);
  ctx.drawImage(
    img,
    (W - img.width * scale) / 2,
    (H - img.height * scale) / 2,
    img.width * scale,
    img.height * scale
  );

  ctx.fillStyle = OVERLAY;
  ctx.fillRect(0, 0, W, H);

  for (const line of slide.lines) {
    ctx.font = `${line.weight} ${line.size}px sans-serif`;
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,0.75)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 4;

    const wrapped = wrapText(ctx, line.text, W - 160);
    wrapped.forEach((l, i) => {
      ctx.fillText(l, W / 2, line.y + i * line.size * 1.2);
    });
  }

  fs.mkdirSync(outputDir, { recursive: true });
  const out = path.join(outputDir, `slide_${String(index + 1).padStart(2, '0')}.png`);
  fs.writeFileSync(out, canvas.toBuffer('image/png'));
  console.log(`✓ ${path.relative(root, out)}`);
}

(async () => {
  for (let i = 0; i < slides.length; i++) {
    await generateSlide(slides[i], i);
  }
  console.log(`\nDone → ${path.relative(root, outputDir)}/`);
  console.log('Post-process (optional): grain in CapCut, 1080p export, Telegram compress before upload.');
})().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
