// Stjärnjakt-kassetten: start, skjuta, bomb och touch.
const { test, expect, tryck, kassett, bild } = require('./hjalp');

const t = (page, fn) => page.evaluate(fn);

test.describe('Stjärnjakt', () => {
  test.beforeEach(async ({ sida }) => {
    await kassett(sida, 'stjarnjakt');
  });

  test('START startar och första vågen kommer', async ({ sida }, info) => {
    await bild(sida, info, 'stjärnjakt titel');
    await tryck(sida, 'start');
    expect(await t(sida, () => Pixelboy.test.aktiv().lage())).toBe('spel');
    await expect.poll(() => t(sida, () => Pixelboy.test.aktiv().spel.vag)).toBe(1);
    await bild(sida, info, 'stjärnjakt våg 1');
  });

  test('hålla A skjuter flera skott', async ({ sida }) => {
    await tryck(sida, 'start');
    await expect.poll(() => t(sida, () => Pixelboy.test.aktiv().spel.vag)).toBe(1);
    const a = sida.locator('[data-tangent="a"]');
    await a.dispatchEvent('pointerdown');
    await sida.waitForTimeout(400);
    const skott = await t(sida, () => Pixelboy.test.aktiv().spel.skott.length);
    await a.dispatchEvent('pointerup');
    expect(skott).toBeGreaterThan(1);
  });

  test('B fäller en bomb', async ({ sida }) => {
    await tryck(sida, 'start');
    await expect.poll(() => t(sida, () => Pixelboy.test.aktiv().spel.vag)).toBe(1);
    await tryck(sida, 'b');
    expect(await t(sida, () => Pixelboy.test.aktiv().spel.bomber)).toBe(1);
  });

  test('dra med fingret styr skeppet och skjuter', async ({ sida }) => {
    await tryck(sida, 'start');
    await expect.poll(() => t(sida, () => Pixelboy.test.aktiv().spel.vag)).toBe(1);
    const lcd = sida.locator('#lcd');
    const box = await lcd.boundingBox();
    await lcd.dispatchEvent('pointerdown', { clientX: box.x + 30, clientY: box.y + box.height - 10, pointerId: 1 });
    await sida.waitForTimeout(500);
    const r = await t(sida, () => { const s = Pixelboy.test.aktiv().spel; return { x: s.spelare.x, skott: s.skott.length }; });
    await lcd.dispatchEvent('pointerup', { clientX: box.x + 30, clientY: box.y + box.height - 10, pointerId: 1 });
    expect(r.x).toBeLessThan(40);
    expect(r.skott).toBeGreaterThan(0);
  });

  test('game over med rekord ger namninmatning', async ({ sida }) => {
    await tryck(sida, 'start');
    await t(sida, () => {
      const s = Pixelboy.test.aktiv().spel;
      s.poang = 1500; s.liv = 1; s.oskadlig = 0; s.vagTid = 0;
      s.fskott.push({ x: s.spelare.x, y: s.spelare.y, vx: 0, vy: 0 });
    });
    await expect.poll(() => t(sida, () => Pixelboy.test.aktiv().lage())).toBe('slut');
    await tryck(sida, 'start');
    const lista = await t(sida, () => JSON.parse(localStorage.getItem('pixelboy.stjarnjakt.topp')));
    expect(lista[0].poang).toBe(1500);
  });
});
