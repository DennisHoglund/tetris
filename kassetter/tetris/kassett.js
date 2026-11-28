// Tetris-kassetten: titelskärm med nivåval, spelet och game over med namn. Reglerna finns i motor.js.
(function () {
  'use strict';

  const T = window.Tetris;
  // Vilken nyans varje bit har: a = mörk, b = mellan, c = ljus.
  const NYANS = { I: 'a', O: 'a', J: 'a', T: 'b', S: 'b', Z: 'c', L: 'c' };

  function farg(typ, f) {
    const n = NYANS[typ];
    if (n === 'a') return [f.mork, f.mellan];
    if (n === 'b') return [f.mellan, f.mork];
    return [f.ljus, f.mork];
  }

  function skapa(api) {
    const G = api.G;
    const spel = T.skapa();
    let lage = 'titel'; // titel | spel | slut
    let niva = api.las('niva', 0);
    let das = null;
    let kravSlappNer = false;
    let namnruta = null;
    let topp = 0;
    let tid = 0;
    let ytor = [];
    const nere = new Set();

    function valjNiva(n) {
      niva = (n + 10) % 10;
      api.spara('niva', niva);
      api.ljud.sfx('meny');
    }

    function tillTitel() {
      lage = 'titel';
      namnruta = null;
      topp = api.topplista.basta();
      api.ljud.musik(api.musik.tetris);
    }

    function startaSpel() {
      spel.starta(niva);
      lage = 'spel';
      das = null;
      kravSlappNer = false;
      topp = api.topplista.basta();
      api.ljud.sfx('valj');
      api.ljud.musik(api.musik.tetris);
    }

    function spelSlut() {
      lage = 'slut';
      das = null;
      spel.mjukfall = false;
      api.ljud.musik(null);
      api.ljud.sfx('slut');
      namnruta = api.topplista.kvalificerar(spel.poang) ? new api.Namnruta(api.senasteNamn()) : null;
    }

    function sparaNamn() {
      api.topplista.lagg(namnruta.namn(), spel.poang, { niva: spel.niva });
      tillTitel();
    }

    function knapp(t, ned) {
      if (!ned) {
        nere.delete(t);
        if (t === 'ner') { spel.mjukfall = false; kravSlappNer = false; }
        if ((t === 'vanster' || t === 'hoger') && das) {
          const annan = t === 'vanster' ? 'hoger' : 'vanster';
          das = nere.has(annan) ? { riktning: annan === 'vanster' ? -1 : 1, raknare: 0 } : null;
        }
        return;
      }
      nere.add(t);

      if (lage === 'titel') {
        if (t === 'vanster') valjNiva(niva - 1);
        else if (t === 'hoger') valjNiva(niva + 1);
        else if (t === 'upp' || t === 'ner') valjNiva(niva + 5);
        else if (t === 'a' || t === 'start') startaSpel();
        else if (t === 'b') api.tillMeny();
        return;
      }
      if (lage === 'slut') {
        if (namnruta) {
          if (namnruta.knapp(t)) api.ljud.sfx('meny');
          if (namnruta.klar) sparaNamn();
        } else if (t === 'a' || t === 'start') {
          tillTitel();
        }
        return;
      }

      if (t === 'start') { api.pausa(); return; }
      if (t === 'vanster' || t === 'hoger') {
        const r = t === 'vanster' ? -1 : 1;
        if (spel.flytta(r)) api.ljud.sfx('flytta');
        das = { riktning: r, raknare: 0 };
      } else if (t === 'ner') {
        if (!kravSlappNer) spel.mjukfall = true;
      } else if (t === 'upp') {
        spel.hardfall();
      } else if (t === 'a') {
        if (spel.rotera(1)) api.ljud.sfx('rotera');
      } else if (t === 'b') {
        if (spel.rotera(-1)) api.ljud.sfx('rotera');
      }
    }

    function tick() {
      tid++;
      if (lage !== 'spel') return;
      // DAS som i NES: 16 tick innan upprepning, sedan var 6:e.
      if (das) {
        das.raknare++;
        if (das.raknare >= 16) {
          if (spel.flytta(das.riktning)) api.ljud.sfx('flytta');
          das.raknare = 10;
        }
      }
      spel.tick();
      for (const h of spel.tomHandelser()) {
        if (h === 'last') {
          api.ljud.sfx('landa');
          if (spel.mjukfall) { spel.mjukfall = false; kravSlappNer = true; }
        } else if (h.indexOf('rader:') === 0) {
          api.ljud.sfx(h === 'rader:4' ? 'tetris' : 'rad');
        } else if (h === 'niva') {
          api.ljud.sfx('niva');
        } else if (h === 'slut') {
          spelSlut();
        }
      }
    }

    function peka(typ, x, y) {
      if (typ !== 'ner') return;
      const yta = ytor.find((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
      if (yta) yta.fn();
    }

    // ---- Rendering ----
    function ritaTitel(g, w, h, f) {
      let y = Math.max(12, Math.floor(h * 0.04));
      const c = 12;
      for (let i = 0; i < 8; i++) {
        const [fy, k] = i % 2 ? [f.mellan, f.mork] : [f.mork, f.mellan];
        G.block(g, w / 2 - 4 * (c + 3) + i * (c + 3), y, c, fy, k, f.mork);
      }
      y += c + 16;
      const fs = Math.min(30, Math.floor((w - 24) / 6.5));
      G.text(g, 'TETRIS', w / 2 + 3, y + 3, fs, f.mellan, 'center');
      G.text(g, 'TETRIS', w / 2, y, fs, f.mork, 'center');
      y += fs + 16;
      if (G.blink(tid, 36)) G.text(g, 'TRYCK START', w / 2, y, 8, f.mork, 'center');
      y += 26;
      G.text(g, 'VÄLJ NIVÅ', 12, y, 8, f.mork);
      y += 16;
      const gap = 6;
      const bw = Math.floor((w - 24 - 4 * gap) / 5);
      const bh = 34;
      for (let n = 0; n < 10; n++) {
        const x = 12 + (n % 5) * (bw + gap);
        const yy = y + Math.floor(n / 5) * (bh + gap);
        if (n === niva) {
          g.fillStyle = f.mork;
          g.fillRect(x, yy, bw, bh);
          G.text(g, String(n), x + bw / 2 + 1, yy + 11, 12, f.bg, 'center');
        } else {
          G.ruta(g, x, yy, bw, bh, f.mork, 2);
          G.text(g, String(n), x + bw / 2 + 1, yy + 11, 12, f.mork, 'center');
        }
        ytor.push({ x, y: yy, w: bw, h: bh, fn: () => (n === niva ? startaSpel() : valjNiva(n)) });
      }
      y += 2 * bh + gap + 14;
      G.topplista(g, api.topplista.lista(), 12, y, w - 24, f);
      y += 76 + 12;
      if (y + 8 < h) G.text(g, 'B: MENY', w / 2, Math.max(y, h - 18), 7, f.mork, 'center');
    }

    function ritaSpel(g, w, h, f) {
      const sida = 92;
      const cell = Math.max(8, Math.floor(Math.min((w - 22 - sida) / 10, (h - 16) / 20)));
      const bw = cell * 10;
      const bh = cell * 20;
      const bx = Math.floor((w - (bw + 4 + 14 + sida)) / 2) + 2;
      const by = Math.floor((h - bh) / 2);
      G.ruta(g, bx - 2, by - 2, bw + 4, bh + 4, f.mork, 2);

      const dolj = spel.rensar && Math.floor(spel.rensar.tid / 4) % 2 === 0 ? spel.rensar.rader : [];
      for (let y = 0; y < T.HOJD; y++) {
        if (dolj.indexOf(y) >= 0) continue;
        for (let x = 0; x < T.BREDD; x++) {
          const typ = spel.plan[y] && spel.plan[y][x];
          if (typ) { const [fy, k] = farg(typ, f); G.block(g, bx + x * cell, by + y * cell, cell, fy, k, f.mork); }
        }
      }
      for (const c of spel.bitceller()) {
        if (c.y >= 0) { const [fy, k] = farg(c.typ, f); G.block(g, bx + c.x * cell, by + c.y * cell, cell, fy, k, f.mork); }
      }

      const sx = bx + bw + 16;
      let y = by;
      const fl = cell >= 22 ? 8 : 7;
      const fv = cell >= 22 ? 11 : 9;
      const falt = [
        ['TOP', G.pad(Math.max(topp, spel.poang))],
        ['SCORE', G.pad(spel.poang)],
        ['LINES', G.pad(spel.rader, 3)],
        ['LEVEL', G.pad(spel.niva, 2)]
      ];
      for (const [e, v] of falt) {
        G.text(g, e, sx, y, fl, f.mork);
        G.text(g, v, sx, y + fl + 6, fv, f.mork);
        y += fl + fv + 18;
      }
      G.text(g, 'NEXT', sx, y, fl, f.mork);
      y += fl + 6;
      G.ruta(g, sx, y, 72, 44, f.mork, 2);
      if (spel.nasta) {
        const m = T.LAGEN[spel.nasta][0];
        const s = 12;
        const rader = m.map((rad, i) => ({ rad, i })).filter((r) => r.rad.some(Boolean));
        const ox = sx + (72 - m.length * s) / 2;
        const oy = y + (44 - rader.length * s) / 2;
        const [fy, k] = farg(spel.nasta, f);
        rader.forEach((r, ri) => r.rad.forEach((v, kk) => { if (v) G.block(g, ox + kk * s, oy + ri * s, s, fy, k, f.mork); }));
      }
    }

    function ritaSlut(g, w, h, f) {
      const bw = Math.min(w - 32, 260);
      const bh = namnruta ? 190 : 130;
      const bx = (w - bw) / 2;
      const by = (h - bh) / 2;
      g.fillStyle = f.bg;
      g.fillRect(bx, by, bw, bh);
      G.ruta(g, bx, by, bw, bh, f.mork, 3);
      let y = by + 18;
      G.text(g, 'GAME OVER', w / 2, y, 14, f.mork, 'center');
      y += 30;
      G.text(g, 'SCORE ' + G.pad(spel.poang), w / 2, y, 9, f.mork, 'center');
      y += 26;
      if (namnruta) {
        G.text(g, 'NYTT REKORD!', w / 2, y, 8, f.mork, 'center');
        y += 20;
        y += namnruta.rita(g, w / 2, y, f, tid) + 8;
        G.text(g, 'PILAR + A', w / 2, y, 7, f.mork, 'center');
      } else {
        if (G.blink(tid, 36)) G.text(g, 'TRYCK A', w / 2, y + 10, 8, f.mork, 'center');
        ytor.push({ x: bx, y: by, w: bw, h: bh, fn: tillTitel });
      }
    }

    function rita(g, w, h) {
      const f = api.farger();
      ytor = [];
      g.fillStyle = f.bg;
      g.fillRect(0, 0, w, h);
      if (lage === 'titel') { ritaTitel(g, w, h, f); return; }
      ritaSpel(g, w, h, f);
      if (lage === 'slut') ritaSlut(g, w, h, f);
    }

    return {
      starta: tillTitel,
      tick,
      rita,
      knapp,
      peka,
      spelar: () => lage === 'spel',
      pausad() { das = null; spel.mjukfall = false; nere.clear(); },
      lamna() { api.ljud.musik(null); lage = 'titel'; },
      // För tester.
      spel,
      lage: () => lage,
      niva: () => niva,
      namnruta: () => namnruta
    };
  }

  window.Pixelboy.registrera({
    id: 'tetris',
    namn: 'TETRIS',
    ikon(g, x, y, s, f) {
      const c = Math.floor(s / 4);
      const ox = x + (s - 3 * c) / 2;
      const oy = y + (s - 2 * c) / 2;
      [[0, 0], [1, 0], [2, 0], [1, 1]].forEach(([cx, cy]) => window.Pixelboy.G.block(g, ox + cx * c, oy + cy * c, c, f.mellan, f.mork, f.mork));
    },
    skapa
  });
})();
