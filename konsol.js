// Pixelboy: konsolskalet. LCD-canvas, kontroller, spelloop, uppstart, kassettmeny och paus.
// Spel (kassetter) registrerar sig med Pixelboy.registrera({ id, namn, ikon, skapa(api) }).
(function () {
  'use strict';

  const $ = (s) => document.querySelector(s);

  function las(k, std) {
    try { const v = localStorage.getItem(k); return v === null ? std : JSON.parse(v); } catch (e) { return std; }
  }
  function spara(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* privat läge */ }
  }

  // Data från tiden när appen bara var Tetris.
  function migrera() {
    try {
      const flytta = { 'tetris.topp': 'pixelboy.tetris.topp', 'tetris.niva': 'pixelboy.tetris.niva' };
      for (const [gammal, ny] of Object.entries(flytta)) {
        const v = localStorage.getItem(gammal);
        if (v !== null && localStorage.getItem(ny) === null) localStorage.setItem(ny, v);
        localStorage.removeItem(gammal);
      }
      localStorage.removeItem('tetris.palett');
    } catch (e) { /* ignorera */ }
  }

  // Fyra nyanser per palett: bakgrund, ljus, mellan, mörk (text och kanter).
  const PALETTER = [
    { namn: 'GRÖN', bg: '#9bbc0f', ljus: '#8bac0f', mellan: '#306230', mork: '#0f380f' },
    { namn: 'GRÅ', bg: '#c5cbb0', ljus: '#8b956d', mellan: '#4d533c', mork: '#1f1f1f' },
    { namn: 'NATT', bg: '#000000', ljus: '#0058f8', mellan: '#3cbcfc', mork: '#fcfcfc' }
  ];

  // ---- Ritverktyg som alla kassetter delar ----
  const G = {
    text(g, s, x, y, storlek, farg, just) {
      g.font = storlek + "px 'Press Start 2P', monospace";
      g.fillStyle = farg;
      g.textAlign = just || 'left';
      g.textBaseline = 'top';
      g.fillText(s, Math.round(x), Math.round(y));
    },
    ruta(g, x, y, w, h, farg, tjock) {
      const t = tjock || 2;
      g.fillStyle = farg;
      g.fillRect(x, y, w, t);
      g.fillRect(x, y + h - t, w, t);
      g.fillRect(x, y, t, h);
      g.fillRect(x + w - t, y, t, h);
    },
    block(g, x, y, s, fyll, kant, ring) {
      const r = Math.max(1, Math.round(s / 10));
      g.fillStyle = ring;
      g.fillRect(x, y, s, s);
      g.fillStyle = kant;
      g.fillRect(x + r, y + r, s - 2 * r, s - 2 * r);
      g.fillStyle = fyll;
      g.fillRect(x + 2 * r, y + 2 * r, s - 4 * r, s - 4 * r);
    },
    pil(g, x, y, s, farg) {
      g.fillStyle = farg;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + s * 0.8, y + s / 2);
      g.lineTo(x, y + s);
      g.closePath();
      g.fill();
    },
    blink(tid, period) {
      return Math.floor(tid / (period || 36)) % 2 === 0;
    },
    pad(n, l) {
      return String(n).padStart(l || 6, '0');
    },
    topplista(g, lista, x, y, w, f) {
      G.ruta(g, x, y, w, 76, f.mork, 2);
      G.text(g, 'TOPPLISTA', x + 10, y + 10, 8, f.mork);
      for (let i = 0; i < 3; i++) {
        const r = lista[i];
        G.text(g, (i + 1) + ' ' + (r ? r.namn : '---'), x + 10, y + 28 + i * 15, 8, f.mork);
        G.text(g, G.pad(r ? r.poang : 0), x + w - 10, y + 28 + i * 15, 8, f.mork, 'right');
      }
      return 76;
    }
  };

  // ---- Namninmatning med pilarna, som i arkadspelen ----
  const BOKSTAVER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZÅÄÖ-';
  function Namnruta(start) {
    this.b = (start || 'AAA').padEnd(3, 'A').slice(0, 3).split('').map((c) => Math.max(0, BOKSTAVER.indexOf(c)));
    this.pos = 0;
    this.klar = false;
  }
  Namnruta.prototype.knapp = function (t) {
    const n = BOKSTAVER.length;
    if (t === 'upp') this.b[this.pos] = (this.b[this.pos] + 1) % n;
    else if (t === 'ner') this.b[this.pos] = (this.b[this.pos] - 1 + n) % n;
    else if (t === 'hoger') this.pos = Math.min(2, this.pos + 1);
    else if (t === 'vanster' || t === 'b') this.pos = Math.max(0, this.pos - 1);
    else if (t === 'a') { if (this.pos < 2) this.pos++; else this.klar = true; }
    else if (t === 'start') this.klar = true;
    else return false;
    return true;
  };
  Namnruta.prototype.namn = function () {
    return this.b.map((i) => BOKSTAVER[i]).join('');
  };
  Namnruta.prototype.rita = function (g, cx, y, f, tid) {
    const s = 24;
    const x0 = cx - (3 * s + 12) / 2;
    for (let i = 0; i < 3; i++) {
      const x = x0 + i * (s + 6);
      G.ruta(g, x, y, s, s + 4, f.mork, 2);
      G.text(g, BOKSTAVER[this.b[i]], x + s / 2 + 1, y + 8, 12, f.mork, 'center');
      if (i === this.pos && G.blink(tid, 16)) {
        g.fillStyle = f.mork;
        g.fillRect(x + 4, y + s + 8, s - 8, 3);
      }
    }
    return s + 12;
  };

  function topplista(id) {
    const k = 'pixelboy.' + id + '.topp';
    return {
      lista: () => las(k, []),
      basta() { const l = las(k, []); return l[0] ? l[0].poang : 0; },
      kvalificerar(p) { const l = las(k, []); return p > 0 && (l.length < 3 || p > l[l.length - 1].poang); },
      lagg(namn, poang, extra) {
        const l = las(k, []);
        l.push(Object.assign({ namn, poang }, extra || {}));
        l.sort((a, b) => b.poang - a.poang);
        spara(k, l.slice(0, 3));
        spara('pixelboy.namn', namn);
      }
    };
  }

  // ---- Tillstånd ----
  const kassetter = [];
  const instanser = {};
  let lage = 'uppstart'; // uppstart | meny | spel | paus
  let aktiv = null;
  let aktivId = null;
  let palett = 0;
  let vald = 0;
  let pausVal = 0;
  let tid = 0;
  let uppTid = 0;
  let uppUt = 0;
  let ytor = [];
  const nedtryckta = new Set();

  const Ljud = window.Ljud;
  const Musik = window.Musik;

  function registrera(k) {
    kassetter.push(k);
  }

  function api(k) {
    return {
      farger: () => PALETTER[palett],
      ljud: Ljud,
      musik: Musik,
      G,
      Namnruta,
      topplista: topplista(k.id),
      las: (n, std) => las('pixelboy.' + k.id + '.' + n, std),
      spara: (n, v) => spara('pixelboy.' + k.id + '.' + n, v),
      senasteNamn: () => las('pixelboy.namn', 'AAA'),
      pausa,
      tillMeny
    };
  }

  function sattTitel(t) {
    $('#titel').textContent = t;
  }

  function startaKassett(id) {
    const k = kassetter.find((x) => x.id === id);
    if (!k) return;
    if (!instanser[id]) instanser[id] = k.skapa(api(k));
    aktiv = instanser[id];
    aktivId = id;
    Ljud.musik(null);
    lage = 'spel';
    nedtryckta.clear();
    sattTitel(k.namn);
    aktiv.starta();
  }

  function tillMeny() {
    if (aktiv && aktiv.lamna) aktiv.lamna();
    aktiv = null;
    aktivId = null;
    lage = 'meny';
    sattTitel('PIXELBOY');
    Ljud.musik(Musik.meny);
  }

  function pausa() {
    if (lage !== 'spel') return;
    lage = 'paus';
    pausVal = 0;
    if (aktiv.pausad) aktiv.pausad();
    Ljud.pausa();
    Ljud.sfx('paus');
  }

  function fortsatt() {
    if (lage !== 'paus') return;
    lage = 'spel';
    nedtryckta.clear();
    Ljud.sfx('paus');
    Ljud.fortsatt();
  }

  function bytPalett() {
    palett = (palett + 1) % PALETTER.length;
    spara('pixelboy.palett', palett);
    document.body.style.setProperty('--lcd', PALETTER[palett].bg);
  }

  // ---- Inmatning ----
  function uppstartTryck() {
    if (uppUt > 0) return;
    if (uppTid < 100) { uppTid = 100; return; }
    Ljud.sfx('uppstart');
    uppUt = 50;
  }

  function menyVal(i) {
    vald = (i + kassetter.length) % kassetter.length;
    spara('pixelboy.vald', vald);
  }

  function tryck(t) {
    if (nedtryckta.has(t)) return;
    nedtryckta.add(t);
    if (t === 'select') { bytPalett(); return; }

    if (lage === 'uppstart') { uppstartTryck(); return; }
    if (lage === 'meny') {
      if (t === 'upp' || t === 'vanster') { menyVal(vald - 1); Ljud.sfx('meny'); }
      else if (t === 'ner' || t === 'hoger') { menyVal(vald + 1); Ljud.sfx('meny'); }
      else if (t === 'a' || t === 'start') { Ljud.sfx('valj'); startaKassett(kassetter[vald].id); }
      return;
    }
    if (lage === 'paus') {
      if (t === 'upp' || t === 'ner') { pausVal = 1 - pausVal; Ljud.sfx('meny'); }
      else if (t === 'a' || t === 'start') { if (pausVal === 0) fortsatt(); else tillMeny(); }
      else if (t === 'b') fortsatt();
      return;
    }
    if (lage === 'spel') aktiv.knapp(t, true);
  }

  function slapp(t) {
    nedtryckta.delete(t);
    if (lage === 'spel') aktiv.knapp(t, false);
  }

  function pekaNer(x, y) {
    if (lage === 'uppstart') { uppstartTryck(); return; }
    if (lage === 'meny' || lage === 'paus') {
      const yta = ytor.find((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
      if (yta) yta.fn();
      return;
    }
    if (lage === 'spel' && aktiv.peka) aktiv.peka('ner', x, y);
  }

  // ---- Rendering ----
  const canvas = $('#lcd');
  const g = canvas.getContext('2d');
  let W = 300;
  let H = 400;
  let dpr = 1;

  function anpassa() {
    const ruta = canvas.parentElement.getBoundingClientRect();
    W = Math.max(160, Math.floor(ruta.width));
    H = Math.max(200, Math.floor(ruta.height));
    dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
  }

  function ritaUppstart(f) {
    const p = Math.min(1, uppTid / 90);
    const e = 1 - Math.pow(1 - p, 3);
    const mitt = Math.floor(H * 0.36);
    const y = Math.round(-90 + (mitt + 90) * e);
    const c = 12;
    for (let i = 0; i < 4; i++) {
      g.fillStyle = i % 2 ? f.mellan : f.mork;
      g.fillRect(W / 2 - 2 * (c + 3) + i * (c + 3) + 1, y, c, c);
    }
    const fs = Math.min(30, Math.floor((W - 24) / 8));
    G.text(g, 'PIXELBOY', W / 2 + 3, y + c + 16 + 3, fs, f.mellan, 'center');
    G.text(g, 'PIXELBOY', W / 2, y + c + 16, fs, f.mork, 'center');
    G.text(g, 'FICKKONSOL', W / 2, y + c + 16 + fs + 14, 7, f.mork, 'center');
    if (uppTid >= 100 && uppUt === 0 && G.blink(tid, 40)) {
      G.text(g, 'TRYCK FÖR ATT', W / 2, H * 0.68, 8, f.mork, 'center');
      G.text(g, 'STARTA', W / 2, H * 0.68 + 16, 8, f.mork, 'center');
    }
  }

  function ritaMeny(f) {
    ytor = [];
    G.text(g, 'VÄLJ SPEL', W / 2, 18, 12, f.mork, 'center');
    const kh = 64;
    const x = 26;
    const w = W - x - 12;
    kassetter.forEach((k, i) => {
      const y = 50 + i * (kh + 12);
      const aktivt = i === vald;
      g.fillStyle = f.mork;
      g.fillRect(x, y, w, kh);
      if (!aktivt) { g.fillStyle = f.bg; g.fillRect(x + 3, y + 3, w - 6, kh - 6); }
      // Hack i övre högra hörnet, som en kassett.
      g.fillStyle = f.bg;
      g.beginPath();
      g.moveTo(x + w - 12, y);
      g.lineTo(x + w, y);
      g.lineTo(x + w, y + 12);
      g.closePath();
      g.fill();
      const ix = x + 10;
      const iy = y + 10;
      g.fillStyle = f.bg;
      g.fillRect(ix, iy, 44, 44);
      G.ruta(g, ix, iy, 44, 44, aktivt ? f.bg : f.mork, 2);
      k.ikon(g, ix + 4, iy + 4, 36, f);
      const tf = aktivt ? f.bg : f.mork;
      G.text(g, k.namn, ix + 56, y + 18, 10, tf);
      G.text(g, 'TOP ' + G.pad(topplista(k.id).basta()), ix + 56, y + 38, 7, tf);
      if (aktivt) G.pil(g, 8, y + kh / 2 - 6, 12, f.mork);
      ytor.push({ x, y, w, h: kh, fn: () => { if (i === vald) { Ljud.sfx('valj'); startaKassett(k.id); } else { menyVal(i); Ljud.sfx('meny'); } } });
    });
    G.text(g, 'PILAR VÄLJER · A STARTAR', W / 2, H - 38, 7, f.mork, 'center');
    G.text(g, 'SELECT: FÄRG ' + PALETTER[palett].namn, W / 2, H - 20, 7, f.mork, 'center');
  }

  function ritaPaus(f) {
    g.globalAlpha = 0.85;
    g.fillStyle = f.bg;
    g.fillRect(0, 0, W, H);
    g.globalAlpha = 1;
    const bw = Math.min(W - 40, 220);
    const bh = 120;
    const bx = (W - bw) / 2;
    const by = (H - bh) / 2;
    g.fillStyle = f.bg;
    g.fillRect(bx, by, bw, bh);
    G.ruta(g, bx, by, bw, bh, f.mork, 3);
    G.text(g, 'PAUS', W / 2, by + 18, 14, f.mork, 'center');
    ytor = [];
    ['FORTSÄTT', 'MENY'].forEach((t, i) => {
      const y = by + 54 + i * 28;
      G.text(g, t, bx + 44, y, 9, f.mork);
      if (i === pausVal) G.pil(g, bx + 24, y, 10, f.mork);
      ytor.push({ x: bx, y: y - 8, w: bw, h: 26, fn: () => { pausVal = i; if (i === 0) fortsatt(); else tillMeny(); } });
    });
  }

  function rita() {
    const f = PALETTER[palett];
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = f.bg;
    g.fillRect(0, 0, W, H);
    if (lage === 'uppstart') ritaUppstart(f);
    else if (lage === 'meny') ritaMeny(f);
    else if (aktiv) {
      aktiv.rita(g, W, H);
      if (lage === 'paus') { g.setTransform(dpr, 0, 0, dpr, 0, 0); ritaPaus(f); }
    }
  }

  // ---- Spelloop: 60 tick/s ----
  const STEG = 1000 / 60;
  let forra = 0;
  let ack = 0;

  function tick() {
    tid++;
    if (lage === 'uppstart') {
      uppTid++;
      if (uppUt > 0 && --uppUt === 0) tillMeny();
    } else if (lage === 'spel') {
      aktiv.tick();
    }
  }

  function loop(nu) {
    ack += Math.min(nu - forra, 250);
    forra = nu;
    while (ack >= STEG) { ack -= STEG; tick(); }
    rita();
    requestAnimationFrame(loop);
  }

  // ---- Kontroller ----
  function kopplaKontroller() {
    for (const knapp of document.querySelectorAll('[data-tangent]')) {
      const t = knapp.dataset.tangent;
      knapp.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        Ljud.lasUpp();
        knapp.classList.add('nere');
        tryck(t);
      });
      const upp = () => { knapp.classList.remove('nere'); if (nedtryckta.has(t)) slapp(t); };
      knapp.addEventListener('pointerup', upp);
      knapp.addEventListener('pointercancel', upp);
      knapp.addEventListener('pointerleave', upp);
      knapp.addEventListener('contextmenu', (e) => e.preventDefault());
    }

    let pekar = false;
    const pos = (e) => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      Ljud.lasUpp();
      pekar = true;
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignorera */ }
      const p = pos(e);
      pekaNer(p.x, p.y);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!pekar || lage !== 'spel' || !aktiv.peka) return;
      const p = pos(e);
      aktiv.peka('drag', p.x, p.y);
    });
    const slut = (e) => {
      if (!pekar) return;
      pekar = false;
      if (lage === 'spel' && aktiv.peka) { const p = pos(e); aktiv.peka('upp', p.x, p.y); }
    };
    canvas.addEventListener('pointerup', slut);
    canvas.addEventListener('pointercancel', slut);

    $('#paus-knapp').addEventListener('click', () => {
      Ljud.lasUpp();
      if (lage === 'spel' && aktiv.spelar()) pausa();
      else if (lage === 'paus') fortsatt();
    });
    $('#ljud-knapp').addEventListener('click', () => {
      Ljud.lasUpp();
      visaLjud(Ljud.vaxla());
    });

    const TANGENTER = {
      ArrowLeft: 'vanster', ArrowRight: 'hoger', ArrowDown: 'ner', ArrowUp: 'upp', Space: 'upp',
      KeyX: 'a', KeyZ: 'b', Enter: 'start', ShiftLeft: 'select', ShiftRight: 'select'
    };
    window.addEventListener('keydown', (e) => {
      Ljud.lasUpp();
      if (e.code === 'Escape' || e.code === 'KeyP') { $('#paus-knapp').click(); return; }
      const t = TANGENTER[e.code];
      if (!t) return;
      e.preventDefault();
      if (!e.repeat) tryck(t);
    });
    window.addEventListener('keyup', (e) => {
      const t = TANGENTER[e.code];
      if (t && nedtryckta.has(t)) slapp(t);
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden && lage === 'spel' && aktiv.spelar()) pausa();
    });
  }

  function visaLjud(pa) {
    const k = $('#ljud-knapp');
    k.setAttribute('aria-pressed', String(pa));
    k.setAttribute('aria-label', pa ? 'Ljud på' : 'Ljud av');
    k.classList.toggle('tyst', !pa);
  }

  function starta() {
    migrera();
    palett = Math.min(PALETTER.length - 1, Math.max(0, las('pixelboy.palett', 0)));
    document.body.style.setProperty('--lcd', PALETTER[palett].bg);
    vald = Math.min(kassetter.length - 1, Math.max(0, las('pixelboy.vald', 0)));
    visaLjud(Ljud.pa());
    anpassa();
    if (window.ResizeObserver) new ResizeObserver(anpassa).observe(canvas.parentElement);
    else window.addEventListener('resize', anpassa);
    kopplaKontroller();
    forra = performance.now();
    requestAnimationFrame(loop);

    if ('serviceWorker' in navigator) {
      const hadeKontroll = !!navigator.serviceWorker.controller;
      navigator.serviceWorker.register('sw.js').catch(() => {});
      navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadeKontroll) location.reload(); });
    }
  }

  window.Pixelboy = {
    registrera,
    G,
    // För tester.
    test: {
      lage: () => lage,
      aktivId: () => aktivId,
      aktiv: () => aktiv,
      vald: () => vald,
      palett: () => palett,
      kassetter: () => kassetter.map((k) => k.id),
      startaKassett,
      hoppaUppstart: () => tillMeny()
    }
  };

  document.addEventListener('DOMContentLoaded', () => {
    const typsnitt = document.fonts && document.fonts.load ? document.fonts.load("10px 'Press Start 2P'") : Promise.resolve();
    Promise.race([typsnitt, new Promise((r) => setTimeout(r, 1500))]).then(starta, starta);
  });
})();
