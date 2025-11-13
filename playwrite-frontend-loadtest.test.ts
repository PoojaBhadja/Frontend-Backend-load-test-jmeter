// // tests/performance/main-multiuser-perf.test.ts
// import { chromium } from '@playwright/test';
// import user1Flow from './users/user1-flow.ts'; // Use .js for ES module resolution
// import { runUserFlow } from './utils/metrics.ts';
// import { generateFinalReport } from './utils/report-generator.ts';

// const users = [
//   { email: 'poojavachhani510@gmail.com', password: 'Abc@123@Qwe@987', flow: user1Flow },
//   // { email: 'sanjana.sn@xfactr.ai', password: 'Pass@123', flow: user2Flow },
// ];

// async function runUser(user: any) {
//   const browser = await chromium.launch({ headless: true });
//   const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
//   const page = await context.newPage();

//   // Track network events safely (approximate sizes)
//   (page as any).networkEvents = [];
//   page.on('response', (res) => {
//     try {
//       const type = res.request().resourceType();
//       if (type !== 'script' && type !== 'stylesheet') return;

//       const size = parseInt(res.headers()['content-length'] || '0', 10);
//       (page as any).networkEvents.push({ url: res.url(), resourceType: type, size });
//     } catch {}
//   });

//   console.log(`\n✅ Starting flow for ${user.email}`);
//   const start = Date.now();

//   try {
//     await user.flow(page, user);
//   } catch (err) {
//     console.error(`❌ Flow failed for ${user.email}:`, err);
//   }

//   const end = Date.now();
//   console.log(`✅ Completed flow for ${user.email}`);

//   // Small wait to allow pending requests to finish (avoid networkidle hang)
//   await page.waitForTimeout(1000);

//   // Collect all metrics
//   const perfData = await runUserFlow(page, user);
//   perfData.totalLoadTime = end - start;

//   // Network summary for JS/CSS
//   const networkEvents = (page as any).networkEvents;
//   perfData.unminifiedFiles = networkEvents
//     .filter((r: any) => r.resourceType === 'script' && !r.url.endsWith('.min.js'))
//     .map((r: any) => ({ url: r.url, sizeKB: r.size / 1024 }));

//   perfData.unusedJsSizeKB = networkEvents
//     .filter((r: any) => r.resourceType === 'script')
//     .reduce((sum: number, r: any) => sum + r.size / 1024, 0);

//   perfData.unusedCssSizeKB = networkEvents
//     .filter((r: any) => r.resourceType === 'stylesheet')
//     .reduce((sum: number, r: any) => sum + r.size / 1024, 0);

//   await generateFinalReport(perfData, user);

//   await browser.close();
// }

// async function main() {
//   console.log('⚡ Starting multi-user frontend performance test...');

//   // Parallel execution using Promise.allSettled
//   const results = await Promise.allSettled(users.map(runUser));

//   results.forEach((res, i) => {
//     if (res.status === 'rejected') {
//       console.error(`❌ User ${users[i].email} failed:`, res.reason);
//     }
//   });

//   console.log('✅ All user flows completed.');
// }

// main().catch((err) => {
//   console.error('❌ Test execution failed:', err);
//   process.exit(1);
// });


// Run with: npx ts-node main-multiuser-perf-lighthouse.test.ts
import fs from 'fs';
import { parse } from 'json2csv';
import path from 'path';

import { chromium } from 'playwright';
import lighthouse from 'lighthouse';
import { launch } from 'chrome-launcher';

interface UserInfo {
  email: string;
  password: string;
}

const users: UserInfo[] = [
  //  { email: 'pooja.b@xfactr.ai', password: 'Password#1234' },
  //  { email: 'hema.ak@xfactr.ai', password: 'Password#1234'},
  { email: 'nikhil.p@xfactr.ai', password: 'Password#1234' },
];

// ✅ Expected thresholds
const EXPECTED = {
  firstContentfulPaint: 1800,
  largestContentfulPaint: 2500,
  speedIndex: 2000,
  timeToInteractive: 3000,
  totalBlockingTime: 200,
  cumulativeLayoutShift: 0.1,
};

function formatMs(v: number) {
  return v && v < 10 ? v.toFixed(3) : v ? `${v.toFixed(0)} ms` : '-';
}

