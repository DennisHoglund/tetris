// Tegelkross-kassetten: start, skjuta och touch.
const { test, expect, tryck, kassett, bild } = require('./hjalp');

const t = (page, fn) => page.evaluate(fn);

test.describe('Tegelkross', () => {
  test.beforeEach(async ({ sida }) => {
    await kassett(sida, 'tegelkross');
  });

  test('START startar och A skjuter iväg bollen', async ({ sida }, info) => {
    await bild(sida, info, 'tegelkross titel');
    await tryck(sida, 'start');
    expect(await t(sida, () => Pixelboy.test.aktiv().lage())).toBe('spel');
    expect(await t(sida, () => Pixelboy.test.aktiv().spel.boll.fast)).toBe(true);
    await tryck(sida, 'a');
    expect(await t(sida, () => Pixelboy.test.aktiv().spel.boll.fast)).toBe(false);
    await sida.waitForTimeout(600);
    await bild(sida, info, 'tegelkross spel');
  });

  test('dra med fingret flyttar paddeln', async ({ sida }) => {
    await tryck(sida, 'start');
    const lcd = sida.locator('#lcd');
    const box = await lcd.boundingBox();
    const y = box.y + box.height - 20;
    await lcd.dispatchEvent('pointerdown', { clientX: box.x + 30, clientY: y, pointerId: 1 });
    await sida.waitForTimeout(400);
    const x = await t(sida, () => Pixelboy.test.aktiv().spel.paddel.x);
    expect(x).toBeLessThan(40);
    expect(await t(sida, () => Pixelboy.test.aktiv().spel.boll.fast)).toBe(false);
  });

  test('pilarna flyttar paddeln', async ({ sida }) => {
    await tryck(sida, 'start');
    const fore = await t(sida, () => Pixelboy.test.aktiv().spel.paddel.x);
    const k = sida.locator('[data-tangent="hoger"]');
    await k.dispatchEvent('pointerdown');
    await sida.waitForTimeout(300);
    await k.dispatchEvent('pointerup');
    expect(await t(sida, () => Pixelboy.test.aktiv().spel.paddel.x)).toBeGreaterThan(fore + 20);
  });

  test('game over med rekord ger namninmatning', async ({ sida }) => {
    await tryck(sida, 'start');
    await t(sida, () => { const s = Pixelboy.test.aktiv().spel; s.poang = 900; s.liv = 1; Object.assign(s.boll, { x: 10, y: 255, vx: 0, vy: 3, fast: false }); s.paddel.x = 160; });
    await expect.poll(() => t(sida, () => Pixelboy.test.aktiv().lage())).toBe('slut');
    expect(await t(sida, () => !!Pixelboy.test.aktiv().namnruta())).toBe(true);
    await tryck(sida, 'start');
    const lista = await t(sida, () => JSON.parse(localStorage.getItem('pixelboy.tegelkross.topp')));
    expect(lista[0].poang).toBe(900);
  });
});
