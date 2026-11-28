// Tegelkross-kassetten: titelskärm, spelet med HUD och game over med namn. Reglerna finns i motor.js.
(function () {
  'use strict';

  const TK = window.Tegelkross;

  function skapa(api) {
    const G = api.G;
    const spel = TK.skapa();
    let lage = 'titel'; // titel | spel | slut
    let namnruta = null;
    let topp = 0;
    let tid = 0;
    let malX = null;
    let spar = [];
    let ytor = [];
    let ox = 0;
    let oy = 0;
    let sk = 1;
    const nere = new Set();
    const monster = {};

    function tillTitel() {
      lage = 'titel';
      namnruta = null;
      topp = api.topplista.basta();
      api.ljud.musik(api.musik.tegelkross);
    }

    function startaSpel() {
      spel.starta();
      lage = 'spel';
      malX = null;
      spar = [];
      topp = api.topplista.basta();
      api.ljud.sfx('valj');
      api.ljud.musik(api.musik.tegelkross);
    }

    function spelSlut() {
      lage = 'slut';
      api.ljud.musik(null);
      api.ljud.sfx('slut');
      namnruta = api.topplista.kvalificerar(spel.poang) ? new api.Namnruta(api.senasteNamn()) : null;
    }

    function sparaNamn() {
      api.topplista.lagg(namnruta.namn(), spel.poang, { bana: spel.bana + 1 });
      tillTitel();
    }

    function knapp(t, ned) {
      if (!ned) { nere.delete(t); return; }
      nere.add(t);
      if (lage === 'titel') {
        if (t === 'a' || t === 'start') startaSpel();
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
      if (t === 'a') { if (spel.skjut()) api.ljud.sfx('studs'); }
      if (t === 'vanster' || t === 'hoger') malX = null;
    }

    const LJUD = { studs: 'studs', vagg: 'vagg', tegel: 'tegel', hard: 'hard', stal: 'stal', miss: 'miss', klar: 'klar', bonus: 'bonus' };

    function tick() {
      tid++;
      if (lage !== 'spel') return;
      const riktning = (nere.has('hoger') ? 1 : 0) - (nere.has('vanster') ? 1 : 0);
      spel.tick({ riktning, snabb: nere.has('b'), malX });
      for (const h of spel.tomHandelser()) {
        if (h === 'slut') spelSlut();
        else if (LJUD[h]) api.ljud.sfx(LJUD[h]);
      }
      if (spel.boll.fast) spar = [];
      else if (tid % 3 === 0) { spar.unshift({ x: spel.boll.x, y: spel.boll.y }); spar = spar.slice(0, 3); }
    }

    function peka(typ, x, y) {
      if (lage === 'spel') {
        if (typ === 'ner' || typ === 'drag') malX = (x - ox) / sk;
        if (typ === 'ner' && spel.boll.fast && spel.skjut()) api.ljud.sfx('studs');
        return;
      }
      if (typ !== 'ner') return;
      const yta = ytor.find((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
      if (yta) yta.fn();
    }

    // Rutigt mönster i paletten, cachat per färg.
    function rutor(g, f) {
      const nyckel = f.bg + f.mork;
      if (!monster[nyckel]) {
        const c = document.createElement('canvas');
        c.width = 2;
        c.height = 2;
        const cg = c.getContext('2d');
        cg.fillStyle = f.bg;
        cg.fillRect(0, 0, 2, 2);
        cg.fillStyle = f.mork;
        cg.fillRect(0, 0, 1, 1);
        cg.fillRect(1, 1, 1, 1);
        monster[nyckel] = c;
      }
      return g.createPattern(monster[nyckel], 'repeat');
    }

    function ritaTegel(g, t, f) {
      const { x, y, w, h } = t;
      if (t.typ === 'x') {
        g.fillStyle = f.mork; g.fillRect(x, y, w, h);
        g.fillStyle = f.mellan; g.fillRect(x + 1, y + 1, w - 2, h - 2);
        g.fillStyle = f.ljus; g.fillRect(x + 1, y + 1, w - 2, 1.2);
        return;
      }
      if (t.typ === 'h') {
        g.fillStyle = f.mork; g.fillRect(x, y, w, h);
        g.fillStyle = t.liv > 1 ? f.mellan : f.ljus; g.fillRect(x + 1, y + 1, w - 2, h - 2);
        g.fillStyle = f.mork; g.fillRect(x + 2, y + 2, w - 4, h - 4);
        return;
      }
      g.fillStyle = f.mork; g.fillRect(x, y, w, h);
      g.fillStyle = t.typ === 'r' ? rutor(g, f) : f.bg;
      g.fillRect(x + 1, y + 1, w - 2, h - 2);
    }

    function ritaTitel(g, w, h, f) {
      let y = Math.max(14, Math.floor(h * 0.05));
      const tb = Math.floor((w - 24) / 8);
      for (let r = 0; r < 3; r++) {
        for (let k = 0; k < 8; k++) {
          const x = 12 + k * tb;
          g.fillStyle = f.mork;
          g.fillRect(x, y + r * 12, tb - 2, 10);
          g.fillStyle = r === 0 ? f.mellan : r === 1 ? rutor(g, f) : f.bg;
          g.fillRect(x + 2, y + r * 12 + 2, tb - 6, 6);
        }
      }
      y += 3 * 12 + 18;
      const fs = Math.min(24, Math.floor((w - 24) / 10));
      G.text(g, 'TEGELKROSS', w / 2 + 3, y + 3, fs, f.mellan, 'center');
      G.text(g, 'TEGELKROSS', w / 2, y, fs, f.mork, 'center');
      y += fs + 22;
      // Paddel och boll som dekor.
      g.fillStyle = f.mork;
      g.fillRect(w / 2 - 6, y, 8, 8);
      g.fillRect(w / 2 - 30, y + 26, 60, 9);
      y += 56;
      if (G.blink(tid, 36)) G.text(g, 'TRYCK START', w / 2, y, 8, f.mork, 'center');
      y += 30;
      G.topplista(g, api.topplista.lista(), 12, y, w - 24, f);
      y += 76 + 16;
      G.text(g, 'DRA MED FINGRET ELLER PILAR', w / 2, Math.min(y, h - 36), 6, f.mork, 'center');
      G.text(g, 'B: MENY', w / 2, Math.min(y + 16, h - 18), 7, f.mork, 'center');
      ytor.push({ x: 0, y: 0, w, h: y - 40, fn: startaSpel });
    }

    function ritaSpel(g, w, h, f) {
      // HUD
      G.text(g, 'SCORE ' + G.pad(spel.poang), 8, 8, 8, f.mork);
      G.text(g, 'STAGE ' + G.pad(spel.bana + 1, 2), w - 8, 8, 8, f.mork, 'right');
      for (let i = 0; i < spel.liv; i++) {
        g.fillStyle = f.mork;
        g.fillRect(8 + i * 18, 24, 14, 4);
      }
      G.text(g, 'TOP ' + G.pad(Math.max(topp, spel.poang)), w - 8, 22, 7, f.mork, 'right');

      const hud = 36;
      const tw = w - 12;
      const th = h - hud - 6;
      sk = Math.min(tw / TK.W, th / TK.H);
      ox = Math.round((w - TK.W * sk) / 2);
      oy = Math.round(hud + (th - TK.H * sk) / 2);

      // Ram: vägg uppe och på sidorna, streckad botten.
      g.fillStyle = f.mork;
      const vw = TK.W * sk;
      const vh = TK.H * sk;
      g.fillRect(ox - 2, oy - 2, vw + 4, 2);
      g.fillRect(ox - 2, oy - 2, 2, vh + 4);
      g.fillRect(ox + vw, oy - 2, 2, vh + 4);
      for (let x = 0; x < vw; x += 8) g.fillRect(ox + x, oy + vh, 4, 2);

      g.save();
      g.translate(ox, oy);
      g.scale(sk, sk);
      for (const t of spel.tegel) ritaTegel(g, t, f);

      for (const b of spel.bonusar) {
        g.fillStyle = f.bg;
        g.fillRect(b.x - 4, b.y - 4, 8, 8);
        g.fillStyle = f.mork;
        g.fillRect(b.x - 4, b.y - 4, 8, 1);
        g.fillRect(b.x - 4, b.y + 3, 8, 1);
        g.fillRect(b.x - 4, b.y - 4, 1, 8);
        g.fillRect(b.x + 3, b.y - 4, 1, 8);
      }

      spar.forEach((p, i) => {
        g.fillStyle = f.mellan;
        g.globalAlpha = 0.6 - i * 0.18;
        g.fillRect(p.x - 1, p.y - 1, 2, 2);
      });
      g.globalAlpha = 1;
      g.fillStyle = f.mork;
      g.fillRect(spel.boll.x - 2, spel.boll.y - 2, 4, 4);

      const p = spel.paddel;
      g.fillStyle = f.mork;
      g.fillRect(p.x - p.w / 2, p.y, p.w, p.h);
      g.fillStyle = f.mellan;
      g.fillRect(p.x - p.w / 2 + 1, p.y + p.h - 2, p.w - 2, 1);
      g.restore();

      // Bokstäver på bonusar ritas utan skalning så texten blir skarp.
      for (const b of spel.bonusar) G.text(g, b.typ, ox + b.x * sk + 1, oy + b.y * sk - 3, 7, f.mork, 'center');

      if (spel.klarTid > 0) {
        G.text(g, 'STAGE KLAR!', w / 2, oy + vh * 0.55, 10, f.mork, 'center');
      } else if (spel.boll.fast && G.blink(tid, 30)) {
        G.text(g, 'TRYCK A', w / 2, oy + vh * 0.62, 8, f.mork, 'center');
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
      pausad() { nere.clear(); },
      lamna() { api.ljud.musik(null); lage = 'titel'; },
      // För tester.
      spel,
      lage: () => lage,
      malX: () => malX,
      namnruta: () => namnruta
    };
  }

  window.Pixelboy.registrera({
    id: 'tegelkross',
    namn: 'TEGELKROSS',
    ikon(g, x, y, s, f) {
      const tb = Math.floor(s / 4);
      g.fillStyle = f.mork;
      for (let r = 0; r < 2; r++) {
        for (let i = 0; i < 4; i++) g.fillRect(x + i * tb, y + 2 + r * 7, tb - 2, 5);
      }
      g.fillRect(x + s * 0.68, y + s * 0.55, 4, 4);
      g.fillRect(x + s * 0.2, y + s - 5, 16, 3);
    },
    skapa
  });
})();
