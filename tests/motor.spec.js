// Spelmotorn: regler enligt NES-Tetris.
const { test, expect } = require('./hjalp');

test.describe('Spelmotor', () => {
  test('en rad ger 40 poäng gånger nivå plus hårt fall', async ({ sida }) => {
    const r = await sida.evaluate(() => {
      const s = Tetris.skapa({ slump: () => 0.8 }); // första biten blir I
      s.starta(0);
      for (const x of [0, 1, 2, 7, 8, 9]) s.plan[19][x] = 'T';
      const typ = s.bit.typ;
      s.hardfall();
      const poangDirekt = s.poang;
      for (let i = 0; i < 20; i++) s.tick();
      return { typ, poangDirekt, rader: s.rader, botten: s.plan[19].filter(Boolean).length };
    });
    expect(r.typ).toBe('I');
    expect(r.poangDirekt).toBe(40 + 19 * 2);
    expect(r.rader).toBe(1);
    expect(r.botten).toBe(0);
  });

  test('fyra rader (tetris) ger 1200 poäng', async ({ sida }) => {
    const r = await sida.evaluate(() => {
      const s = Tetris.skapa({ slump: () => 0.8 });
      s.starta(0);
      for (let y = 16; y < 20; y++) for (let x = 0; x < 10; x++) if (x !== 5) s.plan[y][x] = 'J';
      s.rotera(1);
      s.hardfall();
      for (let i = 0; i < 20; i++) s.tick();
      return { poang: s.poang, rader: s.rader };
    });
    expect(r.poang).toBe(1200 + 17 * 2);
    expect(r.rader).toBe(4);
  });

  test('poängen multipliceras med nivån', async ({ sida }) => {
    const poang = await sida.evaluate(() => {
      const s = Tetris.skapa({ slump: () => 0.8 });
      s.starta(5);
      for (const x of [0, 1, 2, 7, 8, 9]) s.plan[19][x] = 'T';
      s.hardfall();
      return s.poang;
    });
    expect(poang).toBe(40 * 6 + 19 * 2);
  });

  test('spelet tar slut när en ny bit inte får plats', async ({ sida }) => {
    const slut = await sida.evaluate(() => {
      const s = Tetris.skapa({ slump: () => 0.8 });
      s.starta(0);
      for (let y = 1; y < 20; y++) for (let x = 1; x < 10; x++) s.plan[y][x] = 'Z';
      s.hardfall();
      return { slut: s.slut, handelser: s.tomHandelser() };
    });
    expect(slut.slut).toBe(true);
    expect(slut.handelser).toContain('slut');
  });

  test('rotation blockeras utan väggspark och O roterar inte', async ({ sida }) => {
    const r = await sida.evaluate(() => {
      const s = Tetris.skapa({ slump: () => 0 }); // första biten blir T
      s.starta(0);
      s.bit.y = 5;
      s.plan[5][5] = 'O';
      const tRoterar = s.rotera(1);
      const o = Tetris.skapa({ slump: () => 3 / 8 + 0.01 });
      o.starta(0);
      return { typ: s.bit.typ, tRoterar, lage: s.bit.lage, oTyp: o.bit.typ, oRoterar: o.rotera(1) };
    });
    expect(r.typ).toBe('T');
    expect(r.tRoterar).toBe(false);
    expect(r.lage).toBe(0);
    expect(r.oTyp).toBe('O');
    expect(r.oRoterar).toBe(false);
  });

  test('väggen stoppar sidledsflytt', async ({ sida }) => {
    const x = await sida.evaluate(() => {
      const s = Tetris.skapa({ slump: () => 0.8 });
      s.starta(0);
      for (let i = 0; i < 10; i++) s.flytta(-1);
      return s.bit.x;
    });
    expect(x).toBe(0);
  });

  test('gravitation på nivå 0 är 48 tick per rad', async ({ sida }) => {
    const r = await sida.evaluate(() => {
      const s = Tetris.skapa({ slump: () => 0.8 });
      s.starta(0);
      const start = s.bit.y;
      for (let i = 0; i < 47; i++) s.tick();
      const fore = s.bit.y;
      s.tick();
      return { start, fore, efter: s.bit.y };
    });
    expect(r.fore).toBe(r.start);
    expect(r.efter).toBe(r.start + 1);
  });

  test('hastighetstabell och nivåhöjning följer NES', async ({ sida }) => {
    const r = await sida.evaluate(() => ({
      fart: [0, 9, 10, 13, 16, 19, 29].map(Tetris.tickPerSteg),
      niva: [[0, 9], [0, 10], [0, 25], [5, 59], [5, 60], [9, 99], [9, 100], [9, 110]].map(([s, l]) => Tetris.nivaFor(s, l))
    }));
    expect(r.fart).toEqual([48, 6, 5, 4, 3, 2, 1]);
    expect(r.niva).toEqual([0, 1, 2, 5, 6, 9, 10, 11]);
  });
});
