// Run with the same Playwright setup as verify-hud.mjs against a local Vite preview.
import assert from 'node:assert/strict';
import { chromium, webkit } from 'playwright';

const safari = process.env.ENGINE === 'webkit';
const browser = safari
  ? await webkit.launch({ executablePath: process.env.WEBKIT_PATH })
  : await chromium.launch({
      executablePath: process.env.CHROMIUM_PATH,
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage']
    });
try {
  const page = await browser.newPage({
    viewport: {width: 844, height: 390}, isMobile: true, hasTouch: true, deviceScaleFactor: 1
  });
  page.setDefaultTimeout(90000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const action = id => page.locator('[data-act="' + id + '"]').tap();
  const roles = ['explorer', 'wizard', 'archer', 'sword', 'ninja', 'prince', 'king', 'brawler'];
  const portraits = new Set();
  await page.goto('http://127.0.0.1:' + (process.env.PORT || 4173) + '/?safe=1', {waitUntil:'domcontentloaded'});
  await action('start');
  await action('intro-skip');
  await page.waitForFunction(() => document.querySelectorAll('.hero-tabs img[src]').length === 2);
  for (const gender of ['male', 'female']) {
    await page.locator('[data-gender="' + gender + '"]').tap();
    await action('create-next');
    await page.waitForFunction(count => {
      const cards = [...document.querySelectorAll('.hero-options img[data-portrait]')];
      return cards.length === count && cards.every(img => img.naturalWidth === 144 && img.naturalHeight === 144);
    }, roles.length);
    const cards = await page.locator('.hero-options img').evaluateAll(images =>
      images.map(img => [img.dataset.portrait, img.src])
    );
    assert.deepEqual(cards.map(([id]) => id), roles.map(role => gender + ':' + role));
    for (const [, src] of cards) portraits.add(src);
    const selected = () => page.locator('.hero-options [aria-pressed=true]').evaluate(b => b.value);
    assert.equal(await selected(), 'hero-explorer-0');
    for (const role of roles) {
      const key = 'hero-' + role + '-0';
      await page.locator('.hero-options button[value="' + key + '"]').tap();
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      assert.equal(await selected(), key);
      assert.equal(await page.locator('#isla-render-error').count(), 0);
    }
    console.log('PASS', gender, 'Explorer and seven outfits');
    await action('create-back');
  }
  assert.equal(portraits.size, 2 * roles.length, 'each outfit needs its own rendered portrait');
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
