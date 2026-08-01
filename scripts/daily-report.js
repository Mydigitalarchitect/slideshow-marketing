#!/usr/bin/env node
/**
 * Daily report: Upload-Post analytics + optional RevenueCat + conversion matrix.
 *
 * Usage: node scripts/daily-report.js --config apps/taskist/config.json [--days 3]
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

if (!configPath) {
  console.error('Usage: node scripts/daily-report.js --config <config.json> [--days 3]');
  process.exit(1);
}

const config = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
const baseDir = path.dirname(path.resolve(configPath));
const BASE_URL = 'https://api.upload-post.com/api';
const API_KEY = process.env.UPLOAD_POST_API_KEY ?? config.uploadPost?.apiKey;
const PROFILE = config.uploadPost?.profile ?? 'upload_post';
const PLATFORMS = config.uploadPost?.platforms ?? ['tiktok', 'instagram'];

if (!API_KEY) {
  console.error('Missing uploadPost.apiKey');
  process.exit(1);
}

async function uploadPostAPI(endpoint) {
  const res = await fetch(`${BASE_URL}${endpoint}`, {
    headers: { Authorization: `Apikey ${API_KEY}` },
  });
  if (!res.ok) throw new Error(`API ${endpoint} failed (${res.status})`);
  return res.json();
}

function loadJson(file, fallback) {
  if (!fs.existsSync(file)) return fallback;
  return JSON.parse(fs.readFileSync(file, 'utf-8'));
}

function saveJson(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

async function getRevenueCatMetrics(startDate) {
  if (!config.revenuecat?.enabled || !config.revenuecat?.v2SecretKey) return null;
  const headers = {
    Authorization: `Bearer ${config.revenuecat.v2SecretKey}`,
    'Content-Type': 'application/json',
  };
  try {
    const overviewRes = await fetch(
      `https://api.revenuecat.com/v2/projects/${config.revenuecat.projectId}/metrics/overview`,
      { headers }
    );
    const overview = await overviewRes.json();
    const txRes = await fetch(
      `https://api.revenuecat.com/v2/projects/${config.revenuecat.projectId}/transactions?start_from=${startDate.toISOString()}&limit=100`,
      { headers }
    );
    const transactions = await txRes.json();
    const metricsMap = {};
    overview.metrics?.forEach((m) => {
      metricsMap[m.id] = m.value;
    });
    return {
      mrr: metricsMap.mrr ?? 0,
      activeTrials: metricsMap.active_trials ?? 0,
      activeSubscribers: metricsMap.active_subscriptions ?? 0,
      newCustomers: metricsMap.new_customers ?? 0,
      transactions: transactions.items ?? [],
    };
  } catch (e) {
    console.log(`RevenueCat error: ${e.message}`);
    return null;
  }
}

function diagnose(viewsGood, conversionGood, hasConversionData) {
  if (viewsGood && (!hasConversionData || conversionGood)) {
    return 'SCALE — make 3 variations of winning hooks';
  }
  if (viewsGood && hasConversionData && !conversionGood) {
    return 'FIX CTA — hooks work, downstream broken';
  }
  if (!viewsGood && hasConversionData && conversionGood) {
    return 'FIX HOOKS — content converts, needs reach';
  }
  return 'RESET — try new format and research';
}

(async () => {
  const now = new Date();
  const startDate = new Date(now - days * 86400000);
  const dateStr = now.toISOString().slice(0, 10);

  const platformStats = {};
  try {
    const analytics = await uploadPostAPI(`/analytics/${PROFILE}?platforms=${PLATFORMS.join(',')}`);
    for (const platform of PLATFORMS) {
      const data = analytics[platform];
      if (data && !data.error) {
        platformStats[platform] = {
          followers: data.followers ?? 0,
          impressions: data.impressions ?? 0,
          reach: data.reach ?? 0,
        };
      }
    }
  } catch (err) {
    console.log(`Analytics: ${err.message}`);
  }

  const prevPlatformStats = loadJson(path.join(baseDir, 'platform-stats.json'), null);
  saveJson(path.join(baseDir, 'platform-stats.json'), { date: dateStr, stats: platformStats });

  const rcMetrics = await getRevenueCatMetrics(startDate);
  const rcPrev = loadJson(path.join(baseDir, 'rc-snapshot.json'), null);
  if (rcMetrics) saveJson(path.join(baseDir, 'rc-snapshot.json'), { date: dateStr, ...rcMetrics });

  let report = `# Daily report — ${config.app?.name ?? 'app'} — ${dateStr}\n\n`;
  report += `## Platform stats (${days}d window)\n\n`;

  for (const platform of PLATFORMS) {
    const stats = platformStats[platform];
    if (!stats) continue;
    const prev = prevPlatformStats?.stats?.[platform];
    const impressionDelta = prev ? stats.impressions - (prev.impressions ?? 0) : stats.impressions;
    const viewsPerDay = Math.round(impressionDelta / days);
    const viewsGood = viewsPerDay > 3000;

    let conversionGood = false;
    const hasRC = Boolean(rcMetrics && rcPrev);
    if (hasRC) {
      const subDelta = rcMetrics.activeSubscribers - (rcPrev.activeSubscribers ?? 0);
      const trialDelta = rcMetrics.activeTrials - (rcPrev.activeTrials ?? 0);
      conversionGood = subDelta + trialDelta > 2;
    }

    report += `### ${platform}\n`;
    report += `- Impressions delta: +${impressionDelta.toLocaleString()} (~${viewsPerDay.toLocaleString()}/day)\n`;
    report += `- **${diagnose(viewsGood, conversionGood, hasRC)}**\n\n`;
  }

  if (rcMetrics) {
    report += `## RevenueCat\n\n`;
    report += `- MRR: $${rcMetrics.mrr}\n`;
    report += `- Subscribers: ${rcMetrics.activeSubscribers}\n`;
    report += `- Trials: ${rcMetrics.activeTrials}\n`;
    report += `- New customers (28d): ${rcMetrics.newCustomers}\n\n`;
  }

  report += `## Matrix\n\n`;
  report += `| Views | Conversions | Action |\n`;
  report += `|-------|-------------|--------|\n`;
  report += `| High | High | Scale winning hooks |\n`;
  report += `| High | Low | Fix CTA / bio / App Store page |\n`;
  report += `| Low | High | Fix hooks / Pinterest aesthetic |\n`;
  report += `| Low | Low | New format from TikTok research |\n\n`;

  const reportsDir = path.join(baseDir, 'reports');
  fs.mkdirSync(reportsDir, { recursive: true });
  const reportPath = path.join(reportsDir, `${dateStr}.md`);
  fs.writeFileSync(reportPath, report);
  console.log(report);
  console.log(`\nSaved ${reportPath}`);
})();
