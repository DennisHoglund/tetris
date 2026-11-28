// Tegelkross-motorn: ren logik utan DOM. Världen är 180 × 260 enheter, 60 tick per sekund.
(function (root) {
  'use strict';

  const W = 180;
  const H = 260;
  const KOL = 11;
  const MARG = 4;
  const GLAPP = 1;
  const TH = 7;
  const TOPP = 16;
  const TB = (W - 2 * MARG - (KOL - 1) * GLAPP) / KOL;
  const PADDEL_Y = H - 16;
  const PADDEL_H = 5;
  const PADDEL_W = 28;
  const LANG_W = 42;
  const BOLL = 2; // halva bollens storlek

  // v = vit (10 p), r = rutig (20 p), h = hård, två träffar (50 p), x = stål, går inte sönder.
  const BANOR = [
    ['hhhhhhhhhhh', 'rrrrrrrrrrr', 'rrrrrrrrrrr', 'vvvvvvvvvvv', 'vvvvvvvvvvv'],
    ['x.hhhhhhh.x', '.rrrrrrrrr.', '..rrrrrrr..', '...vvvvv...', '....vvv....', '.....v.....'],
    ['xhhhhhhhhhx', 'hhh.hhhhhhh', 'rrrrr..rrrr', 'rr.rrrrrr.r', 'vvvv.vvvvvv', 'v.vvvvvv.vv', '..vvvxvvv..'],
    ['h.h.h.h.h.h', '.r.r.r.r.r.', 'v.v.v.v.v.v', '.x.......x.', 'r.r.r.r.r.r', '.v.v.v.v.v.'],
    ['vvvvvvvvvvv', 'v.........v', 'v.hhhhhhh.v', 'v.h.....h.v', 'v.h.rrr.h.v', 'v.h.....h.v', 'v.hhhhhhh.v', 'v.........v', 'vvvvvvvvvvv']
  ];
  const POANG = { v: 10, r: 20, h: 50 };

  function skapa(alternativ) {
    const opt = alternativ || {};
    const slump = opt.slump || Math.random;

    const s = {
      W, H,
      bana: 0,
      tegel: [],
      paddel: { x: W / 2, y: PADDEL_Y, w: PADDEL_W, h: PADDEL_H },
      boll: { x: W / 2, y: PADDEL_Y - BOLL, vx: 0, vy: 0, fast: true },
      liv: 3,
      poang: 0,
      bonusar: [],
      lang: 0,
      sakta: 0,
      traffar: 0,
      klarTid: 0,
      slut: false,
      handelser: []
    };

    function byggBana(i) {
      const m = BANOR[i % BANOR.length];
      s.tegel = [];
      m.forEach((rad, r) => {
        rad.split('').forEach((c, k) => {
          if (c === '.') return;
          s.tegel.push({ x: MARG + k * (TB + GLAPP), y: TOPP + r * (TH + GLAPP), w: TB, h: TH, typ: c, liv: c === 'h' ? 2 : 1 });
        });
      });
    }

    function fart() {
      const bas = Math.min(3.2, 1.7 + 0.15 * s.bana + Math.min(0.6, s.traffar * 0.01));
      return s.sakta > 0 ? bas * 0.65 : bas;
    }

    function placeraFast() {
      s.boll.x = s.paddel.x;
      s.boll.y = s.paddel.y - BOLL - 0.5;
    }

    function fastBoll() {
      s.boll.fast = true;
      s.boll.vx = 0;
      s.boll.vy = 0;
      placeraFast();
    }

    function aterstallPaddel() {
      s.bonusar = [];
      s.lang = 0;
      s.sakta = 0;
      s.paddel.w = PADDEL_W;
    }

    function overlapp(t, x, y) {
      return x + BOLL > t.x && x - BOLL < t.x + t.w && y + BOLL > t.y && y - BOLL < t.y + t.h;
    }

    function traffa(t) {
      if (t.typ === 'x') { s.handelser.push('stal'); return; }
      t.liv--;
      if (t.liv > 0) { s.poang += 5; s.handelser.push('hard'); return; }
      s.tegel.splice(s.tegel.indexOf(t), 1);
      s.poang += POANG[t.typ];
      s.handelser.push('tegel');
      const r = slump();
      if (r < 0.12) {
        const typ = r < 0.012 ? '+' : r < 0.066 ? 'L' : 'S';
        s.bonusar.push({ typ, x: t.x + t.w / 2, y: t.y + t.h / 2 });
      }
    }

    function tillampa(typ) {
      if (typ === 'L') { s.lang = 900; s.paddel.w = LANG_W; }
      else if (typ === 'S') s.sakta = 600;
      else if (typ === '+') s.liv = Math.min(5, s.liv + 1);
      s.handelser.push('bonus');
    }

    function miss() {
      s.liv--;
      s.handelser.push('miss');
      aterstallPaddel();
      if (s.liv <= 0) {
        s.slut = true;
        s.handelser.push('slut');
      } else {
        fastBoll();
      }
    }

    s.starta = function () {
      s.bana = 0;
      s.liv = 3;
      s.poang = 0;
      s.traffar = 0;
      s.klarTid = 0;
      s.slut = false;
      s.handelser = [];
      s.paddel.x = W / 2;
      aterstallPaddel();
      byggBana(0);
      fastBoll();
    };

    s.skjut = function () {
      if (!s.boll.fast || s.slut || s.klarTid > 0) return false;
      const v = (slump() - 0.5) * 0.6;
      const f = fart();
      s.boll.vx = f * Math.sin(v);
      s.boll.vy = -f * Math.cos(v);
      s.boll.fast = false;
      return true;
    };

    // inmatning: { riktning: -1|0|1, snabb: bool, malX: tal eller null (fingret) }
    s.tick = function (inmatning) {
      const inp = inmatning || {};
      if (s.slut) return;
      if (s.klarTid > 0) {
        s.klarTid--;
        if (s.klarTid === 0) {
          s.bana++;
          byggBana(s.bana);
          aterstallPaddel();
          fastBoll();
        }
        return;
      }

      const p = s.paddel;
      if (s.lang > 0 && --s.lang === 0) p.w = PADDEL_W;
      if (s.sakta > 0) s.sakta--;
      if (typeof inp.malX === 'number') {
        p.x += Math.max(-8, Math.min(8, inp.malX - p.x));
      } else if (inp.riktning) {
        p.x += inp.riktning * (inp.snabb ? 4.5 : 2.8);
      }
      p.x = Math.max(p.w / 2, Math.min(W - p.w / 2, p.x));

      for (const b of s.bonusar.slice()) {
        b.y += 0.9;
        if (b.y + 3 >= p.y && b.y - 3 <= p.y + p.h && Math.abs(b.x - p.x) <= p.w / 2 + 3) {
          s.bonusar.splice(s.bonusar.indexOf(b), 1);
          tillampa(b.typ);
        } else if (b.y > H + 5) {
          s.bonusar.splice(s.bonusar.indexOf(b), 1);
        }
      }

      const b = s.boll;
      if (b.fast) { placeraFast(); return; }

      // Håll farten och undvik nästan vågräta studsar.
      const f = fart();
      const len = Math.hypot(b.vx, b.vy) || 1;
      b.vx = (b.vx / len) * f;
      b.vy = (b.vy / len) * f;
      if (Math.abs(b.vy) < f * 0.35) {
        b.vy = (b.vy < 0 ? -1 : 1) * f * 0.35;
        b.vx = (b.vx < 0 ? -1 : 1) * Math.sqrt(f * f - b.vy * b.vy);
      }

      const n = Math.ceil(f / 1.5);
      for (let i = 0; i < n; i++) {
        const dx = b.vx / n;
        const dy = b.vy / n;

        b.x += dx;
        if (b.x < BOLL) { b.x = BOLL; b.vx = Math.abs(b.vx); s.handelser.push('vagg'); }
        else if (b.x > W - BOLL) { b.x = W - BOLL; b.vx = -Math.abs(b.vx); s.handelser.push('vagg'); }
        let t = s.tegel.find((tt) => overlapp(tt, b.x, b.y));
        if (t) { b.x -= dx; b.vx = -b.vx; traffa(t); }

        b.y += dy;
        if (b.y < BOLL) { b.y = BOLL; b.vy = Math.abs(b.vy); s.handelser.push('vagg'); }
        t = s.tegel.find((tt) => overlapp(tt, b.x, b.y));
        if (t) { b.y -= dy; b.vy = -b.vy; traffa(t); }

        // Paddeln: vinkeln beror på var bollen träffar.
        if (b.vy > 0 && b.y + BOLL >= p.y && b.y - BOLL <= p.y + p.h && Math.abs(b.x - p.x) <= p.w / 2 + BOLL) {
          const off = Math.max(-1, Math.min(1, (b.x - p.x) / (p.w / 2)));
          const v = off * 1.05;
          s.traffar++;
          const ff = fart();
          b.vx = ff * Math.sin(v);
          b.vy = -ff * Math.cos(v);
          b.y = p.y - BOLL;
          s.handelser.push('studs');
          break;
        }

        if (b.y > H + 6) { miss(); return; }
      }

      if (!s.tegel.some((tt) => tt.typ !== 'x')) {
        s.poang += 500;
        s.klarTid = 90;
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

  root.Tegelkross = { skapa, W, H, BANOR, PADDEL_W, LANG_W };
})(typeof window !== 'undefined' ? window : globalThis);
