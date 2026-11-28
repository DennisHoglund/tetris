const { test: bas, expect } = require('@playwright/test');

// Gemensam fixtur: tom localStorage och konsolen laddad, uppstarten överhoppad.
const test = bas.extend({
  sida: async ({ page }, anvand) => {
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.waitForFunction(() => window.Pixelboy && Pixelboy.test.lage() === 'uppstart');
    await anvand(page);
  }
});

async function tryck(page, tangent) {
  const k = page.locator(`[data-tangent="${tangent}"]`);
  await k.dispatchEvent('pointerdown');
  await k.dispatchEvent('pointerup');
}

async function hall(page, tangent, ms) {
  const k = page.locator(`[data-tangent="${tangent}"]`);
  await k.dispatchEvent('pointerdown');
  await page.waitForTimeout(ms);
  await k.dispatchEvent('pointerup');
}

async function kassett(page, id) {
  await page.evaluate((i) => Pixelboy.test.startaKassett(i), id);
}

const lage = (page) => page.evaluate(() => Pixelboy.test.lage());
const aktiv = (page, fn) => page.evaluate(fn);

async function bild(page, testInfo, namn) {
  await page.waitForTimeout(100);
  await testInfo.attach(namn, { body: await page.screenshot(), contentType: 'image/png' });
}

module.exports = { test, expect, tryck, hall, kassett, lage, aktiv, bild };
