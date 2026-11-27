// Spelmotorn: ren logik utan DOM. Körs i fast takt, 60 tick per sekund (som NES).
(function (root) {
  'use strict';

  const BREDD = 10;
  const HOJD = 20;

  // NES-ordningen. Startlägena följer NES: T pekar nedåt, J och L med kroken nedåt.
  const BITAR = ['T', 'J', 'Z', 'O', 'S', 'L', 'I'];
  const FORMER = {
    T: [[0, 0, 0], [1, 1, 1], [0, 1, 0]],
    J: [[0, 0, 0], [1, 1, 1], [0, 0, 1]],
    Z: [[0, 0, 0], [1, 1, 0], [0, 1, 1]],
    O: [[1, 1], [1, 1]],
    S: [[0, 0, 0], [0, 1, 1], [1, 1, 0]],
    L: [[0, 0, 0], [1, 1, 1], [1, 0, 0]],
    I: [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]]
  };

  // Poäng per antal rader, gånger (nivå + 1).
  const RADPOANG = [0, 40, 100, 300, 1200];

  // Antal tick per rutsteg för varje nivå (NTSC NES).
  function tickPerSteg(niva) {
    const tabell = [48, 43, 38, 33, 28, 23, 18, 13, 8, 6];
    if (niva < 10) return tabell[niva];
    if (niva <= 12) return 5;
    if (niva <= 15) return 4;
    if (niva <= 18) return 3;
    if (niva <= 28) return 2;
    return 1;
  }

  // Rader som krävs innan första nivåhöjningen (NES-regeln).
  function forstaNivahojning(start) {
    return Math.min(start * 10 + 10, Math.max(100, start * 10 - 50));
  }

  function nivaFor(start, rader) {
    const forsta = forstaNivahojning(start);
    if (rader < forsta) return start;
    return start + 1 + Math.floor((rader - forsta) / 10);
  }

  function roteraMedurs(m) {
    const n = m.length;
    const ut = [];
    for (let y = 0; y < n; y++) {
      ut.push([]);
      for (let x = 0; x < n; x++) ut[y].push(m[n - 1 - x][y]);
    }
    return ut;
  }

  // Lägen per bit. I, S och Z har bara två lägen i NES, O har ett.
  const LAGEN = {};
  for (const typ of BITAR) {
    const lagen = [FORMER[typ]];
    const antal = typ === 'O' ? 1 : (typ === 'I' || typ === 'S' || typ === 'Z') ? 2 : 4;
    while (lagen.length < antal) lagen.push(roteraMedurs(lagen[lagen.length - 1]));
    LAGEN[typ] = lagen;
  }

  const RENSNINGSTID = 20; // tick som fulla rader blinkar innan de försvinner

  function skapa(alternativ) {
    const opt = alternativ || {};
    const slump = opt.slump || Math.random;
    let forra = null;

    // NES-slump: slå en gång till om det blir samma bit som förra gången.
    function nyBit() {
      let i = Math.floor(slump() * 8);
      if (i >= 7 || BITAR[i] === forra) i = Math.floor(slump() * 7);
      forra = BITAR[i];
      return forra;
    }

    const spel = {
      bredd: BREDD,
      hojd: HOJD,
      plan: [],
      bit: null,
      nasta: null,
      poang: 0,
      rader: 0,
      startniva: 0,
      niva: 0,
      slut: false,
      paus: false,
      rensar: null, // { rader: [...], tid }
      mjukfall: false,
      handelser: [],
      raknare: 0
    };

    function tomPlan() {
      const p = [];
      for (let y = 0; y < HOJD; y++) p.push(new Array(BREDD).fill(null));
      return p;
    }

    function form(bit) {
      return LAGEN[bit.typ][bit.lage];
    }

    function passar(typ, lage, x, y) {
      const m = LAGEN[typ][lage];
      for (let r = 0; r < m.length; r++) {
        for (let k = 0; k < m.length; k++) {
          if (!m[r][k]) continue;
          const px = x + k;
          const py = y + r;
          if (px < 0 || px >= BREDD || py >= HOJD) return false;
          if (py >= 0 && spel.plan[py][px]) return false;
        }
      }
      return true;
    }

    function placeraNy() {
      const typ = spel.nasta;
      spel.nasta = nyBit();
      const storlek = LAGEN[typ][0].length;
      const x = storlek === 4 ? 3 : 4;
      const y = typ === 'O' ? 0 : -1;
      spel.bit = { typ, lage: 0, x, y };
      spel.raknare = 0;
      if (!passar(typ, 0, x, y)) {
        spel.slut = true;
        spel.handelser.push('slut');
      }
    }

    function las() {
      const m = form(spel.bit);
      let utanfor = false;
      for (let r = 0; r < m.length; r++) {
        for (let k = 0; k < m.length; k++) {
          if (!m[r][k]) continue;
          const py = spel.bit.y + r;
          if (py < 0) { utanfor = true; continue; }
          spel.plan[py][spel.bit.x + k] = spel.bit.typ;
        }
      }
      spel.bit = null;
      spel.handelser.push('last');
      if (utanfor) {
        spel.slut = true;
        spel.handelser.push('slut');
        return;
      }
      const fulla = [];
      for (let y = 0; y < HOJD; y++) {
        if (spel.plan[y].every(Boolean)) fulla.push(y);
      }
      if (fulla.length) {
        spel.rensar = { rader: fulla, tid: RENSNINGSTID };
        spel.poang += RADPOANG[fulla.length] * (spel.niva + 1);
        spel.handelser.push('rader:' + fulla.length);
      } else {
        placeraNy();
      }
    }

    function avslutaRensning() {
      const rader = spel.rensar.rader;
      spel.plan = spel.plan.filter((_, y) => !rader.includes(y));
      while (spel.plan.length < HOJD) spel.plan.unshift(new Array(BREDD).fill(null));
      spel.rensar = null;
      spel.rader += rader.length;
      const ny = nivaFor(spel.startniva, spel.rader);
      if (ny !== spel.niva) {
        spel.niva = ny;
        spel.handelser.push('niva');
      }
      placeraNy();
    }

    function steg(mjukt) {
      const b = spel.bit;
      if (passar(b.typ, b.lage, b.x, b.y + 1)) {
        b.y++;
        if (mjukt) spel.poang += 1;
        return true;
      }
      las();
      return false;
    }

    spel.starta = function (startniva) {
      spel.plan = tomPlan();
      spel.poang = 0;
      spel.rader = 0;
      spel.startniva = startniva || 0;
      spel.niva = spel.startniva;
      spel.slut = false;
      spel.paus = false;
      spel.rensar = null;
      spel.mjukfall = false;
      spel.handelser = [];
      forra = null;
      spel.nasta = nyBit();
      placeraNy();
    };

    spel.tick = function () {
      if (spel.slut || spel.paus) return;
      if (spel.rensar) {
        spel.rensar.tid--;
        if (spel.rensar.tid <= 0) avslutaRensning();
        return;
      }
      if (!spel.bit) return;
      spel.raknare++;
      const grans = spel.mjukfall ? Math.min(2, tickPerSteg(spel.niva)) : tickPerSteg(spel.niva);
      if (spel.raknare >= grans) {
        spel.raknare = 0;
        steg(spel.mjukfall);
      }
    };

    spel.flytta = function (dx) {
      const b = spel.bit;
      if (!b || spel.slut || spel.paus) return false;
      if (passar(b.typ, b.lage, b.x + dx, b.y)) {
        b.x += dx;
        return true;
      }
      return false;
    };

    // riktning 1 = medurs (A), -1 = moturs (B). Inga väggsparkar, som i NES.
    spel.rotera = function (riktning) {
      const b = spel.bit;
      if (!b || spel.slut || spel.paus) return false;
      const antal = LAGEN[b.typ].length;
      if (antal === 1) return false;
      const lage = (b.lage + riktning + antal) % antal;
      if (passar(b.typ, lage, b.x, b.y)) {
        b.lage = lage;
        return true;
      }
      return false;
    };

    spel.hardfall = function () {
      const b = spel.bit;
      if (!b || spel.slut || spel.paus) return 0;
      let celler = 0;
      while (passar(b.typ, b.lage, b.x, b.y + 1)) {
        b.y++;
        celler++;
      }
      spel.poang += celler * 2;
      las();
      return celler;
    };

    // Cellerna för den fallande biten, för rendering.
    spel.bitceller = function () {
      const b = spel.bit;
      if (!b) return [];
      const m = form(b);
      const ut = [];
      for (let r = 0; r < m.length; r++) {
        for (let k = 0; k < m.length; k++) {
          if (m[r][k]) ut.push({ x: b.x + k, y: b.y + r, typ: b.typ });
        }
      }
      return ut;
    };

    spel.tomHandelser = function () {
      const h = spel.handelser;
      spel.handelser = [];
      return h;
    };

    return spel;
  }

  root.Tetris = {
    skapa,
    tickPerSteg,
    nivaFor,
    forstaNivahojning,
    LAGEN,
    BITAR,
    RADPOANG,
    BREDD,
    HOJD
  };
})(typeof window !== 'undefined' ? window : globalThis);
