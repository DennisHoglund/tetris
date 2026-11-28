// Stjärnjakt-motorn: ren logik utan DOM. Världen är 180 × 260 enheter, 60 tick per sekund.
// Alla positioner är mittpunkter.
(function (root) {
  'use strict';

  const W = 180;
  const H = 260;
  // s = spindel (formation, dyker från våg 3), d = diamant (dyker), r = ring (två träffar, skjuter).
  const TYPER = {
    s: { w: 14, h: 11, hp: 1, poang: 50 },
    d: { w: 12, h: 12, hp: 1, poang: 80 },
    r: { w: 12, h: 12, hp: 2, poang: 100 }
  };
  const BOSS = { w: 46, h: 24 };
  const KOLUMNER = 6;

  function skapa(alternativ) {
    const opt = alternativ || {};
    const slump = opt.slump || Math.random;

    const s = {
      W, H,
      spelare: { x: W / 2, y: H - 24 },
      liv: 3,
      bomber: 2,
      dubbel: false,
      oskadlig: 0,
      poang: 0,
      vag: 0,
      fiender: [],
      skott: [],
      fskott: [],
      bonusar: [],
      explosioner: [],
      boss: null,
      vagTid: 0,
      dykTimer: 120,
      kylning: 0,
      blixt: 0,
      tid: 0,
      slut: false,
      handelser: []
    };

    function sving() {
      return Math.sin(s.tid / 50) * 14;
    }

    function nyVag() {
      s.vag++;
      s.fiender = [];
      s.fskott = [];
      s.boss = null;
      s.dykTimer = 120;
      if (s.vag % 5 === 0) {
        const cykel = s.vag / 5;
        const hp = 30 + 10 * (cykel - 1);
        s.boss = { x: W / 2, y: -30, malY: 50, hp, maxhp: hp, riktning: 1, t: 0, cykel };
        s.handelser.push('boss');
        return;
      }
      const rader = Math.min(4, 2 + Math.floor((s.vag - 1) / 2));
      const ordning = rader === 2 ? ['d', 's'] : rader === 3 ? ['r', 'd', 's'] : ['r', 'd', 's', 's'];
      ordning.forEach((typ, r) => {
        for (let k = 0; k < KOLUMNER; k++) {
          const slotX = W / 2 + (k - (KOLUMNER - 1) / 2) * 24;
          const slotY = 46 + r * 20;
          s.fiender.push({ typ, x: slotX, y: slotY - 150, slotX, slotY, hp: TYPER[typ].hp, lage: 'in', fordrojning: k * 4 + r * 8, t: 0, vx: 0, vy: 0 });
        }
      });
      s.handelser.push('vag');
    }

    function explosion(x, y) {
      s.explosioner.push({ x, y, t: 0 });
    }

    function slappBonus(x, y, typ) {
      if (!typ) {
        const r = slump();
        if (r >= 0.09) return;
        typ = r < 0.045 ? 'D' : r < 0.075 ? 'B' : '+';
      }
      s.bonusar.push({ typ, x, y });
    }

    function doda(e) {
      s.fiender.splice(s.fiender.indexOf(e), 1);
      s.poang += TYPER[e.typ].poang * (e.lage === 'dyk' ? 2 : 1);
      explosion(e.x, e.y);
      s.handelser.push('pang');
      slappBonus(e.x, e.y);
    }

    function skada(e, n) {
      e.hp -= n;
      if (e.hp <= 0) doda(e);
      else s.handelser.push('traff');
    }

    function skadaBoss(n) {
      const b = s.boss;
      b.hp -= n;
      s.handelser.push('bossTraff');
      if (b.hp <= 0) {
        s.poang += 1000 * b.cykel;
        for (let i = 0; i < 5; i++) explosion(b.x + (i - 2) * 9, b.y + (i % 2 ? -5 : 5));
        slappBonus(b.x, b.y, '+');
        s.boss = null;
        s.handelser.push('pang');
      }
    }

    function siktaSkott(x, y, fart) {
      const dx = s.spelare.x - x;
      const dy = s.spelare.y - y;
      const l = Math.hypot(dx, dy) || 1;
      s.fskott.push({ x, y, vx: (dx / l) * fart, vy: (dy / l) * fart });
    }

    function traffad() {
      s.liv--;
      s.dubbel = false;
      s.fskott = [];
      explosion(s.spelare.x, s.spelare.y);
      s.handelser.push('traffad');
      if (s.liv <= 0) {
        s.slut = true;
        s.handelser.push('slut');
        return;
      }
      s.oskadlig = 150;
      s.spelare.x = W / 2;
      s.spelare.y = H - 24;
    }

    function mot(e, x, y, fart) {
      const dx = x - e.x;
      const dy = y - e.y;
      const l = Math.hypot(dx, dy);
      if (l <= fart) { e.x = x; e.y = y; return true; }
      e.x += (dx / l) * fart;
      e.y += (dy / l) * fart;
      return false;
    }

    s.starta = function () {
      s.spelare.x = W / 2;
      s.spelare.y = H - 24;
      s.liv = 3;
      s.bomber = 2;
      s.dubbel = false;
      s.oskadlig = 0;
      s.poang = 0;
      s.vag = 0;
      s.fiender = [];
      s.skott = [];
      s.fskott = [];
      s.bonusar = [];
      s.explosioner = [];
      s.boss = null;
      s.vagTid = 60;
      s.kylning = 0;
      s.blixt = 0;
      s.tid = 0;
      s.slut = false;
      s.handelser = [];
    };

    s.bomb = function () {
      if (s.bomber <= 0 || s.slut || s.vagTid > 0) return false;
      s.bomber--;
      s.fskott = [];
      s.blixt = 20;
      s.handelser.push('bomb');
      for (const e of s.fiender.slice()) skada(e, 3);
      if (s.boss) skadaBoss(8);
      return true;
    };

    // inmatning: { dx, dy (-1|0|1), skjut: bool, malX, malY (fingret, eller null) }
    s.tick = function (inmatning) {
      const inp = inmatning || {};
      if (s.slut) return;
      s.tid++;
      if (s.blixt > 0) s.blixt--;
      if (s.oskadlig > 0) s.oskadlig--;

      // Spelaren
      const p = s.spelare;
      if (typeof inp.malX === 'number') {
        p.x += Math.max(-4, Math.min(4, inp.malX - p.x));
        p.y += Math.max(-4, Math.min(4, inp.malY - p.y));
      } else {
        p.x += (inp.dx || 0) * 2.2;
        p.y += (inp.dy || 0) * 2.2;
      }
      p.x = Math.max(8, Math.min(W - 8, p.x));
      p.y = Math.max(H * 0.45, Math.min(H - 10, p.y));

      // Egna skott
      if (s.kylning > 0) s.kylning--;
      if (inp.skjut && s.kylning === 0 && s.skott.length < 8 && s.vagTid === 0) {
        if (s.dubbel) {
          s.skott.push({ x: p.x - 4, y: p.y - 8 }, { x: p.x + 4, y: p.y - 8 });
        } else {
          s.skott.push({ x: p.x, y: p.y - 9 });
        }
        s.kylning = 9;
        s.handelser.push('skott');
      }
      for (const sk of s.skott) sk.y -= 5;
      s.skott = s.skott.filter((sk) => sk.y > -6);

      // Explosioner och bonusar
      for (const ex of s.explosioner) ex.t++;
      s.explosioner = s.explosioner.filter((ex) => ex.t < 20);
      for (const b of s.bonusar.slice()) {
        b.y += 0.8;
        if (Math.abs(b.x - p.x) < 11 && Math.abs(b.y - p.y) < 10) {
          s.bonusar.splice(s.bonusar.indexOf(b), 1);
          if (b.typ === 'D') s.dubbel = true;
          else if (b.typ === 'B') s.bomber = Math.min(3, s.bomber + 1);
          else if (b.typ === '+') s.liv = Math.min(5, s.liv + 1);
          s.handelser.push('bonus');
        } else if (b.y > H + 8) {
          s.bonusar.splice(s.bonusar.indexOf(b), 1);
        }
      }

      // Paus mellan vågor
      if (s.vagTid > 0) {
        if (--s.vagTid === 0) nyVag();
        return;
      }

      // Fiender
      const sv = sving();
      const skjutChans = 1 / Math.max(90, 240 - s.vag * 12);
      for (const e of s.fiender) {
        const malX = e.slotX + sv;
        if (e.lage === 'in') {
          if (e.fordrojning > 0) { e.fordrojning--; continue; }
          if (mot(e, malX, e.slotY, 3)) e.lage = 'form';
        } else if (e.lage === 'form') {
          e.x = malX;
          e.y = e.slotY;
          if (e.typ === 'r' && slump() < skjutChans) siktaSkott(e.x, e.y + 6, 1.6 + s.vag * 0.03);
        } else if (e.lage === 'dyk') {
          e.t++;
          e.vx = Math.max(-1.3, Math.min(1.3, e.vx + (p.x - e.x) * 0.004));
          e.x += e.vx + Math.sin(e.t / 10) * 0.8;
          e.y += e.vy;
          if (e.y > H + 12) { e.y = -12; e.lage = 'tillbaka'; }
        } else if (e.lage === 'tillbaka') {
          if (mot(e, malX, e.slotY, 2.5)) e.lage = 'form';
        }
      }

      // Någon dyker då och då.
      if (--s.dykTimer <= 0) {
        s.dykTimer = Math.max(40, 130 - s.vag * 8);
        const kandidater = s.fiender.filter((e) => e.lage === 'form' && (e.typ === 'd' || (e.typ === 's' && s.vag >= 3)));
        if (kandidater.length) {
          const e = kandidater[Math.floor(slump() * kandidater.length)];
          e.lage = 'dyk';
          e.t = 0;
          e.vx = 0;
          e.vy = Math.min(2.6, 1.3 + s.vag * 0.06);
        }
      }

      // Bossen
      const b = s.boss;
      if (b) {
        b.t++;
        if (b.y < b.malY) {
          b.y += 0.6;
        } else {
          b.x += b.riktning * (0.7 + b.cykel * 0.1);
          if (b.x < BOSS.w / 2 + 4 || b.x > W - BOSS.w / 2 - 4) b.riktning = -b.riktning;
          if (b.t % 70 === 0) {
            for (const v of [-0.35, 0, 0.35]) s.fskott.push({ x: b.x, y: b.y + 12, vx: Math.sin(v) * 1.8, vy: Math.cos(v) * 1.8 });
            s.handelser.push('fskott');
          }
          if (b.t % 140 === 35) siktaSkott(b.x, b.y + 12, 2);
        }
      }

      // Fiendeskott
      for (const f of s.fskott) { f.x += f.vx; f.y += f.vy; }
      s.fskott = s.fskott.filter((f) => f.y < H + 6 && f.y > -6 && f.x > -6 && f.x < W + 6);

      // Våra skott träffar
      for (const sk of s.skott.slice()) {
        const e = s.fiender.find((f) => Math.abs(f.x - sk.x) < TYPER[f.typ].w / 2 + 1 && Math.abs(f.y - sk.y) < TYPER[f.typ].h / 2 + 3);
        if (e) {
          s.skott.splice(s.skott.indexOf(sk), 1);
          skada(e, 1);
          continue;
        }
        if (s.boss && Math.abs(s.boss.x - sk.x) < BOSS.w / 2 && Math.abs(s.boss.y - sk.y) < BOSS.h / 2 + 3) {
          s.skott.splice(s.skott.indexOf(sk), 1);
          skadaBoss(1);
        }
      }

      // Spelaren träffas
      if (s.oskadlig === 0) {
        const skott = s.fskott.find((f) => Math.abs(f.x - p.x) < 4 && Math.abs(f.y - p.y) < 5);
        const krock = s.fiender.find((e) => e.lage === 'dyk' && Math.abs(e.x - p.x) < 10 && Math.abs(e.y - p.y) < 10);
        const bossKrock = s.boss && Math.abs(s.boss.x - p.x) < BOSS.w / 2 + 4 && Math.abs(s.boss.y - p.y) < BOSS.h / 2 + 4;
        if (krock) doda(krock);
        if (skott || krock || bossKrock) traffad();
      }

      if (!s.slut && !s.boss && s.fiender.length === 0) {
        s.poang += 100 * s.vag;
        s.vagTid = 90;
        s.handelser.push('klar');
      }
    };

    s.tomHandelser = function () {
      const h = s.handelser;
      s.handelser = [];
      return h;
    };

    return s;
  }

  root.Stjarnjakt = { skapa, W, H, TYPER, BOSS };
})(typeof window !== 'undefined' ? window : globalThis);
