#!/usr/bin/env node
/**
 * Bootstrap all app workspaces from apps/registry.json.
 *
 * Usage:
 *   node scripts/bootstrap-apps.js           # create missing apps only
 *   node scripts/bootstrap-apps.js --update  # refresh config.example + slides examples
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const registryPath = path.join(root, 'apps', 'registry.json');

const update = process.argv.includes('--update');

const registry = JSON.parse(fs.readFileSync(registryPath, 'utf-8'));

function slideExamples(appKey, profile) {
  const hook = profile.hookAngle.split('/')[0].trim();
  const name = profile.app.name;

  return [
    {
      imagePath: './pinterest_images/example.jpg',
      lines: [
        { text: `POV: ${hook}`, size: 80, weight: 'bold', y: 860 },
        { text: 'and nobody told you this', size: 64, weight: 'normal', y: 970 },
      ],
    },
    {
      imagePath: './pinterest_images/example.jpg',
      lines: [{ text: profile.app.problem.slice(0, 60), size: 68, weight: 'bold', y: 900 }],
    },
    {
      imagePath: './pinterest_images/example.jpg',
      lines: [{ text: profile.app.description.split('.')[0], size: 64, weight: 'bold', y: 900 }],
    },
    {
      imagePath: './pinterest_images/example.jpg',
      lines: [{ text: 'Five minutes. One tap.', size: 72, weight: 'bold', y: 900 }],
    },
    {
      imagePath: './pinterest_images/example.jpg',
      lines: [{ text: 'No setup. No guilt.', size: 72, weight: 'bold', y: 900 }],
    },
    {
      imagePath: './pinterest_images/example.jpg',
      lines: [
        { text: name, size: 80, weight: 'bold', y: 860 },
        { text: `Search ${name} on the App Store`, size: 52, weight: 'normal', y: 960 },
      ],
    },
  ];
}

function buildConfig(appKey, profile) {
  return {
    app: {
      ...profile.app,
      category: profile.category,
      isMobileApp: true,
    },
    production: {
      imageSource: 'pinterest',
      slidesConfig: `apps/${appKey}/slides-config.json`,
      outputSubdir: 'output',
      overlayOpacity: 0.52,
      pinterestQueries: profile.pinterestQueries,
    },
    uploadPost: {
      apiKey: 'YOUR_UPLOAD_POST_API_KEY',
      profile: profile.uploadPostProfile,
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
    repoFolder: profile.folder,
  };
}

for (const [appKey, profile] of Object.entries(registry.apps)) {
  const appDir = path.join(root, 'apps', appKey);
  const dirs = [
    appDir,
    path.join(appDir, 'pinterest_images'),
    path.join(appDir, 'posts'),
    path.join(appDir, 'reports'),
    path.join(appDir, 'hooks'),
    path.join(appDir, 'research'),
    path.join(appDir, 'research', 'downloads'),
  ];

  for (const dir of dirs) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const gitkeep = path.join(appDir, 'pinterest_images', '.gitkeep');
  if (!fs.existsSync(gitkeep)) fs.writeFileSync(gitkeep, '');

  const configExamplePath = path.join(appDir, 'config.example.json');
  const slidesExamplePath = path.join(appDir, 'slides-config.example.json');
  const hooksReadmePath = path.join(appDir, 'hooks', 'README.md');

  if (update || !fs.existsSync(configExamplePath)) {
    fs.writeFileSync(configExamplePath, JSON.stringify(buildConfig(appKey, profile), null, 2));
    console.log(`Wrote ${path.relative(root, configExamplePath)}`);
  }

  if (update || !fs.existsSync(slidesExamplePath)) {
    fs.writeFileSync(slidesExamplePath, JSON.stringify(slideExamples(appKey, profile), null, 2));
    console.log(`Wrote ${path.relative(root, slidesExamplePath)}`);
  }

  if (update || !fs.existsSync(hooksReadmePath)) {
    const hooksReadme = `# ${profile.app.name} hooks

Niche: **${profile.category}**
Angle: ${profile.hookAngle}

## Pinterest queries (starter)

${profile.pinterestQueries.map((q) => `- ${q}`).join('\n')}

Save Claude hook variations here as \`YYYY-MM-DD-format-name.md\`.
`;
    fs.writeFileSync(hooksReadmePath, hooksReadme);
  }
}

console.log(`\nBootstrapped ${Object.keys(registry.apps).length} apps.`);
console.log('Per app: cp apps/<name>/config.example.json apps/<name>/config.json');
