#!/usr/bin/env node
/**
 * Upload slideshow PNGs via Upload-Post API.
 *
 * Accepts slide_01.png (Frydberg) or slide1.png (Larry) naming.
 * TikTok: prefer draft mode — publish manually from the app.
 *
 * Usage:
 *   node scripts/post-to-platforms.js --config apps/taskist/config.json \
 *     --dir apps/taskist/posts/latest/output --caption "caption"
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const args = process.argv.slice(2);
function getArg(name) {
  const idx = args.indexOf(`--${name}`);
  return idx !== -1 ? args[idx + 1] : null;
}

const configPath = getArg('config');
const dir = getArg('dir');
const caption = getArg('caption');
const title = getArg('title') ?? '';

if (!configPath || !dir || !caption) {
  console.error(
    'Usage: node scripts/post-to-platforms.js --config <config.json> --dir <output-dir> --caption "text"'
  );
  process.exit(1);
}

const config = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
const BASE_URL = 'https://api.upload-post.com/api';
const API_KEY = process.env.UPLOAD_POST_API_KEY ?? config.uploadPost?.apiKey;
const PROFILE = config.uploadPost?.profile ?? 'upload_post';
const PLATFORMS = config.uploadPost?.platforms ?? ['tiktok', 'instagram'];
const tiktokMode = config.uploadPost?.tiktokPublishMode ?? 'draft';

if (!API_KEY || API_KEY.includes('UPLOAD_POST_API_KEY')) {
  console.error('Missing uploadPost.apiKey in config or UPLOAD_POST_API_KEY env var');
  process.exit(1);
}

function findSlideFiles(directory) {
  const files = [];
  for (let i = 1; i <= 35; i++) {
    const padded = path.join(directory, `slide_${String(i).padStart(2, '0')}.png`);
    const plain = path.join(directory, `slide${i}.png`);
    const jpgPlain = path.join(directory, `slide${i}.jpg`);
    if (fs.existsSync(padded)) {
      files.push(padded);
    } else if (fs.existsSync(plain)) {
      files.push(plain);
    } else if (fs.existsSync(jpgPlain)) {
      files.push(jpgPlain);
    } else {
      break;
    }
  }
  return files;
}

(async () => {
  const slideFiles = findSlideFiles(path.resolve(dir));
  if (slideFiles.length === 0) {
    console.error('No slides found. Expected slide_01.png or slide1.png in', dir);
    process.exit(1);
  }

  console.log(`Uploading ${slideFiles.length} slides to ${PLATFORMS.join(' + ')}`);
  if (PLATFORMS.includes('tiktok') && tiktokMode === 'draft') {
    console.log('TikTok mode: draft — publish manually from the TikTok app after upload.');
  }

  const form = new FormData();
  form.append('user', PROFILE);
  form.append('title', caption);
  form.append('async_upload', 'true');

  for (const platform of PLATFORMS) {
    form.append('platform[]', platform);
  }

  if (PLATFORMS.includes('tiktok') && tiktokMode === 'draft') {
    form.append('tiktok_privacy_level', 'SELF_ONLY');
  }

  for (const filePath of slideFiles) {
    const fileBuffer = fs.readFileSync(filePath);
    const ext = path.extname(filePath).toLowerCase();
    const mimeType = ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : 'image/png';
    const blob = new Blob([fileBuffer], { type: mimeType });
    form.append('photos[]', blob, path.basename(filePath));
    console.log(`  ${path.basename(filePath)}`);
  }

  const res = await fetch(`${BASE_URL}/upload_photos`, {
    method: 'POST',
    headers: { Authorization: `Apikey ${API_KEY}` },
    body: form,
  });

  const responseText = await res.text();
  let result;
  try {
    result = JSON.parse(responseText);
  } catch {
    console.error(`Non-JSON response (HTTP ${res.status}):`, responseText.slice(0, 500));
    process.exit(1);
  }

  if (!res.ok) {
    console.error(`Upload failed (HTTP ${res.status}):`, JSON.stringify(result, null, 2));
    process.exit(1);
  }

  const requestId = result.request_id ?? result.requestId ?? null;
  console.log('Upload submitted.');
  console.log(`Request ID: ${requestId}`);

  const meta = {
    requestId,
    caption,
    title,
    platforms: PLATFORMS,
    tiktokPublishMode: tiktokMode,
    profile: PROFILE,
    postedAt: new Date().toISOString(),
    slides: slideFiles.length,
    slideFiles: slideFiles.map((f) => path.basename(f)),
  };
  const metaPath = path.join(path.resolve(dir), 'meta.json');
  fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2));
  console.log(`Metadata saved to ${metaPath}`);

  if (tiktokMode === 'draft') {
    console.log('\nNext: open TikTok on your phone → drafts → add trending sound → Post.');
  }
})().catch((err) => {
  console.error('Network error:', err.message);
  process.exit(1);
});
