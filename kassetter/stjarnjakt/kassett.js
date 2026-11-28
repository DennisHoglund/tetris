// Stjärnjakt-kassetten: rymdskjutare med vågor och boss. Reglerna finns i motor.js.
(function () {
  'use strict';

  const SJ = window.Stjarnjakt;

  // Egna pixelfigurer. # = mörk, + = mellan, o = bakgrund, . = genomskinlig.
  const FIGURER = {
    spelare: [
      '........##........',
      '........##........',
      '........##........',
      '.......####.......',
      '.......#oo#.......',
      '.......#oo#.......',
      '.....########.....',
      '++...########...++',
      '++...########...++',
      '+################+',
      '+################+',
      '+################+',
      '....###....###....',
      '....###....###....',
      '.....+......+.....',
      '.....+......+.....'
    ],
    s: [
      '...######...',
      '...######...',
      '..########..',
      '..##o##o##..',
      '############',
      '##...++...##',
      '.##..++..##.',
      '.##..++..##.',
      '.##......##.'
    ],
    d: [
      '....++....',
      '....++....',
      '..++++++..',
      '..+####+..',
      '+++#oo#+++',
      '+++#oo#+++',
      '..+####+..',
      '..++++++..',
      '....++....',
      '....++....'
    ],
    r: [
      '...####...',
      '.########.',
      '##......##',
      '##......##',
      '##..##..##',
      '##..##..##',
      '##......##',
      '##......##',
      '.########.',
      '...####...'
    ],
    boss: [
      '............++++++++++++++............',
      '............++++++++++++++............',
      '......##########################......',
      '......##########################......',
      '......##########################......',
      '......####oooo###oooo###oooo####......',
      '..##################################..',
      '..########oooo###oooo###oooo########..',
      '..##################################..',
      '++++++++++++++++++++++++++++++++++++++',
      '++++++++++++++++++++++++++++++++++++++',
      '++++++++++++++++++++++++++++++++++++++',
      '......##########################......',
      '......##########################......',
      '........####.....++++.....####........',
      '........####.....++++.....####........',
      '........####.....++++.....####........',
      '........####.....++++.....####........',
      '.................++++.................',
      '.................++++.................'
    ]
  };
  // Pixelstorlek i världsenheter per figur.
  const SKALA = { spelare: 0.8, s: 1.2, d: 1.2, r: 1.2, boss: 1.2 };

  function ritaFigur(g, namn, cx, cy, f, ljus) {
    const rader = FIGURER[namn];
    const p = SKALA[namn];
    const x0 = cx - (rader[0].length * p) / 2;
    const y0 = cy - (rader.length * p) / 2;
    const farger = { '#': ljus ? f.mellan : f.mork, '+': f.mellan, o: f.bg };
    for (let r = 0; r < rader.length; r++) {
      const rad = rader[r];
      for (let k = 0; k < rad.length; k++) {
        const c = rad[k];
        if (c === '.') continue;
        g.fillStyle = farger[c];
        g.fillRect(x0 + k * p, y0 + r * p, p + 0.05, p + 0.05);
      }
    }
  }

  function skapa(api) {
    const G = api.G;
    const spel = SJ.skapa();
    let lage = 'titel'; // titel | spel | slut
    let namnruta = null;
    let topp = 0;
    let tid = 0;
    let mal = null; // { x, y } i världen när fingret styr
    let finger = false;
    let ytor = [];
    let ox = 0;
    let oy = 0;
    let sk = 1;
    const nere = new Set();

    // Stjärnfält i två lager, rullar nedåt.
    let fro = 11;
    const slump = () => { fro = (fro * 9301 + 49297) % 233280; return fro / 233280; };
    const stjarnor = Array.from({ length: 46 }, () => ({ x: slump() * SJ.W, y: slump() * SJ.H, nara: slump() < 0.3 }));

    function tillTitel() {
      lage = 'titel';
      namnruta = null;
      topp = api.topplista.basta();
      api.ljud.musik(api.musik.stjarnjakt);
    }

    function startaSpel() {
      spel.starta();
      lage = 'spel';
      mal = null;
      finger = false;
      topp = api.topplista.basta();
      api.ljud.sfx('valj');
      api.ljud.musik(api.musik.stjarnjakt);
    }

    function spelSlut() {
      lage = 'slut';
      finger = false;
      api.ljud.musik(null);
      api.ljud.sfx('slut');
      namnruta = api.topplista.kvalificerar(spel.poang) ? new api.Namnruta(api.senasteNamn()) : null;
    }

    function sparaNamn() {
      api.topplista.lagg(namnruta.namn(), spel.poang, { vag: spel.vag });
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
      if (t === 'b') spel.bomb();
      if (t === 'upp' || t === 'ner' || t === 'vanster' || t === 'hoger') mal = null;
    }

    const LJUD = { skott: 'skott', pang: 'pang', traff: 'hard', bossTraff: 'hard', traffad: 'miss', bomb: 'bomb', bonus: 'bonus', boss: 'varning', klar: 'klar' };

    function tick() {
      tid++;
      for (const s of stjarnor) {
        s.y += s.nara ? 0.9 : 0.35;
        if (s.y > SJ.H) { s.y = 0; s.x = slump() * SJ.W; }
      }
      if (lage !== 'spel') return;
      const dx = (nere.has('hoger') ? 1 : 0) - (nere.has('vanster') ? 1 : 0);
      const dy = (nere.has('ner') ? 1 : 0) - (nere.has('upp') ? 1 : 0);
      spel.tick({ dx, dy, skjut: nere.has('a') || finger, malX: mal ? mal.x : null, malY: mal ? mal.y : null });
      for (const h of spel.tomHandelser()) {
        if (h === 'slut') spelSlut();
        else if (LJUD[h]) api.ljud.sfx(LJUD[h]);
      }
    }

    function peka(typ, x, y) {
      if (lage === 'spel') {
        if (typ === 'ner' || typ === 'drag') {
          // Skeppet hamnar en bit ovanför fingret så att det syns.
          mal = { x: (x - ox) / sk, y: (y - oy) / sk - 26 };
          finger = true;
        } else if (typ === 'upp') {
          finger = false;
          mal = null;
        }
        return;
      }
      if (typ !== 'ner') return;
      const yta = ytor.find((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
      if (yta) yta.fn();
    }

    function ritaStjarnor(g, f) {
      for (const s of stjarnor) {
        g.fillStyle = s.nara ? f.mellan : f.ljus;
        const st = s.nara ? 1.6 : 1.1;
        g.fillRect(s.x, s.y, st, st);
      }
    }

    function ritaExplosion(g, ex, f) {
      const r = 2 + ex.t * 0.45;
      g.fillStyle = ex.t < 10 ? f.mork : f.mellan;
      g.fillRect(ex.x - 0.6, ex.y - r - 1, 1.2, 2.5);
      g.fillRect(ex.x - 0.6, ex.y + r - 1.5, 1.2, 2.5);
      g.fillRect(ex.x - r - 1, ex.y - 0.6, 2.5, 1.2);
      g.fillRect(ex.x + r - 1.5, ex.y - 0.6, 2.5, 1.2);
      const d = r * 0.7;
      g.fillStyle = f.mellan;
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.fillRect(ex.x + a * d - 1, ex.y + b * d - 1, 2, 2);
      if (ex.t < 8) { g.fillStyle = f.mork; g.fillRect(ex.x - 2, ex.y - 2, 4, 4); }
    }

    function ritaTitel(g, w, h, f) {
      sk = Math.min(w / SJ.W, h / SJ.H);
      g.save();
      g.scale(w / SJ.W, h / SJ.H);
      ritaStjarnor(g, f);
      g.restore();
      let y = Math.max(20, Math.floor(h * 0.07));
      const fs = Math.min(24, Math.floor((w - 24) / 10));
      G.text(g, 'STJÄRNJAKT', w / 2 + 3, y + 3, fs, f.mellan, 'center');
      G.text(g, 'STJÄRNJAKT', w / 2, y, fs, f.mork, 'center');
      y += fs + 26;
      g.save();
      g.translate(w / 2, y + 30);
      g.scale(2.6, 2.6);
      ritaFigur(g, 'spelare', 0, 0, f);
      g.restore();
      g.save();
      g.translate(w / 2 - 60, y + 6);
      g.scale(1.8, 1.8);
      ritaFigur(g, 's', 0, 0, f);
      g.restore();
      g.save();
      g.translate(w / 2 + 60, y + 2);
      g.scale(1.8, 1.8);
      ritaFigur(g, 'd', 0, 0, f);
      g.restore();
      y += 80;
      if (G.blink(tid, 36)) G.text(g, 'TRYCK START', w / 2, y, 8, f.mork, 'center');
      y += 28;
      g.fillStyle = f.bg;
      g.fillRect(12, y, w - 24, 76);
      G.topplista(g, api.topplista.lista(), 12, y, w - 24, f);
      y += 76 + 16;
      G.text(g, 'A SKJUTER · B BOMB', w / 2, Math.min(y, h - 36), 6, f.mork, 'center');
      G.text(g, 'B: MENY', w / 2, Math.min(y + 16, h - 18), 7, f.mork, 'center');
      ytor.push({ x: 0, y: 0, w, h: y - 120, fn: startaSpel });
    }

    function ritaSpel(g, w, h, f) {
      const hud = 34;
      sk = Math.min(w / SJ.W, (h - hud) / SJ.H);
      ox = Math.round((w - SJ.W * sk) / 2);
      oy = hud + Math.round((h - hud - SJ.H * sk) / 2);

      if (spel.blixt > 14) { g.fillStyle = f.mork; g.fillRect(0, 0, w, h); return; }

      g.save();
      g.beginPath();
      g.rect(ox, oy, SJ.W * sk, SJ.H * sk);
      g.clip();
      g.translate(ox, oy);
      g.scale(sk, sk);
      ritaStjarnor(g, f);

      if (spel.boss) {
        const b = spel.boss;
        ritaFigur(g, 'boss', b.x, b.y, f);
        g.fillStyle = f.mork;
        g.fillRect(b.x - 23, b.y + 15, 46, 0.6);
        g.fillRect(b.x - 23, b.y + 18, 46, 0.6);
        g.fillRect(b.x - 23, b.y + 15, 0.6, 3.6);
        g.fillRect(b.x + 22.4, b.y + 15, 0.6, 3.6);
        g.fillRect(b.x - 23, b.y + 15, 46 * (b.hp / b.maxhp), 3.6);
      }
      for (const e of spel.fiender) ritaFigur(g, e.typ, e.x, e.y, f, e.typ === 'r' && e.hp === 1);

      g.fillStyle = f.mork;
      for (const s of spel.skott) g.fillRect(s.x - 0.8, s.y - 3, 1.6, 6);
      for (const fs of spel.fskott) {
        g.fillStyle = f.mork;
        g.fillRect(fs.x - 1.5, fs.y - 1, 3, 2);
        g.fillRect(fs.x - 1, fs.y - 1.5, 2, 3);
      }
      for (const ex of spel.explosioner) ritaExplosion(g, ex, f);

      for (const b of spel.bonusar) {
        g.fillStyle = f.mork;
        g.fillRect(b.x - 6, b.y - 4.5, 12, 9);
        g.fillStyle = f.bg;
        g.fillRect(b.x - 5, b.y - 3.5, 10, 7);
      }

      const p = spel.spelare;
      if (!spel.slut && (spel.oskadlig === 0 || Math.floor(spel.oskadlig / 4) % 2 === 0)) ritaFigur(g, 'spelare', p.x, p.y, f);
      g.restore();

      for (const b of spel.bonusar) G.text(g, b.typ, ox + b.x * sk + 1, oy + b.y * sk - 3, 7, f.mork, 'center');

      // HUD
      g.fillStyle = f.bg;
      g.fillRect(0, 0, w, hud - 2);
      g.fillStyle = f.mork;
      g.fillRect(0, hud - 2, w, 2);
      G.text(g, 'SCORE ' + G.pad(spel.poang), 8, 7, 8, f.mork);
      G.text(g, 'VÅG ' + G.pad(Math.max(1, spel.vag), 2), w - 8, 7, 8, f.mork, 'right');
      for (let i = 0; i < spel.liv; i++) {
        g.save();
        g.translate(14 + i * 15, 24);
        g.scale(0.75, 0.75);
        ritaFigur(g, 'spelare', 0, 0, f);
        g.restore();
      }
      for (let i = 0; i < spel.bomber; i++) {
        const bx = w - 14 - i * 12;
        g.fillStyle = f.mork;
        g.fillRect(bx - 4, 19, 8, 8);
        g.fillRect(bx - 2, 17, 4, 2);
        g.fillStyle = f.bg;
        g.fillRect(bx - 2, 21, 2, 2);
      }
      if (spel.dubbel) G.text(g, 'DUBBEL', w / 2, 21, 6, f.mork, 'center');

      if (spel.vagTid > 0 && !spel.slut) {
        const nasta = spel.vag + 1;
        G.text(g, (nasta % 5 === 0 ? 'BOSS! ' : '') + 'VÅG ' + nasta, w / 2, oy + SJ.H * sk * 0.42, 10, f.mork, 'center');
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
      pausad() { nere.clear(); finger = false; mal = null; },
      lamna() { api.ljud.musik(null); lage = 'titel'; },
      // För tester.
      spel,
      lage: () => lage,
      namnruta: () => namnruta
    };
  }

  window.Pixelboy.registrera({
    id: 'stjarnjakt',
    namn: 'STJÄRNJAKT',
    ikon(g, x, y, s, f) {
      g.fillStyle = f.ljus;
      [[4, 6], [28, 4], [14, 18], [32, 26], [6, 30]].forEach(([a, b]) => g.fillRect(x + a, y + b, 2, 2));
      g.save();
      g.translate(x + s / 2, y + s * 0.68);
      g.scale(1.5, 1.5);
      ritaFigur(g, 'spelare', 0, 0, f);
      g.restore();
      g.fillStyle = f.mork;
      g.fillRect(x + s / 2 - 0.5, y + 3, 1.5, 5);
    },
    skapa
  });
})();