function evaluate(metric: string, actual: number) {
  const expected = EXPECTED[metric as keyof typeof EXPECTED];
  if (expected === undefined) return ['❓ Unknown', '', ''];
  if (metric === 'cumulativeLayoutShift') {
    if (actual > expected * 2) return ['❌ Poor', 'Large visual jumps', 'Stabilize layout elements'];
    if (actual > expected) return ['⚠️ Moderate', 'Minor layout shift', 'Reserve space for images/fonts'];
    return ['✅ Good', '', ''];
  }
  if (actual > expected * 2) return ['❌ Poor', 'Significantly slower than target', 'Optimize rendering & code split'];
  if (actual > expected) return ['⚠️ Moderate', 'Slightly above goal', 'Lazy-load non-critical resources'];
  return ['✅ Good', '', ''];
}

// ✅ Run user flow + averaged Lighthouse tests
async function runUser(user: UserInfo) {
  console.log(`\n🔹 Starting flow for ${user.email}`);

 const chrome = await launch({
    chromeFlags: [
      '--headless=new',
      '--no-sandbox',
      '--disable-gpu',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      '--disable-extensions',
      '--disable-sync',
      '--disable-animations',
    ],
  });

  const browser = await chromium.connectOverCDP(`http://localhost:${chrome.port}`);
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    await page.goto("https://ecostruxure-power-build-contractors-ppr.dev.se.app/ecorealct/projects", {
      waitUntil: "domcontentloaded",
      timeout: 120000,
    });

    console.log(`🟢 Logging in as ${user.email}`);
      await page.getByRole('textbox', { name: 'Email' }).click();
    await page.getByRole('textbox', { name: 'Email' }).fill(user.email);
    await page.getByRole('button', { name: 'Continue' }).click();
      await page.getByRole('textbox', { name: 'Password' }).click();
    await page.getByRole('textbox', { name: 'Password' }).fill(user.password);
    await page.getByRole('button', { name: 'Login' }).click();

    console.log(`🟢 Running custom flow for ${user.email}...`);

switch (user.email) {
  case 'pooja.b@xfactr.ai': {
    console.log(`🟢 Running project creation flow for ${user.email}...`);
    await page.getByRole('button', { name: 'new_project Create a project' }).click();
  await page.getByRole('button', { name: 'electricity_polarity_positive_plus Add configuration' }).first().click();
  await page.locator('app-element-tile').filter({ hasText: 'SM AirSeTV8' }).getByRole('img').click();

      console.log(`🟢 Validating Characteristics for ${user.email}...`);
  await page.getByRole('button', { name: 'Validate' }).click();

        console.log(`🟢 Adding Transaformer 1 for ${user.email}...`);

  await page.getByRole('button', { name: 'Add selection' }).first().click();
  await page.getByText('Open selection').click();
          console.log(`🟢 Adding Transaformer 2 for ${user.email}...`);
  await page.getByRole('button', { name: 'Add selection' }).nth(1).click();
  await page.getByText('Open selection').click();
          console.log(`🟢 Adding Transaformer 3 for ${user.email}... `);

  await page.getByRole('button', { name: 'Add selection' }).nth(2).click();
  await page.locator('a').filter({ hasText: 'QUOTATION' }).click();
  await page.getByRole('button', { name: 'Ok' }).click();

      console.log(`🟢 Downloading BOM for ${user.email}...`);

  const downloadPromise1 = page.waitForEvent('download');
  await page.getByRole('button', { name: '  Export BOM' }).click();
  const download12 = await downloadPromise1;
  await page.locator('a').filter({ hasText: 'DOCUMENTATION' }).click();
  await page.getByRole('button', { name: 'Skip >>' }).click();
          console.log(`🟢 Logout for ${user.email}....`);

  await page.getByRole('button', { name: 'Pooja Bhadja' }).click();
  await page.locator('#se-top-bar').getByText('Logout').click();

    console.log(`✅ Flow completed successfully for ${user.email}`);
    break;
  }

  case 'hema.ak@xfactr.ai': {
    console.log(`🟢 Creating Project for ${user.email}...`);
  const createProjectBtn = page.locator('button:has-text("Create a project")').first();
  await createProjectBtn.waitFor({ state: 'visible', timeout: 60000 });
  console.log(`🟢 "Create a project" button visible — clicking now ${user.email}...`);
  await createProjectBtn.click();

   console.log(`🟢 Selecting Characteristic for ${user.email}...`);
   await page.getByRole('button', { name: 'electricity_polarity_positive_plus Add configuration' }).first().click();
  await page.locator('app-element-tile').filter({ hasText: 'Package Offer' }).getByRole('img').click();
  await page.getByLabel('Name').selectOption('Package 1250kVA Trihal');

    console.log(`🟢 Validating Characteristic for ${user.email}...`);
  await page.getByRole('button', { name: 'Validate' }).click();
  await page.getByRole('button', { name: 'Ok' }).click();

    console.log(`🟢 Downloading BOM for ${user.email}...`);
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: '  Export BOM' }).click();
  const download = await downloadPromise;

     console.log(`🟢 Documentation Page for ${user.email}...`);
  await page.locator('a').filter({ hasText: 'DOCUMENTATION' }).click();

     console.log(`🟢 Logout for ${user.email}....`);
  await page.getByRole('button', { name: 'Hema K' }).click();
  await page.locator('#se-top-bar').getByText('Logout').click();
  console.log(`✅ Flow completed successfully for ${user.email}`);
    break;
  }

  case 'nikhil.p@xfactr.ai': {
    console.log(`🟢 Creating Project for ${user.email}...`);
 page.locator('button:has-text("Create a project")').first().click();
  // await createProjectBtn.waitFor({ state: 'visible', timeout: 60000 });
  // console.log(`🟢 "Create a project" button visible — clicking now ${user.email}...`);
  // await createProjectBtn.click();

  await page.getByRole('button', { name: 'electricity_polarity_positive_plus Add configuration' }).first().click();
  await page.locator('app-element-tile').filter({ hasText: 'Accessories' }).getByRole('img').click();

  console.log(`🟢 Selecting Characteristic for ${user.email}...`);
  await page.getByText('arrow2_down').nth(2).click();
  await page.getByRole('button', { name: 'Without' }).first().click();
  await page.getByRole('link', { name: 'Kit 3 fusibles Soléfuse 6,3A' }).click();
  await page.getByRole('link', { name: 'Kit 3 fusibles Soléfuse 16A' }).click();
  await page.getByRole('link', { name: 'Kit 3 fusibles Soléfuse 31,5A' }).click();
  await page.locator('app-electrical-characteristics').click();
  await page.getByRole('button', { name: 'Without' }).click();
  await page.getByRole('link', { name: 'Kit 3 Fusibles Fusarc 10A 24KV' }).click();
  await page.getByRole('link', { name: 'Kit 3 Fusibles Fusarc 16A 24KV' }).click();
  await page.getByRole('link', { name: 'Kit 3 Fusibles Fusarc 20A 24KV' }).click();
  await page.getByText('Set up the accessoriesAccessories notification_ok_stroke Setting ended ! RM6').click();
  await page.getByText('arrow2_down').nth(2).click();
  await page.getByLabel('Kit d\'extensibilité').selectOption('T_ACCESSORIES_FR_RM600ACC0000021_VALUE');
  await page.getByLabel('Détecteur de défauts').selectOption('T_ACCESSORIES_FR_RM600ACC0000014_VALUE');
  await page.getByRole('button', { name: 'Without' }).first().click();
  await page.getByText('Kit d\'extensibilité WithoutAvecDétecteur de défauts WithoutRelais ENSTOCoffret').click();
  await page.getByRole('button', { name: 'Without' }).first().click();
  await page.getByRole('link', { name: 'Coffret ITI-PASA 2 Voies Radio' }).click();
  await page.getByRole('link', { name: 'Coffret ITI-PASA 2 Voies LS' }).click();
  await page.getByRole('button', { name: 'Coffret ITI-PASA 2 Voies' }).click();
  await page.getByLabel('Option PPACS pout Coffret Té').selectOption('T_ACCESSORIES_FR_RM600ACC0000012_VALUE');
  await page.getByLabel('Alimentation C13,100 48Vcc').selectOption('T_ACCESSORIES_FR_RM600ACC0000042_VALUE');

  console.log(`🟢 Validating Characteristic for ${user.email}...`);
  await page.getByRole('button', { name: 'Validate' }).click();
  await page.getByRole('button', { name: 'Ok' }).click();

  console.log(`🟢 Downloading BOM for ${user.email}...`);
  const download3Promise = page.waitForEvent('download');
  await page.getByRole('button', { name: '  Export BOM' }).click();
  const download3 = await download3Promise;

  console.log(`🟢 Documentation for ${user.email}...`);
  await page.locator('a').filter({ hasText: 'DOCUMENTATION' }).click();
  
  console.log(`🟢 Logout for ${user.email}...`);
  await page.getByRole('button', { name: 'nikhil xfactr' }).click();
  await page.locator('#se-top-bar').getByText('Logout').click();  
  console.log(`✅ Flow completed successfully for ${user.email}`);
    break;
  }
  default:
    console.log('⚠️ No specific flow defined, doing default navigation.');
    await page.waitForTimeout(2000);
}

    const currentUrl = page.url();
    await page.waitForLoadState('networkidle');

   console.log(`🧪 Running Lighthouse audit for ${user.email}...`);

