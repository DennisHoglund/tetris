// Gränssnittet: rendering, kontroller, skärmar och sparad data.
(function () {
  'use strict';

  const T = window.Tetris;
  const $ = (id) => document.getElementById(id);

  // ---- Sparad data ----
  function las(nyckel, standard) {
    try {
      const v = localStorage.getItem(nyckel);
      return v === null ? standard : JSON.parse(v);
    } catch (e) {
      return standard;
    }
  }
  function spara(nyckel, varde) {
    try { localStorage.setItem(nyckel, JSON.stringify(varde)); } catch (e) { /* privat läge */ }
  }

  let valdNiva = las('tetris.niva', 0);
  let palett = las('tetris.palett', 'gameboy');
  let topplista = las('tetris.topp', []);

  // ---- Färger ----
  const PALETTER = {
    gameboy: {
      lcd: '#9bbc0f', kant: '#0f380f',
      bitar: {
        I: ['#0f380f', '#306230'], O: ['#0f380f', '#306230'], J: ['#0f380f', '#306230'],
        T: ['#306230', '#0f380f'], S: ['#306230', '#0f380f'],
        Z: ['#8bac0f', '#0f380f'], L: ['#8bac0f', '#0f380f']
      }
    },
    nes: {
      lcd: '#000000', kant: '#000000',
      bitar: {
        I: ['#fcfcfc', '#0058f8'], O: ['#fcfcfc', '#0058f8'], T: ['#fcfcfc', '#0058f8'],
        J: ['#0058f8', '#fcfcfc'], S: ['#0058f8', '#fcfcfc'],
        Z: ['#3cbcfc', '#fcfcfc'], L: ['#3cbcfc', '#fcfcfc']
      }
    }
  };

  // ---- Tillstånd ----
  const spel = T.skapa();
  let tillstand = 'start'; // start | spel | slut
  const nedtryckta = new Set();
  let das = null; // { riktning, raknare }
  let krav_slapp_ner = false;

  // ---- Canvas ----
  const plan = $('plan');
  const nasta = $('nasta');
  const ctx = plan.getContext('2d');
  const nctx = nasta.getContext('2d');
  let cell = 20;

  function anpassa() {
    const bredd = Math.min(window.innerWidth, 480);
    const cellB = Math.floor((bredd - 180) / 10);
    const cellH = Math.floor((window.innerHeight - 400) / 20);
    cell = Math.max(12, Math.min(32, cellB, cellH));
    document.documentElement.style.setProperty('--cell', cell + 'px');
    const dpr = window.devicePixelRatio || 1;
    plan.width = Math.round(cell * 10 * dpr);
    plan.height = Math.round(cell * 20 * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    nasta.width = Math.round(48 * dpr);
    nasta.height = Math.round(24 * dpr);
    nctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function ritaBlock(c, x, y, s, typ) {
    const p = PALETTER[palett];
    const [fyllning, kant] = p.bitar[typ];
    const r = Math.max(1, Math.round(s / 10));
    c.fillStyle = p.kant;
    c.fillRect(x, y, s, s);
    c.fillStyle = kant;
    c.fillRect(x + r, y + r, s - 2 * r, s - 2 * r);
    c.fillStyle = fyllning;
    c.fillRect(x + 2 * r, y + 2 * r, s - 4 * r, s - 4 * r);
  }

  function rita() {
    const p = PALETTER[palett];
    $('v-poang').textContent = String(spel.poang).padStart(6, '0');
    $('v-rader').textContent = String(spel.rader).padStart(3, '0');
    $('v-niva').textContent = String(spel.niva).padStart(2, '0');
    const basta = Math.max(topplista[0] ? topplista[0].poang : 0, spel.poang);
    $('v-top').textContent = String(basta).padStart(6, '0');

    ctx.fillStyle = p.lcd;
    ctx.fillRect(0, 0, cell * 10, cell * 20);
    if (!spel.plan.length) return;

    const doljRader = spel.rensar && Math.floor(spel.rensar.tid / 4) % 2 === 0 ? spel.rensar.rader : [];
    for (let y = 0; y < T.HOJD; y++) {
      if (doljRader.includes(y)) continue;
      for (let x = 0; x < T.BREDD; x++) {
        const typ = spel.plan[y][x];
        if (typ) ritaBlock(ctx, x * cell, y * cell, cell, typ);
      }
    }
    for (const c of spel.bitceller()) {
      if (c.y >= 0) ritaBlock(ctx, c.x * cell, c.y * cell, cell, c.typ);
    }

    nctx.fillStyle = p.lcd;
    nctx.fillRect(0, 0, 48, 24);
    if (spel.nasta) {
      const m = T.LAGEN[spel.nasta][0];
      const s = 12;
      const rader = m.map((rad, i) => ({ rad, i })).filter((r) => r.rad.some(Boolean));
      const bredd = m.length * s;
      const ox = (48 - bredd) / 2;
      const oy = (24 - rader.length * s) / 2;
      rader.forEach((r, ri) => {
        r.rad.forEach((v, k) => { if (v) ritaBlock(nctx, ox + k * s, oy + ri * s, s, spel.nasta); });
      });
    }

  }

  // ---- Skärmar ----
  function visaSkikt(id) {
    for (const s of ['skikt-start', 'skikt-paus', 'skikt-slut']) $(s).hidden = s !== id;
  }

  function ritaNivaer() {
    const ruta = $('nivaer');
    if (!ruta.children.length) {
      for (let n = 0; n < 10; n++) {
        const k = document.createElement('button');
        k.className = 'niva';
        k.textContent = n;
        k.setAttribute('aria-label', 'Nivå ' + n);
        k.addEventListener('click', () => valjNiva(n));
        ruta.appendChild(k);
      }
    }
    [...ruta.children].forEach((k, n) => k.setAttribute('aria-pressed', String(n === valdNiva)));
  }

  function valjNiva(n) {
    valdNiva = (n + 10) % 10;
    spara('tetris.niva', valdNiva);
    ritaNivaer();
  }

  function ritaTopplista() {
    const ol = $('topplista');
    ol.innerHTML = '';
    for (let i = 0; i < 3; i++) {
      const r = topplista[i];
      const li = document.createElement('li');
      const namn = document.createElement('span');
      const poang = document.createElement('span');
      namn.textContent = (i + 1) + ' ' + (r ? r.namn : '---');
      poang.textContent = String(r ? r.poang : 0).padStart(6, '0');
      li.append(namn, poang);
      ol.appendChild(li);
    }
  }

  function tillStart() {
    tillstand = 'start';
    ritaNivaer();
    ritaTopplista();
    visaSkikt('skikt-start');
  }

  function startaSpel() {
    spel.starta(valdNiva);
    tillstand = 'spel';
    das = null;
    krav_slapp_ner = false;
    visaSkikt(null);
  }

  function sattPaus(paus) {
    if (tillstand !== 'spel') return;
    spel.paus = paus;
    spel.mjukfall = false;
    das = null;
    visaSkikt(paus ? 'skikt-paus' : null);
  }

  function arRekord(poang) {
    if (poang <= 0) return false;
    return topplista.length < 3 || poang > topplista[topplista.length - 1].poang;
  }

  function spelSlut() {
    tillstand = 'slut';
    spel.mjukfall = false;
    das = null;
    $('slut-poang').textContent = String(spel.poang).padStart(6, '0');
    const rekord = arRekord(spel.poang);
    $('namn-form').hidden = !rekord;
    $('till-start').hidden = rekord;
    $('namn').value = '';
    visaSkikt('skikt-slut');
  }

  $('namn-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const namn = ($('namn').value || '---').toUpperCase().slice(0, 3);
    topplista.push({ namn, poang: spel.poang, niva: spel.niva });
    topplista.sort((a, b) => b.poang - a.poang);
    topplista = topplista.slice(0, 3);
    spara('tetris.topp', topplista);
    $('namn').blur();
    tillStart();
  });
  $('till-start').addEventListener('click', tillStart);

  function bytPalett() {
    palett = palett === 'gameboy' ? 'nes' : 'gameboy';
    document.body.dataset.palett = palett;
    spara('tetris.palett', palett);
  }

  // ---- Kontroller ----
  function tryck(t) {
    if (nedtryckta.has(t)) return;
    nedtryckta.add(t);

    if (t === 'select') { bytPalett(); return; }

    if (tillstand === 'start') {
      if (t === 'vanster') valjNiva(valdNiva - 1);
      else if (t === 'hoger') valjNiva(valdNiva + 1);
      else if (t === 'upp' || t === 'ner') valjNiva(valdNiva + 5);
      else if (t === 'a' || t === 'start') startaSpel();
      return;
    }

    if (tillstand === 'slut') {
      if ((t === 'a' || t === 'start') && $('namn-form').hidden) tillStart();
      return;
    }

    if (t === 'start') { sattPaus(!spel.paus); return; }
    if (spel.paus) return;

    if (t === 'vanster' || t === 'hoger') {
      const r = t === 'vanster' ? -1 : 1;
      spel.flytta(r);
      das = { riktning: r, raknare: 0 };
    } else if (t === 'ner') {
      if (!krav_slapp_ner) spel.mjukfall = true;
    } else if (t === 'upp') {
      spel.hardfall();
    } else if (t === 'a') {
      spel.rotera(1);
    } else if (t === 'b') {
      spel.rotera(-1);
    }
  }

  function slapp(t) {
    nedtryckta.delete(t);
    if (t === 'ner') {
      spel.mjukfall = false;
      krav_slapp_ner = false;
    }
    if ((t === 'vanster' || t === 'hoger') && das) {
      const annan = t === 'vanster' ? 'hoger' : 'vanster';
      das = nedtryckta.has(annan) ? { riktning: -das.riktning, raknare: 0 } : null;
    }
  }

  // DAS som i NES: 16 tick innan upprepning, sedan var 6:e tick.
  function hanteraDas() {
    if (!das || tillstand !== 'spel' || spel.paus) return;
    das.raknare++;
    if (das.raknare >= 16) {
      spel.flytta(das.riktning);
      das.raknare = 10;
    }
  }

  for (const knapp of document.querySelectorAll('[data-tangent]')) {
    const t = knapp.dataset.tangent;
    knapp.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      knapp.classList.add('nere');
      tryck(t);
    });
    const upp = () => {
      knapp.classList.remove('nere');
      slapp(t);
    };
    knapp.addEventListener('pointerup', upp);
    knapp.addEventListener('pointercancel', upp);
    knapp.addEventListener('pointerleave', upp);
    knapp.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  $('paus-knapp').addEventListener('click', () => {
    if (tillstand === 'spel') sattPaus(!spel.paus);
  });

  const TANGENTER = {
    ArrowLeft: 'vanster', ArrowRight: 'hoger', ArrowDown: 'ner', ArrowUp: 'upp', Space: 'upp',
    KeyX: 'a', KeyZ: 'b', Enter: 'start', ShiftLeft: 'select', ShiftRight: 'select'
  };
  window.addEventListener('keydown', (e) => {
    if (e.target && e.target.tagName === 'INPUT') return;
    const t = TANGENTER[e.code];
    if (!t) return;
    e.preventDefault();
    if (!e.repeat) tryck(t);
  });
  window.addEventListener('keyup', (e) => {
    const t = TANGENTER[e.code];
    if (t) slapp(t);
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && tillstand === 'spel' && !spel.paus) sattPaus(true);
  });
  window.addEventListener('resize', () => { anpassa(); rita(); });

  // ---- Spelloop: fast takt 60 tick/s ----
  const STEG = 1000 / 60;
  let forra = performance.now();
  let ackumulerat = 0;

  function loop(nu) {
    ackumulerat += Math.min(nu - forra, 250);
    forra = nu;
    while (ackumulerat >= STEG) {
      ackumulerat -= STEG;
      if (tillstand === 'spel') {
        hanteraDas();
        spel.tick();
        for (const h of spel.tomHandelser()) {
          if (h === 'last' && spel.mjukfall) {
            spel.mjukfall = false;
            krav_slapp_ner = true;
          }
          if (h === 'slut') spelSlut();
        }
      }
    }
    rita();
    requestAnimationFrame(loop);
  }

  // ---- Start ----
  document.body.dataset.palett = palett;
  anpassa();
  tillStart();
  requestAnimationFrame(loop);

  if ('serviceWorker' in navigator) {
    const hadeKontroll = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js').catch(() => {});
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (hadeKontroll) location.reload();
    });
  }

  // För tester.
  window.TetrisApp = {
    spel: () => spel,
    tillstand: () => tillstand
  };
})();
