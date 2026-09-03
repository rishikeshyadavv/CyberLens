import { chromium } from '@playwright/test';

async function measureLoads() {
  console.log('======================================================');
  console.log('  EXECUTIVE DASHBOARD CONSECUTIVE LOAD TIME BENCHMARK ');
  console.log('======================================================\n');

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  const timings = [];

  for (let i = 1; i <= 4; i++) {
    const t0 = performance.now();
    await page.goto('http://localhost:3000/', { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid="widget-financial-exposure"]');
    const elapsed = Math.round(performance.now() - t0);
    timings.push(elapsed);
    console.log(`  • Run ${i} (Page Load & Render): ${elapsed} ms`);
    await page.waitForTimeout(500);
  }

  await browser.close();

  const coldTime = timings[0];
  const warmTimes = timings.slice(1);
  const avgWarmTime = Math.round(warmTimes.reduce((a, b) => a + b, 0) / warmTimes.length);

  console.log('\n------------------------------------------------------');
  console.log(`  Initial / Cold Load:   ${coldTime} ms`);
  console.log(`  Warm Consecutive Avg:  ${avgWarmTime} ms (${warmTimes.join(' ms, ')} ms)`);
  console.log('------------------------------------------------------\n');
}

measureLoads();
