#!/usr/bin/env node
/**
 * Create a per-app workspace under apps/<name>/.
 *
 * Usage: node scripts/init-app.js <app-name>
 * Example: node scripts/init-app.js taskist
 */

import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const registryPath = path.join(root, 'apps', 'registry.json');

const appName = process.argv[2];
if (!appName || appName.startsWith('-')) {
  console.error('Usage: node scripts/init-app.js <app-name>');
  console.error('Known apps:', fs.existsSync(registryPath)
    ? Object.keys(JSON.parse(fs.readFileSync(registryPath, 'utf-8')).apps).join(', ')
    : '(none — add to apps/registry.json)');
  process.exit(1);
}

if (fs.existsSync(registryPath)) {
  const registry = JSON.parse(fs.readFileSync(registryPath, 'utf-8'));
  if (registry.apps[appName]) {
    const result = spawnSync(process.execPath, [path.join(__dirname, 'bootstrap-apps.js'), '--update'], {
      cwd: root,
      stdio: 'inherit',
    });
    process.exit(result.status ?? 0);
  }
}

const appDir = path.join(root, 'apps', appName);
const dirs = [
  appDir,
  path.join(appDir, 'pinterest_images'),
  path.join(appDir, 'posts'),
  path.join(appDir, 'reports'),
  path.join(appDir, 'hooks'),
];

for (const dir of dirs) {
  fs.mkdirSync(dir, { recursive: true });
  console.log(`Created ${path.relative(root, dir)}/`);
}

const configExample = {
  app: {
    name: appName,
    description: '',
    audience: '',
    problem: '',
    category: 'productivity',
    appStoreUrl: '',
    isMobileApp: true,
  },
  production: {
    imageSource: 'pinterest',
    slidesConfig: `apps/${appName}/slides-config.json`,
    outputSubdir: 'output',
    overlayOpacity: 0.52,
  },
  uploadPost: {
    apiKey: '${UPLOAD_POST_API_KEY}',
    profile: 'upload_post',
    platforms: ['tiktok', 'instagram'],
    tiktokPublishMode: 'draft',
  },
  revenuecat: {
    enabled: false,
    v2SecretKey: '',
    projectId: '',
  },
  posting: {
    schedule: ['07:30', '16:30', '21:00'],
  },
};

const configExamplePath = path.join(appDir, 'config.example.json');
if (!fs.existsSync(configExamplePath)) {
  fs.writeFileSync(configExamplePath, JSON.stringify(configExample, null, 2));
  console.log(`Wrote ${path.relative(root, configExamplePath)}`);
}

const slidesExample = [
  {
    imagePath: `./pinterest_images/example.jpg`,
    lines: [
      { text: 'Hook line one', size: 88, weight: 'bold', y: 860 },
      { text: 'Hook line two', size: 72, weight: 'normal', y: 970 },
    ],
  },
  {
    imagePath: `./pinterest_images/example.jpg`,
    lines: [{ text: 'Problem slide copy', size: 72, weight: 'bold', y: 900 }],
  },
  {
    imagePath: `./pinterest_images/example.jpg`,
    lines: [{ text: 'First tip', size: 72, weight: 'bold', y: 900 }],
  },
  {
    imagePath: `./pinterest_images/example.jpg`,
    lines: [{ text: 'Second tip', size: 72, weight: 'bold', y: 900 }],
  },
  {
    imagePath: `./pinterest_images/example.jpg`,
    lines: [{ text: 'Third tip', size: 72, weight: 'bold', y: 900 }],
  },
  {
    imagePath: `./pinterest_images/example.jpg`,
    lines: [
      { text: 'CTA headline', size: 80, weight: 'bold', y: 860 },
      { text: 'link in bio', size: 52, weight: 'normal', y: 960 },
    ],
  },
];

const slidesExamplePath = path.join(appDir, 'slides-config.example.json');
if (!fs.existsSync(slidesExamplePath)) {
  fs.writeFileSync(slidesExamplePath, JSON.stringify(slidesExample, null, 2));
  console.log(`Wrote ${path.relative(root, slidesExamplePath)}`);
}

const gitkeep = path.join(appDir, 'pinterest_images', '.gitkeep');
if (!fs.existsSync(gitkeep)) {
  fs.writeFileSync(gitkeep, '');
}

console.log(`\nNext: cp apps/${appName}/config.example.json apps/${appName}/config.json and fill in uploadPost.apiKey`);