const result: any = await lighthouse(currentUrl, {
  port: chrome.port,
  output: 'json',
  logLevel: 'silent',
  onlyCategories: ['performance'],
  // disableDeviceEmulation: true,
  throttlingMethod: 'provided', // use actual browser network/CPU
  throttling: {
    rttMs: 40,
    throughputKbps: 10240,
    cpuSlowdownMultiplier: 1,
  },
  screenEmulation: { disabled: true },
});

const a = result.lhr.audits;
const metrics = {
  firstContentfulPaint: a['first-contentful-paint'].numericValue,
  largestContentfulPaint: a['largest-contentful-paint'].numericValue,
  speedIndex: a['speed-index'].numericValue,
  timeToInteractive: a['interactive'].numericValue,
  totalBlockingTime: a['total-blocking-time'].numericValue,
  cumulativeLayoutShift: a['cumulative-layout-shift'].numericValue,
};
 // 📄 Individual report
console.log(`\n📊 FRONTEND PERFORMANCE REPORT FOR ${user.email}...`);
console.log('='.repeat(120));
console.log(
  [
    'Metric'.padEnd(28),
    'Actual'.padEnd(14),
    'Expected'.padEnd(10),
    'Health'.padEnd(12),
    'Category'.padEnd(14),
    'Likely Cause'.padEnd(30),
    'Developer Action',
  ].join('\t')
);
console.log('-'.repeat(120));


    const category = 'Performance';
