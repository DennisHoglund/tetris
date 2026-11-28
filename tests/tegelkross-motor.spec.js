// Tegelkross-motorn: studsar, stenar, liv, banor och bonusar.
const { test, expect } = require('./hjalp');

test.describe('Tegelkross-motor', () => {
  test('bollen sitter på paddeln tills den skjuts iväg', async ({ sida }) => {
    const r = await sida.evaluate(() => {
      const s = Tegelkross.skapa({ slump: () => 0.5 });
      s.starta();
      s.tick({ riktning: 1 });
      const fast = { ...s.boll, px: s.paddel.x };
      s.skjut();
      s.tick({});
      return { fast, efter: { ...s.boll } };
    });
    expect(r.fast.fast).toBe(true);
    expect(r.fast.x).toBe(r.fast.px);
    expect(r.efter.fast).toBe(false);
    expect(r.efter.vy).toBeLessThan(0);
  });

  test('en vit sten försvinner och ger 10 poäng', async ({ sida }) => {
    const r = await sida.evaluate(() => {
      const s = Tegelkross.skapa({ slump: () => 0.5 });
      s.starta();
      s.tegel = [{ x: 80, y: 100, w: 20, h: 7, typ: 'v', liv: 1 }, { x: 0, y: 0, w: 5, h: 5, typ: 'v', liv: 1 }];
      Object.assign(s.boll, { x: 90, y: 120, vx: 0, vy: -2, fast: false });
      for (let i = 0; i < 20; i++) s.tick({});
      return { antal: s.tegel.length, poang: s.poang, vy: s.boll.vy, h: s.tomHandelser() };
    });
    expect(r.antal).toBe(1);
    expect(r.poang).toBe(10);
    expect(r.vy).toBeGreaterThan(0);
    expect(r.h).toContain('tegel');
  });

  test('hård sten tål två träffar, stål går inte sönder', async ({ sida }) => {
    const r = await sida.evaluate(() => {
      const s = Tegelkross.skapa({ slump: () => 0.5 });
      s.starta();
      const hard = { x: 80, y: 100, w: 20, h: 7, typ: 'h', liv: 2 };
      const stal = { x: 0, y: 0, w: 5, h: 5, typ: 'x', liv: 1 };
      s.tegel = [hard, stal, { x: 170, y: 0, w: 5, h: 5, typ: 'v', liv: 1 }];
      Object.assign(s.boll, { x: 90, y: 120, vx: 0, vy: -2, fast: false });
      for (let i = 0; i < 20; i++) s.tick({});
      const efterEn = s.tegel.includes(hard) && hard.liv;
      Object.assign(s.boll, { x: 90, y: 120, vx: 0, vy: -2 });
      for (let i = 0; i < 20; i++) s.tick({});
      const borta = !s.tegel.includes(hard);
      Object.assign(s.boll, { x: 2.5, y: 20, vx: 0, vy: -2 });
      for (let i = 0; i < 20; i++) s.tick({});
      return { efterEn, borta, stalKvar: s.tegel.includes(stal), poang: s.poang };
    });
    expect(r.efterEn).toBe(1);
    expect(r.borta).toBe(true);
    expect(r.stalKvar).toBe(true);
    expect(r.poang).toBe(55);
  });

  test('bollen studsar på väggarna', async ({ sida }) => {
    const vx = await sida.evaluate(() => {
      const s = Tegelkross.skapa({ slump: () => 0.5 });
      s.starta();
      Object.assign(s.boll, { x: 175, y: 150, vx: 1.5, vy: -1, fast: false });
      for (let i = 0; i < 5; i++) s.tick({});
      return s.boll.vx;
    });
    expect(vx).toBeLessThan(0);
  });

  test('träff på paddelns kant ger snedare studs än mitten', async ({ sida }) => {
    const r = await sida.evaluate(() => {
      const studs = (offset) => {
        const s = Tegelkross.skapa({ slump: () => 0.5 });
        s.starta();
        Object.assign(s.boll, { x: s.paddel.x + offset, y: s.paddel.y - 4, vx: 0, vy: 2, fast: false });
        for (let i = 0; i < 5 && s.boll.vy > 0; i++) s.tick({});
        return s.boll.vx;
      };
      return { mitt: studs(0), kant: studs(12) };
    });
    expect(Math.abs(r.mitt)).toBeLessThan(0.1);
    expect(r.kant).toBeGreaterThan(1);
  });

  test('missad boll kostar ett liv, tre missar är game over', async ({ sida }) => {
    const r = await sida.evaluate(() => {
      const s = Tegelkross.skapa({ slump: () => 0.5 });
      s.starta();
      const miss = () => { Object.assign(s.boll, { x: 10, y: 255, vx: 0, vy: 3, fast: false }); s.paddel.x = 160; for (let i = 0; i < 10; i++) s.tick({}); };
      miss();
      const liv1 = s.liv;
      const fast = s.boll.fast;
      miss(); miss();
      return { liv1, fast, slut: s.slut, h: s.tomHandelser() };
    });
    expect(r.liv1).toBe(2);
    expect(r.fast).toBe(true);
    expect(r.slut).toBe(true);
    expect(r.h).toContain('slut');
  });

  test('rensad bana ger bonus och nästa bana', async ({ sida }) => {
    const r = await sida.evaluate(() => {
      const s = Tegelkross.skapa({ slump: () => 0.5 });
      s.starta();
      s.tegel = [{ x: 80, y: 100, w: 20, h: 7, typ: 'v', liv: 1 }, { x: 0, y: 0, w: 5, h: 5, typ: 'x', liv: 1 }];
      Object.assign(s.boll, { x: 90, y: 120, vx: 0, vy: -2, fast: false });
      for (let i = 0; i < 20; i++) s.tick({});
      const poang = s.poang;
      for (let i = 0; i < 100; i++) s.tick({});
      return { poang, bana: s.bana, antal: s.tegel.length, fast: s.boll.fast };
    });
    expect(r.poang).toBe(510);
    expect(r.bana).toBe(1);
    expect(r.antal).toBeGreaterThan(10);
    expect(r.fast).toBe(true);
  });

  test('bonus L gör paddeln längre', async ({ sida }) => {
    const w = await sida.evaluate(() => {
      const s = Tegelkross.skapa({ slump: () => 0.5 });
      s.starta();
      s.bonusar.push({ typ: 'L', x: s.paddel.x, y: s.paddel.y - 5 });
      for (let i = 0; i < 10; i++) s.tick({});
      return { w: s.paddel.w, h: s.tomHandelser() };
    });
    expect(w.w).toBe(42);
    expect(w.h).toContain('bonus');
  });

  test('fingret styr paddeln mot målet', async ({ sida }) => {
    const x = await sida.evaluate(() => {
      const s = Tegelkross.skapa({ slump: () => 0.5 });
      s.starta();
      for (let i = 0; i < 30; i++) s.tick({ malX: 30 });
      return s.paddel.x;
    });
    expect(x).toBe(30);
  });

  test('alla banor har elva kolumner', async ({ sida }) => {
    const ok = await sida.evaluate(() => Tegelkross.BANOR.every((b) => b.every((r) => r.length === 11)));
    expect(ok).toBe(true);
  });
});
