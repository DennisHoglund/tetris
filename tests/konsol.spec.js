// Konsolskalet: uppstart, kassettmeny, paus, färger och ljud.
const { test, expect, tryck, kassett, lage, bild } = require('./hjalp');

test.describe('Konsol', () => {
  test('uppstart leder till kassettmenyn', async ({ sida }, info) => {
    await sida.waitForTimeout(1700);
    await bild(sida, info, 'uppstart');
    await tryck(sida, 'a');
    await expect.poll(() => lage(sida)).toBe('meny');
    await bild(sida, info, 'kassettmeny');
  });

  test('ett tryck under animationen hoppar fram, nästa startar', async ({ sida }) => {
    await tryck(sida, 'a');
    expect(await lage(sida)).toBe('uppstart');
    await tryck(sida, 'a');
    await expect.poll(() => lage(sida)).toBe('meny');
  });

  test('menyn listar kassetterna och pilarna väljer', async ({ sida }) => {
    await sida.evaluate(() => Pixelboy.test.hoppaUppstart());
    expect(await sida.evaluate(() => Pixelboy.test.kassetter())).toEqual(['tetris', 'tegelkross', 'stjarnjakt']);
    await tryck(sida, 'ner');
    expect(await sida.evaluate(() => Pixelboy.test.vald())).toBe(1);
    await tryck(sida, 'a');
    expect(await sida.evaluate(() => Pixelboy.test.aktivId())).toBe('tegelkross');
    await expect(sida.locator('#titel')).toHaveText('TEGELKROSS');
  });

  test('vald kassett sparas till nästa gång', async ({ sida }) => {
    await sida.evaluate(() => Pixelboy.test.hoppaUppstart());
    await tryck(sida, 'ner');
    await sida.reload();
    await sida.waitForFunction(() => window.Pixelboy && Pixelboy.test.lage() === 'uppstart');
    expect(await sida.evaluate(() => Pixelboy.test.vald())).toBe(1);
  });

  test('tryck på kassetten i LCD:n väljer och startar', async ({ sida }) => {
    await sida.evaluate(() => Pixelboy.test.hoppaUppstart());
    const lcd = sida.locator('#lcd');
    const box = await lcd.boundingBox();
    await lcd.dispatchEvent('pointerdown', { clientX: box.x + box.width / 2, clientY: box.y + 50 + 64 + 12 + 30, pointerId: 1 });
    expect(await sida.evaluate(() => Pixelboy.test.vald())).toBe(1);
    await lcd.dispatchEvent('pointerdown', { clientX: box.x + box.width / 2, clientY: box.y + 50 + 64 + 12 + 30, pointerId: 1 });
    expect(await sida.evaluate(() => Pixelboy.test.aktivId())).toBe('tegelkross');
  });

  test('paus med START, MENY tar tillbaka till menyn', async ({ sida }, info) => {
    await kassett(sida, 'tetris');
    await tryck(sida, 'start');
    expect(await sida.evaluate(() => Pixelboy.test.aktiv().lage())).toBe('spel');
    await tryck(sida, 'start');
    expect(await lage(sida)).toBe('paus');
    await bild(sida, info, 'paus');
    await tryck(sida, 'a');
    expect(await lage(sida)).toBe('spel');
    await tryck(sida, 'start');
    await tryck(sida, 'ner');
    await tryck(sida, 'a');
    expect(await lage(sida)).toBe('meny');
  });

  test('paus-knappen uppe till höger pausar och fortsätter', async ({ sida }) => {
    await kassett(sida, 'tetris');
    await tryck(sida, 'start');
    await sida.getByRole('button', { name: 'Paus' }).click();
    expect(await lage(sida)).toBe('paus');
    await sida.getByRole('button', { name: 'Paus' }).click();
    expect(await lage(sida)).toBe('spel');
  });

  test('B på titelskärmen går tillbaka till menyn', async ({ sida }) => {
    await kassett(sida, 'tegelkross');
    await tryck(sida, 'b');
    expect(await lage(sida)).toBe('meny');
  });

  test('SELECT byter palett och det sparas', async ({ sida }, info) => {
    await sida.evaluate(() => Pixelboy.test.hoppaUppstart());
    await tryck(sida, 'select');
    expect(await sida.evaluate(() => Pixelboy.test.palett())).toBe(1);
    await tryck(sida, 'select');
    expect(await sida.evaluate(() => Pixelboy.test.palett())).toBe(2);
    await bild(sida, info, 'nattpalett');
    await sida.reload();
    await sida.waitForFunction(() => window.Pixelboy && Pixelboy.test.lage() === 'uppstart');
    expect(await sida.evaluate(() => Pixelboy.test.palett())).toBe(2);
  });

  test('ljudknappen stänger av och sparas', async ({ sida }) => {
    const knapp = sida.locator('#ljud-knapp');
    await expect(knapp).toHaveAttribute('aria-pressed', 'true');
    await knapp.click();
    await expect(knapp).toHaveAttribute('aria-pressed', 'false');
    await expect(knapp).toHaveAttribute('aria-label', 'Ljud av');
    await sida.reload();
    await expect(sida.locator('#ljud-knapp')).toHaveAttribute('aria-pressed', 'false');
  });

  test('gammal Tetris-topplista flyttas med', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.clear();
      localStorage.setItem('tetris.topp', JSON.stringify([{ namn: 'DEN', poang: 4820, niva: 3 }]));
    });
    await page.reload();
    await page.waitForFunction(() => window.Pixelboy);
    const r = await page.evaluate(() => ({ ny: localStorage.getItem('pixelboy.tetris.topp'), gammal: localStorage.getItem('tetris.topp') }));
    expect(JSON.parse(r.ny)[0].namn).toBe('DEN');
    expect(r.gammal).toBeNull();
  });

  test('musikens låtar har lika långa kanaler', async ({ sida }) => {
    const langder = await sida.evaluate(() => Object.entries(Musik).map(([namn, l]) => ({
      namn,
      kanaler: l.kanaler.map((k) => k.noter.trim().split(/\s+/).reduce((s, t) => s + parseInt(t.split(':')[1], 10), 0))
    })));
    for (const l of langder) expect(new Set(l.kanaler).size, l.namn).toBe(1);
  });

  test('allt får plats på skärmen utan att scrolla', async ({ sida }) => {
    const r = await sida.evaluate(() => ({
      botten: document.querySelector('.meny').getBoundingClientRect().bottom,
      fonster: window.innerHeight,
      lcd: document.querySelector('#lcd').getBoundingClientRect().height
    }));
    expect(r.botten).toBeLessThanOrEqual(r.fonster + 1);
    expect(r.lcd).toBeGreaterThan(250);
  });

  test('inga fel i konsolen', async ({ page }) => {
    const fel = [];
    page.on('pageerror', (e) => fel.push(e.message));
    await page.goto('/');
    await page.waitForFunction(() => window.Pixelboy);
    await page.evaluate(() => Pixelboy.test.startaKassett('tetris'));
    await page.keyboard.press('Enter');
    await page.waitForTimeout(300);
    await page.evaluate(() => Pixelboy.test.startaKassett('tegelkross'));
    await page.keyboard.press('Enter');
    await page.keyboard.press('KeyX');
    await page.waitForTimeout(300);
    expect(fel).toEqual([]);
  });
});
