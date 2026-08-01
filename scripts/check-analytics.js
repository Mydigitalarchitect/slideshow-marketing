#!/usr/bin/env node
/**
 * Platform analytics + upload history via Upload-Post.
 *
 * Usage: node scripts/check-analytics.js --config apps/taskist/config.json [--days 3]
 */

import fs from 'fs';
import path from 'path';

const args = process.argv.slice(2);
function getArg(name) {
  const idx = args.indexOf(`--${name}`);
  return idx !== -1 ? args[idx + 1] : null;
}

const configPath = getArg('config');
const days = parseInt(getArg('days') ?? '3', 10);
const profileOverride = getArg('profile');

if (!configPath) {
  console.error('Usage: node scripts/check-analytics.js --config <config.json> [--days 3]');
  process.exit(1);
}

const config = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
const BASE_URL = 'https://api.upload-post.com/api';
const API_KEY = process.env.UPLOAD_POST_API_KEY ?? config.uploadPost?.apiKey;
const PROFILE = profileOverride ?? config.uploadPost?.profile ?? 'upload_post';
const PLATFORMS = config.uploadPost?.platforms ?? ['tiktok', 'instagram'];

if (!API_KEY) {
  console.error('Missing uploadPost.apiKey');
  process.exit(1);
}

async function api(method, endpoint) {
  const res = await fetch(`${BASE_URL}${endpoint}`, {
    method,
    headers: { Authorization: `Apikey ${API_KEY}` },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`API ${endpoint} failed (${res.status}): ${text.slice(0, 200)}`);
  }
  return res.json();
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const now = new Date();
  const startDate = new Date(now - days * 86400000);

  console.log(`Analytics (last ${days} days)\nProfile: ${PROFILE}\nPlatforms: ${PLATFORMS.join(', ')}\n`);

  try {
    const analytics = await api('GET', `/analytics/${PROFILE}?platforms=${PLATFORMS.join(',')}`);
    for (const platform of PLATFORMS) {
      const data = analytics[platform];
      if (!data || data.error) {
        console.log(`${platform}: no data`);
        continue;
      }
      console.log(`${platform.toUpperCase()}:`);
      if (data.followers !== undefined) console.log(`  Followers: ${data.followers.toLocaleString()}`);
      if (data.impressions !== undefined) console.log(`  Impressions: ${data.impressions.toLocaleString()}`);
      if (data.reach !== undefined) console.log(`  Reach: ${data.reach.toLocaleString()}`);
      console.log('');
    }
  } catch (err) {
    console.log(`Analytics error: ${err.message}\n`);
  }

  const allUploads = [];
  let page = 1;
  try {
    while (page <= 10) {
      const history = await api('GET', `/uploadposts/history?page=${page}&limit=50&profile_username=${PROFILE}`);
      const items = history.history ?? [];
      if (items.length === 0) break;
      for (const item of items) {
        if (new Date(item.upload_timestamp) < startDate) {
          page = 11;
          break;
        }
        allUploads.push(item);
      }
      if (items.length < 50) break;
      page++;
      await sleep(300);
    }
  } catch (err) {
    console.log(`History error: ${err.message}\n`);
  }

  const postsByRequestId = {};
  for (const upload of allUploads.filter((u) => PLATFORMS.includes(u.platform?.toLowerCase()))) {
    const rid = upload.request_id ?? 'unknown';
    if (!postsByRequestId[rid]) {
      postsByRequestId[rid] = {
        requestId: rid,
        caption: upload.post_title ?? upload.post_caption ?? '',
        uploadDate: upload.upload_timestamp,
        platforms: {},
        success: true,
      };
    }
    postsByRequestId[rid].platforms[upload.platform] = {
      success: upload.success,
      postUrl: upload.post_url ?? null,
      error: upload.error_message ?? null,
    };
    if (!upload.success) postsByRequestId[rid].success = false;
  }

  const posts = Object.values(postsByRequestId).sort(
    (a, b) => new Date(b.uploadDate) - new Date(a.uploadDate)
  );

  for (const post of posts) {
    const status = post.success ? 'ok' : 'fail';
    console.log(`${post.uploadDate?.slice(0, 10)} [${status}] ${post.caption.slice(0, 55)}...`);
    console.log(`  request_id: ${post.requestId}`);
  }

  const baseDir = path.dirname(path.resolve(configPath));
  const snapshotPath = path.join(baseDir, 'analytics-snapshot.json');
  fs.writeFileSync(
    snapshotPath,
    JSON.stringify(
      {
        date: now.toISOString(),
        profile: PROFILE,
        posts: posts.map((p) => ({
          requestId: p.requestId,
          caption: p.caption.slice(0, 70),
          success: p.success,
          platforms: p.platforms,
        })),
      },
      null,
      2
    )
  );
  console.log(`\nSaved ${snapshotPath}`);
})();
