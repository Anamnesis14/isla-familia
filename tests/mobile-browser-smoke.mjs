import { chromium, devices } from 'playwright';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
mkdirSync('artifacts', { recursive: true });

const browser = await chromium.launch({ headless: true, args: ['--enable-webgl', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [];
try {
  for (const [label, device] of [['Android landscape', devices['Pixel 7']], ['iPhone landscape', devices['iPhone 13']]]) {
    const context = await browser.newContext({ ...device, viewport: { width: 844, height: 390 }, screen: { width: 844, height: 390 } });
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(label + ': ' + error.message));
    await page.goto('http://127.0.0.1:4173/?islaDiagnostics=1', { waitUntil: 'domcontentloaded' });
    await page.locator('.stick-base').waitFor({ timeout: 30000 });
    // Ensure Babylon actually parsed all the vendored GLBs and built their meshes.
    // Static file existence alone does not prove the world displays the models.
    await page.waitForFunction(() => window.__islaScene?.metadata?.cc0NatureModelsLoaded !== undefined, null, { timeout: 60000 });
    const assets = await page.evaluate(() => ({
      natureModels: window.__islaScene.metadata.cc0NatureModelsLoaded,
      natureInstances: window.__islaScene.metadata.cc0NatureInstances,
      houseRoots: window.__islaScene.meshes.filter(m => m.name.startsWith('sourced family home')).length,
      plazaPatches: window.__islaScene.metadata.cozyBloomPatches,
      spawn: (() => {const p = window.__islaScene.getMeshByName('player collider'); return { x:p.position.x,z:p.position.z };})(),
      gardenHudHidden: document.querySelector('.garden-hud')?.hidden,
      rearVillageSign: Boolean(window.__islaScene.getMeshByName('BARANGAY BAYANIHAN rear text')),
      rearJeepneySign: window.__islaScene.meshes.some(m => m.name.startsWith('Station board ') && m.name.endsWith(' back'))
    }));
    assert.equal(assets.natureModels, 9, 'The nine curated nature GLBs should load');
    assert.ok(assets.natureInstances >= 100, 'The source environment should be populated');
    assert.equal(assets.houseRoots, 6, 'All six different house GLBs should load');
    assert.equal(assets.plazaPatches, 12, 'Approach beds and all four raised planters should bloom');
    assert.deepEqual(assets.spawn, {x:-7,z:15}, 'Village-first camera and spawn should match');
    assert.equal(assets.gardenHudHidden, true, 'Distant garden inventory must stay hidden');
    assert.equal(assets.rearVillageSign, true, 'Village sign needs a readable rear face');
    assert.equal(assets.rearJeepneySign, true, 'Jeepney boards need readable rear faces');
    await page.locator('.camera-recenter').waitFor({ timeout: 30000 });
    await page.locator('.camera-recenter').click();
    await page.locator('.jeepney-mini').waitFor({ timeout: 30000 });
    await page.locator('.jeepney-mini').click();
    await page.locator('.jeepney-card').waitFor({ state: 'visible' });
    assert.equal(await page.locator('.jeepney-mini').getAttribute('aria-expanded'), 'true');
    await page.locator('.jeepney-close').click();
    await page.locator('.jeepney-card').waitFor({ state: 'hidden' });
    assert.equal(await page.locator('.stick-base').isVisible(), true);
    await page.waitForTimeout(750); // Let the GPU draw a complete modeled frame.
    const shot = label.startsWith('Android') ? 'android-landscape' : 'iphone-landscape';
    await page.screenshot({ path: 'artifacts/isla-'+shot+'.png', fullPage: true });
    await context.close();
    console.log(label + ': game initialized; joystick and map work');
  }
  assert.deepEqual(errors, [], 'Unexpected JavaScript runtime errors');
} finally {
  await browser.close();
}
