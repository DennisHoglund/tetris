// Tetris-kassetten: titelskärm, kontroller och topplista.
const { test, expect, tryck, hall, kassett, bild } = require('./hjalp');

const t = (page, fn) => page.evaluate(fn);

test.describe('Tetris', () => {
  test.beforeEach(async ({ sida }) => {
    await kassett(sida, 'tetris');
  });

  test('pilar väljer nivå och den sparas', async ({ sida }, info) => {
    await tryck(sida, 'hoger');
    await tryck(sida, 'hoger');
    await tryck(sida, 'ner');
    expect(await t(sida, () => Pixelboy.test.aktiv().niva())).toBe(7);
    await bild(sida, info, 'tetris titel');
    await tryck(sida, 'a');
    expect(await t(sida, () => Pixelboy.test.aktiv().spel.niva)).toBe(7);
    expect(await t(sida, () => localStorage.getItem('pixelboy.tetris.niva'))).toBe('7');
  });

  test('hålla in vänster flyttar biten till väggen', async ({ sida }) => {
    await tryck(sida, 'start');
    await hall(sida, 'vanster', 900);
    expect(await t(sida, () => Pixelboy.test.aktiv().spel.bit.x)).toBe(0);
  });

  test('A och B roterar', async ({ sida }) => {
    await tryck(sida, 'start');
    await t(sida, () => { const s = Pixelboy.test.aktiv().spel; s.bit.typ = 'T'; s.bit.lage = 0; s.bit.y = 4; });
    await tryck(sida, 'a');
    expect(await t(sida, () => Pixelboy.test.aktiv().spel.bit.lage)).toBe(1);
    await tryck(sida, 'b');
    await tryck(sida, 'b');
    expect(await t(sida, () => Pixelboy.test.aktiv().spel.bit.lage)).toBe(3);
  });

  test('upp släpper biten direkt', async ({ sida }, info) => {
    await tryck(sida, 'start');
    await tryck(sida, 'upp');
    expect(await t(sida, () => Pixelboy.test.aktiv().spel.poang)).toBeGreaterThan(30);
    await bild(sida, info, 'tetris spel');
  });

  test('tangentbordet fungerar', async ({ sida }) => {
    await sida.keyboard.press('Enter');
    const fore = await t(sida, () => Pixelboy.test.aktiv().spel.bit.x);
    await sida.keyboard.press('ArrowRight');
    expect(await t(sida, () => Pixelboy.test.aktiv().spel.bit.x)).toBe(fore + 1);
  });

  test('rekord sparas med namn som matas in med pilarna', async ({ sida }, info) => {
    await tryck(sida, 'start');
    await t(sida, () => {
      const s = Pixelboy.test.aktiv().spel;
      s.poang = 4820;
      for (let y = 1; y < 20; y++) for (let x = 1; x < 10; x++) s.plan[y][x] = 'Z';
      s.bit.y = -1;
    });
    await tryck(sida, 'upp');
    await expect.poll(() => t(sida, () => Pixelboy.test.aktiv().lage())).toBe('slut');
    expect(await t(sida, () => !!Pixelboy.test.aktiv().namnruta())).toBe(true);
    // AAA → DEN: D (upp ×3), E (upp ×4), N (upp ×13)
    for (let i = 0; i < 3; i++) await tryck(sida, 'upp');
    await tryck(sida, 'a');
    for (let i = 0; i < 4; i++) await tryck(sida, 'upp');
    await tryck(sida, 'a');
    for (let i = 0; i < 13; i++) await tryck(sida, 'upp');
    await bild(sida, info, 'namninmatning');
    await tryck(sida, 'a');
    expect(await t(sida, () => Pixelboy.test.aktiv().lage())).toBe('titel');
    const lista = await t(sida, () => JSON.parse(localStorage.getItem('pixelboy.tetris.topp')));
    expect(lista[0]).toMatchObject({ namn: 'DEN', poang: 4820 });
  });

  test('B under namninmatning backar en bokstav', async ({ sida }) => {
    await tryck(sida, 'start');
    await t(sida, () => {
      const s = Pixelboy.test.aktiv().spel;
      s.poang = 100;
      for (let y = 1; y < 20; y++) for (let x = 1; x < 10; x++) s.plan[y][x] = 'Z';
      s.bit.y = -1;
    });
    await tryck(sida, 'upp');
    await expect.poll(() => t(sida, () => Pixelboy.test.aktiv().lage())).toBe('slut');
    await tryck(sida, 'a');
    expect(await t(sida, () => Pixelboy.test.aktiv().namnruta().pos)).toBe(1);
    await tryck(sida, 'b');
    expect(await t(sida, () => Pixelboy.test.aktiv().namnruta().pos)).toBe(0);
  });
});