for (const [metric, actualRaw] of Object.entries(metrics)) {
  const actual = Number(actualRaw);
  const [health, cause, action] = evaluate(metric, actual);
  const expected = EXPECTED[metric as keyof typeof EXPECTED] ?? '-';
  console.log(
    `${metric.padEnd(28)}${formatMs(actual).padEnd(14)}${expected
      .toString()
      .padEnd(10)}${health.padEnd(12)}${category.padEnd(14)}${(cause || '-').padEnd(30)}${action || '-'}`
  );
}
console.log('='.repeat(120));

    await browser.close();
    await chrome.kill();
        return { user: user.email, metrics };

  } catch (err) {
    console.error(`❌ Flow failed for ${user.email}:`, err);
    await browser.close();
    await chrome.kill();
        return { user: user.email, metrics: {} };

  }
}

(async function main() {
  console.log('⚡ Starting multi-user frontend performance test... \n');
  const results: any[] = [];

  const settled = await Promise.allSettled(users.map(runUser));
  for (const r of settled) {
    if (r.status === 'fulfilled') results.push(r.value);
  }

  // Combine metrics
  const combined: Record<string, number[]> = {};
  for (const { metrics } of results) {
    for (const [k, v] of Object.entries(metrics)) {
      combined[k] = combined[k] || [];
      combined[k].push(v as number);
    }
  }

  console.log('\n📊 FRONTEND PERFORMANCE COMBINED REPORT');
  console.log('='.repeat(120));
  console.log(
    ['Metric'.padEnd(28), 'Avg'.padEnd(10), 'Min'.padEnd(10), 'Max'.padEnd(10),
     'Expected'.padEnd(10), 'Health'.padEnd(12), 'Likely Cause'.padEnd(30), 'Developer Action'].join('\t'),
  );
  console.log('-'.repeat(120));

  const summary: any[] = [];
  for (const [metric, values] of Object.entries(combined)) {
    const avg = values.reduce((a, b) => a + b, 0) / values.length;
    const min = Math.min(...values);
    const max = Math.max(...values);
    const [health, cause, action] = evaluate(metric, avg);
    const expected = EXPECTED[metric as keyof typeof EXPECTED] ?? '-';

    console.log(
      `${metric.padEnd(28)}${formatMs(avg).padEnd(10)}${formatMs(min).padEnd(10)}${formatMs(max).padEnd(10)}${expected
        .toString()
        .padEnd(10)}${health.padEnd(12)}${(cause || '-').padEnd(30)}${action || '-'}`,
    );

    summary.push({
      metric,
      avg,
      min,
      max,
      expected,
      health,
      cause,
      action,
    });
  }
  console.log('='.repeat(120));

  // ✅ Save results
  const outDir = './reports';
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir);
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const jsonPath = path.join(outDir, `performance-report-${timestamp}.json`);
  const csvPath = path.join(outDir, `performance-report-${timestamp}.csv`);

  fs.writeFileSync(jsonPath, JSON.stringify({ results, summary }, null, 2));
  fs.writeFileSync(csvPath, parse(summary));

  console.log(`\n💾 Reports saved:\n   JSON: ${jsonPath}\n   CSV:  ${csvPath}`);
  console.log('\n✅ All user flows and reports completed successfully.\n');
})();