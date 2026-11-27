const { test: bas, expect } = require('@playwright/test');

// Gemensam fixtur: tom localStorage och sidan laddad.
const test = bas.extend({
  sida: async ({ page }, anvand) => {
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await expect(page.locator('#skikt-start')).toBeVisible();
    await anvand(page);
  }
});

async function tryck(page, tangent) {
  const k = page.locator(`[data-tangent="${tangent}"]`);
  await k.dispatchEvent('pointerdown');
  await k.dispatchEvent('pointerup');
}

async function bild(page, testInfo, namn) {
  await testInfo.attach(namn, { body: await page.screenshot(), contentType: 'image/png' });
}

module.exports = { test, expect, tryck, bild };
