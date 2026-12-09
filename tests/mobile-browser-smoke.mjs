import { chromium, devices } from 'playwright';
import assert from 'node:assert/strict';

const browser = await chromium.launch({ headless: true, args: ['--enable-webgl', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [];
try {
  for (const [label, device] of [['Android landscape', devices['Pixel 7']], ['iPhone landscape', devices['iPhone 13']]]) {
    const context = await browser.newContext({ ...device, viewport: { width: 844, height: 390 }, screen: { width: 844, height: 390 } });
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(label + ': ' + error.message));
    await page.goto('http://127.0.0.1:4173/', { waitUntil: 'domcontentloaded' });
    await page.locator('.stick-base').waitFor({ timeout: 30000 });
    await page.locator('.jeepney-mini').waitFor({ timeout: 30000 });
    await page.locator('.jeepney-mini').click();
    await page.locator('.jeepney-card').waitFor({ state: 'visible' });
    assert.equal(await page.locator('.jeepney-mini').getAttribute('aria-expanded'), 'true');
    await page.locator('.jeepney-close').click();
    await page.locator('.jeepney-card').waitFor({ state: 'hidden' });
    assert.equal(await page.locator('.stick-base').isVisible(), true);
    await context.close();
    console.log(label + ': game initialized; joystick and map work');
  }
  assert.deepEqual(errors, [], 'Unexpected JavaScript runtime errors');
} finally {
  await browser.close();
}
