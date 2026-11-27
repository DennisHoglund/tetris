// Gränssnittet: skärmar, kontroller och sparad data.
const { test, expect, tryck, bild } = require('./hjalp');

test.describe('Startskärm', () => {
  test('visar nivåval och tom topplista', async ({ sida }, info) => {
    await expect(sida.locator('.niva')).toHaveCount(10);
    await expect(sida.locator('.niva[aria-pressed="true"]')).toHaveText('0');
    await expect(sida.locator('#topplista li')).toHaveCount(3);
    await expect(sida.locator('#topplista li').first()).toContainText('1 ---');
    await bild(sida, info, 'startskärm');
  });

  test('vald nivå sparas och används när spelet startar', async ({ sida }, info) => {
    await sida.getByRole('button', { name: 'Nivå 5' }).click();
    await tryck(sida, 'start');
    await expect(sida.locator('#skikt-start')).toBeHidden();
    await expect(sida.locator('#v-niva')).toHaveText('05');
    await bild(sida, info, 'spel på nivå 5');
    await sida.reload();
    await expect(sida.locator('.niva[aria-pressed="true"]')).toHaveText('5');
  });

  test('pilar byter nivå på startskärmen', async ({ sida }) => {
    await tryck(sida, 'hoger');
    await tryck(sida, 'hoger');
    await expect(sida.locator('.niva[aria-pressed="true"]')).toHaveText('2');
    await tryck(sida, 'vanster');
    await tryck(sida, 'vanster');
    await tryck(sida, 'vanster');
    await expect(sida.locator('.niva[aria-pressed="true"]')).toHaveText('9');
  });
});

test.describe('Spel', () => {
  test('START pausar och fortsätter', async ({ sida }, info) => {
    await tryck(sida, 'a');
    await expect(sida.locator('#skikt-start')).toBeHidden();
    await tryck(sida, 'start');
    await expect(sida.locator('#skikt-paus')).toBeVisible();
    await bild(sida, info, 'paus');
    await tryck(sida, 'start');
    await expect(sida.locator('#skikt-paus')).toBeHidden();
  });

  test('paus-knappen uppe till höger pausar', async ({ sida }) => {
    await tryck(sida, 'start');
    await sida.getByRole('button', { name: 'Paus' }).click();
    await expect(sida.locator('#skikt-paus')).toBeVisible();
  });

  test('hålla in vänster flyttar biten hela vägen till väggen', async ({ sida }) => {
    await tryck(sida, 'start');
    const pil = sida.locator('[data-tangent="vanster"]');
    await pil.dispatchEvent('pointerdown');
    await sida.waitForTimeout(900);
    await pil.dispatchEvent('pointerup');
    const x = await sida.evaluate(() => TetrisApp.spel().bit.x);
    expect(x).toBe(0);
  });

  test('A och B roterar biten', async ({ sida }) => {
    await tryck(sida, 'start');
    await sida.evaluate(() => { const s = TetrisApp.spel(); s.bit.typ = 'T'; s.bit.lage = 0; s.bit.y = 4; });
    await tryck(sida, 'a');
    expect(await sida.evaluate(() => TetrisApp.spel().bit.lage)).toBe(1);
    await tryck(sida, 'b');
    await tryck(sida, 'b');
    expect(await sida.evaluate(() => TetrisApp.spel().bit.lage)).toBe(3);
  });

  test('tangentbord fungerar på datorn', async ({ sida }) => {
    await sida.keyboard.press('Enter');
    const fore = await sida.evaluate(() => TetrisApp.spel().bit.x);
    await sida.keyboard.press('ArrowRight');
    expect(await sida.evaluate(() => TetrisApp.spel().bit.x)).toBe(fore + 1);
  });

  test('upp-pilen släpper biten direkt', async ({ sida }) => {
    await tryck(sida, 'start');
    await tryck(sida, 'upp');
    const poang = await sida.evaluate(() => TetrisApp.spel().poang);
    expect(poang).toBeGreaterThan(30);
  });
});

test.describe('Game over och topplista', () => {
  test('rekord sparas med namn och syns efter omladdning', async ({ sida }, info) => {
    await tryck(sida, 'start');
    await sida.evaluate(() => {
      const s = TetrisApp.spel();
      s.poang = 4820;
      for (let y = 1; y < 20; y++) for (let x = 1; x < 10; x++) s.plan[y][x] = 'Z';
      s.bit.y = -1;
    });
    await tryck(sida, 'upp');
    await expect(sida.locator('#skikt-slut')).toBeVisible();
    await expect(sida.locator('#namn-form')).toBeVisible();
    await bild(sida, info, 'game over');
    await sida.locator('#namn').fill('den');
    await sida.getByRole('button', { name: 'OK' }).click();
    await expect(sida.locator('#skikt-start')).toBeVisible();
    await expect(sida.locator('#topplista li').first()).toContainText('DEN');
    await sida.reload();
    await expect(sida.locator('#topplista li').first()).toContainText('DEN');
    await expect(sida.locator('#v-top')).toHaveText(/^0048\d\d$/);
  });
});

test.describe('Utseende', () => {
  test('SELECT byter till NES-färger och det sparas', async ({ sida }, info) => {
    await tryck(sida, 'select');
    await expect(sida.locator('body')).toHaveAttribute('data-palett', 'nes');
    await tryck(sida, 'start');
    await bild(sida, info, 'NES-färger');
    await sida.reload();
    await expect(sida.locator('body')).toHaveAttribute('data-palett', 'nes');
  });

  test('allt får plats på skärmen utan att scrolla', async ({ sida }) => {
    const r = await sida.evaluate(() => ({
      hojd: document.querySelector('.konsol').getBoundingClientRect().bottom,
      fonster: window.innerHeight
    }));
    expect(r.hojd).toBeLessThanOrEqual(r.fonster + 1);
  });
});
