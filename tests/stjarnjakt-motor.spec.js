// Stjärnjakt-motorn: vågor, skott, träffar, liv, bomb, boss och bonusar.
const { test, expect } = require('./hjalp');

// Startar ett spel och hoppar över pausen före första vågen.
const forbered = `
  window.nytt = (slump) => {
    const s = Stjarnjakt.skapa({ slump: slump || (() => 0.99) });
    s.starta();
    for (let i = 0; i < 60; i++) s.tick({});
    s.tomHandelser();
    return s;
  };`;

test.describe('Stjärnjakt-motor', () => {
  test.beforeEach(async ({ sida }) => { await sida.evaluate(forbered); });

  test('första vågen har två rader med sex fiender', async ({ sida }) => {
    const r = await sida.evaluate(() => {
      const s = nytt();
      return { vag: s.vag, antal: s.fiender.length, typer: [...new Set(s.fiender.map((e) => e.typ))].sort() };
    });
    expect(r.vag).toBe(1);
    expect(r.antal).toBe(12);
    expect(r.typer).toEqual(['d', 's']);
  });

  test('fienderna flyger in till formationen', async ({ sida }) => {
    const alla = await sida.evaluate(() => {
      const s = nytt();
      for (let i = 0; i < 200; i++) s.tick({});
      return s.fiender.every((e) => e.lage === 'form' || e.lage === 'dyk');
    });
    expect(alla).toBe(true);
  });

  test('skjuta har kylning och skotten flyger uppåt', async ({ sida }) => {
    const r = await sida.evaluate(() => {
      const s = nytt();
      s.tick({ skjut: true });
      const efterEtt = s.skott.length;
      const y1 = s.skott[0].y;
      for (let i = 0; i < 5; i++) s.tick({ skjut: true });
      const efterSex = s.skott.length;
      for (let i = 0; i < 4; i++) s.tick({ skjut: true });
      return { efterEtt, efterSex, efterTio: s.skott.length, flog: s.skott[0].y < y1 };
    });
    expect(r.efterEtt).toBe(1);
    expect(r.efterSex).toBe(1);
    expect(r.efterTio).toBe(2);
    expect(r.flog).toBe(true);
  });

  test('träff dödar en spindel och ger 50 poäng', async ({ sida }) => {
    const r = await sida.evaluate(() => {
      const s = nytt();
      s.fiender = [{ typ: 's', x: 90, y: 150, slotX: 90, slotY: 150, hp: 1, lage: 'form', t: 0, fordrojning: 0 },
        { typ: 's', x: 20, y: 40, slotX: 20, slotY: 40, hp: 1, lage: 'form', t: 0, fordrojning: 0 }];
      s.tid = 0;
      s.skott.push({ x: 90, y: 158 });
      s.tick({});
      return { antal: s.fiender.length, poang: s.poang, h: s.tomHandelser(), explosioner: s.explosioner.length };
    });
    expect(r.antal).toBe(1);
    expect(r.poang).toBe(50);
    expect(r.h).toContain('pang');
    expect(r.explosioner).toBe(1);
  });

  test('ringen tål två träffar', async ({ sida }) => {
    const r = await sida.evaluate(() => {
      const s = nytt();
      const ring = { typ: 'r', x: 90, y: 150, slotX: 90, slotY: 150, hp: 2, lage: 'in', t: 0, fordrojning: 999 };
      s.fiender = [ring, { typ: 's', x: 20, y: 40, slotX: 20, slotY: 40, hp: 1, lage: 'in', t: 0, fordrojning: 999 }];
      s.skott.push({ x: 90, y: 158 });
      s.tick({});
      const kvar = s.fiender.includes(ring);
      s.skott.push({ x: 90, y: 158 });
      s.tick({});
      return { kvar, borta: !s.fiender.includes(ring), poang: s.poang };
    });
    expect(r.kvar).toBe(true);
    expect(r.borta).toBe(true);
    expect(r.poang).toBe(100);
  });

  test('fiendeskott kostar liv, ger skydd och tömmer skotten', async ({ sida }) => {
    const r = await sida.evaluate(() => {
      const s = nytt();
      const p = s.spelare;
      s.fskott.push({ x: p.x, y: p.y - 1, vx: 0, vy: 0 }, { x: 10, y: 10, vx: 0, vy: 0 });
      s.tick({});
      const efter = { liv: s.liv, oskadlig: s.oskadlig, skott: s.fskott.length };
      s.fskott.push({ x: s.spelare.x, y: s.spelare.y, vx: 0, vy: 0 });
      s.tick({});
      return { efter, livEfterSkydd: s.liv, h: s.tomHandelser() };
    });
    expect(r.efter.liv).toBe(2);
    expect(r.efter.oskadlig).toBeGreaterThan(100);
    expect(r.efter.skott).toBe(0);
    expect(r.livEfterSkydd).toBe(2);
    expect(r.h).toContain('traffad');
  });

  test('tre träffar är game over', async ({ sida }) => {
    const r = await sida.evaluate(() => {
      const s = nytt();
      for (let i = 0; i < 3; i++) {
        s.oskadlig = 0;
        s.fskott.push({ x: s.spelare.x, y: s.spelare.y, vx: 0, vy: 0 });
        s.tick({});
      }
      return { slut: s.slut, liv: s.liv, h: s.tomHandelser() };
    });
    expect(r.slut).toBe(true);
    expect(r.liv).toBe(0);
    expect(r.h).toContain('slut');
  });

  test('bomben rensar skott, skadar alla och kostar en bomb', async ({ sida }) => {
    const r = await sida.evaluate(() => {
      const s = nytt();
      s.fskott.push({ x: 50, y: 50, vx: 0, vy: 1 });
      const fore = s.fiender.length;
      const ok = s.bomb();
      return { ok, bomber: s.bomber, skott: s.fskott.length, fore, efter: s.fiender.length, blixt: s.blixt };
    });
    expect(r.ok).toBe(true);
    expect(r.bomber).toBe(1);
    expect(r.skott).toBe(0);
    expect(r.efter).toBe(0);
    expect(r.blixt).toBeGreaterThan(0);
  });

  test('utan bomber händer inget', async ({ sida }) => {
    const ok = await sida.evaluate(() => { const s = nytt(); s.bomber = 0; return s.bomb(); });
    expect(ok).toBe(false);
  });

  test('rensad våg ger bonus och sedan nästa våg', async ({ sida }) => {
    const r = await sida.evaluate(() => {
      const s = nytt();
      s.fiender = [];
      s.tick({});
      const poang = s.poang;
      const paus = s.vagTid;
      for (let i = 0; i < 95; i++) s.tick({});
      return { poang, paus, vag: s.vag, antal: s.fiender.length };
    });
    expect(r.poang).toBe(100);
    expect(r.paus).toBe(90);
    expect(r.vag).toBe(2);
    expect(r.antal).toBe(12);
  });

  test('var femte våg kommer bossen, den ger 1000 poäng', async ({ sida }) => {
    const r = await sida.evaluate(() => {
      const s = nytt();
      s.vag = 4;
      s.fiender = [];
      for (let i = 0; i < 100; i++) s.tick({});
      const boss = !!s.boss;
      const hp = s.boss && s.boss.hp;
      const vag = s.vag;
      s.oskadlig = 99999;
      for (let i = 0; i < 150; i++) { s.oskadlig = 99999; s.tick({}); }
      const fore = s.poang;
      for (let i = 0; i < hp; i++) { s.skott.push({ x: s.boss.x, y: s.boss.y + 10 }); s.tick({}); }
      return { boss, hp, vag, borta: !s.boss, poang: s.poang - fore, bonus: s.bonusar.some((b) => b.typ === '+') };
    });
    expect(r.vag).toBe(5);
    expect(r.boss).toBe(true);
    expect(r.hp).toBe(30);
    expect(r.borta).toBe(true);
    expect(r.poang).toBeGreaterThanOrEqual(1000);
    expect(r.bonus).toBe(true);
  });

  test('bonus D ger dubbla skott', async ({ sida }) => {
    const n = await sida.evaluate(() => {
      const s = nytt();
      s.bonusar.push({ typ: 'D', x: s.spelare.x, y: s.spelare.y });
      s.tick({});
      s.tick({ skjut: true });
      return { dubbel: s.dubbel, skott: s.skott.length };
    });
    expect(n.dubbel).toBe(true);
    expect(n.skott).toBe(2);
  });

  test('skeppet stannar inom planen och nedre halvan', async ({ sida }) => {
    const p = await sida.evaluate(() => {
      const s = nytt();
      for (let i = 0; i < 200; i++) s.tick({ dx: -1, dy: -1 });
      return { x: s.spelare.x, y: s.spelare.y };
    });
    expect(p.x).toBe(8);
    expect(p.y).toBeCloseTo(260 * 0.45);
  });

  test('fingret styr skeppet mot målet', async ({ sida }) => {
    const p = await sida.evaluate(() => {
      const s = nytt();
      for (let i = 0; i < 60; i++) s.tick({ malX: 30, malY: 200 });
      return { x: s.spelare.x, y: s.spelare.y };
    });
    expect(p).toEqual({ x: 30, y: 200 });
  });
});
