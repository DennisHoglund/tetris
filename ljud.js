// Ljudchip: två pulsvågor, en triangelvåg och brus, som en riktig fickkonsol.
// Allt genereras med Web Audio, inga ljudfiler. På iPhone startar ljud först efter ett tryck (lasUpp).
(function () {
  'use strict';

  function las(k, std) {
    try { const v = localStorage.getItem(k); return v === null ? std : JSON.parse(v); } catch (e) { return std; }
  }
  function spara(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* privat läge */ }
  }

  let ctx = null;
  let huvud = null;
  let musikVolym = null;
  let sfxVolym = null;
  let brusBuffer = null;
  const vagor = {};
  let pa = las('pixelboy.ljud', true);

  let aktuell = null; // låten som ska spela
  let pausad = null;
  let spelare = null; // { gain, timer, kanaler }

  const HALVTON = { C: -9, 'C#': -8, D: -7, 'D#': -6, E: -5, F: -4, 'F#': -3, G: -2, 'G#': -1, A: 0, 'A#': 1, B: 2 };

  function frekvens(not) {
    const m = /^([A-G]#?)(\d)$/.exec(not);
    if (!m) return 0;
    return 440 * Math.pow(2, (HALVTON[m[1]] + (parseInt(m[2], 10) - 4) * 12) / 12);
  }

  // Pulsvåg med given pulsbredd som Fourierserie.
  function pulsvag(duty) {
    const n = 48;
    const re = new Float32Array(n);
    const im = new Float32Array(n);
    for (let k = 1; k < n; k++) re[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * duty);
    return ctx.createPeriodicWave(re, im);
  }

  function lasUpp() {
    try {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        ctx = new AC();
        huvud = ctx.createGain();
        huvud.gain.value = pa ? 0.5 : 0;
        huvud.connect(ctx.destination);
        musikVolym = ctx.createGain();
        musikVolym.gain.value = 0.32;
        musikVolym.connect(huvud);
        sfxVolym = ctx.createGain();
        sfxVolym.gain.value = 0.55;
        sfxVolym.connect(huvud);
        vagor.puls50 = pulsvag(0.5);
        vagor.puls25 = pulsvag(0.25);
        vagor.puls12 = pulsvag(0.125);
        brusBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        const d = brusBuffer.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        if (aktuell) startaLat(aktuell);
      }
      if (ctx.state === 'suspended') ctx.resume();
    } catch (e) { /* ljud är inte kritiskt */ }
  }

  // En ton med enkel volymkurva. vag: puls50 | puls25 | puls12 | triangel | brus
  function ton(mal, vag, frek, start, langd, volym, slut) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(volym, start);
    if (slut === 'kort') {
      g.gain.exponentialRampToValueAtTime(0.001, start + langd);
    } else {
      g.gain.setValueAtTime(volym, start + langd * 0.8);
      g.gain.linearRampToValueAtTime(0, start + langd);
    }
    g.connect(mal);
    let kalla;
    if (vag === 'brus') {
      kalla = ctx.createBufferSource();
      kalla.buffer = brusBuffer;
      kalla.loop = true;
    } else {
      kalla = ctx.createOscillator();
      if (vag === 'triangel') kalla.type = 'triangle';
      else kalla.setPeriodicWave(vagor[vag] || vagor.puls50);
      kalla.frequency.setValueAtTime(frek, start);
    }
    kalla.connect(g);
    kalla.start(start);
    kalla.stop(start + langd + 0.02);
    return kalla;
  }

  // ---- Musik ----
  function tolka(noter) {
    return noter.trim().split(/\s+/).map((t) => {
      const [not, langd] = t.split(':');
      return { not, langd: parseInt(langd, 10) || 1 };
    });
  }

  function startaLat(sang) {
    stoppaLat();
    if (!ctx || !sang) return;
    const sext = 60 / sang.tempo / 4; // en sextondel i sekunder
    const gain = ctx.createGain();
    gain.gain.value = 1;
    gain.connect(musikVolym);
    const start = ctx.currentTime + 0.06;
    const kanaler = sang.kanaler.map((k) => ({ ...k, h: tolka(k.noter), i: 0, tid: start }));
    function schemalagg() {
      const horisont = ctx.currentTime + 0.2;
      for (const k of kanaler) {
        while (k.tid < horisont) {
          const h = k.h[k.i];
          const langd = h.langd * sext;
          if (h.not === 'x' || h.not === 'X') {
            ton(gain, 'brus', 0, k.tid, h.not === 'X' ? 0.12 : 0.05, k.volym, 'kort');
          } else if (h.not !== '-') {
            ton(gain, k.vag, frekvens(h.not), k.tid, langd * 0.92, k.volym);
          }
          k.tid += langd;
          k.i = (k.i + 1) % k.h.length;
        }
      }
    }
    schemalagg();
    spelare = { gain, timer: setInterval(schemalagg, 50) };
  }

  function stoppaLat() {
    if (!spelare) return;
    clearInterval(spelare.timer);
    const g = spelare.gain;
    try {
      g.gain.setValueAtTime(g.gain.value, ctx.currentTime);
      g.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.05);
      setTimeout(() => g.disconnect(), 400);
    } catch (e) { /* ignorera */ }
    spelare = null;
  }

  function musik(sang) {
    if (sang === aktuell && spelare) return;
    aktuell = sang || null;
    pausad = null;
    if (!aktuell) { stoppaLat(); return; }
    startaLat(aktuell);
  }

  // ---- Ljudeffekter ----
  function arp(noter, steg, vag, volym) {
    const t = ctx.currentTime;
    noter.forEach((n, i) => ton(sfxVolym, vag || 'puls50', frekvens(n), t + i * steg, steg * 1.1, volym || 0.4));
  }
  function blip(vag, frek, langd, volym) {
    ton(sfxVolym, vag, frek, ctx.currentTime, langd, volym || 0.35, 'kort');
  }

  const SFX = {
    flytta: () => blip('puls12', 880, 0.03, 0.15),
    rotera: () => blip('puls25', 1175, 0.04, 0.22),
    landa: () => ton(sfxVolym, 'brus', 0, ctx.currentTime, 0.07, 0.35, 'kort'),
    rad: () => arp(['C6', 'E6', 'G6', 'C7'], 0.05),
    tetris: () => arp(['C6', 'E6', 'G6', 'C7', 'E7', 'G7', 'C7', 'G7'], 0.05),
    niva: () => arp(['G5', 'C6', 'E6', 'G6'], 0.08, 'puls25'),
    slut: () => arp(['G5', 'E5', 'C5', 'G4', 'E4', 'C4'], 0.13, 'puls50', 0.35),
    meny: () => blip('puls50', 1320, 0.04, 0.25),
    valj: () => arp(['E6', 'B6'], 0.06, 'puls25'),
    paus: () => arp(['E6', 'C6'], 0.06, 'puls25'),
    uppstart: () => {
      const t = ctx.currentTime;
      ton(sfxVolym, 'puls50', frekvens('B5'), t, 0.07, 0.35);
      ton(sfxVolym, 'puls50', frekvens('E6'), t + 0.08, 0.7, 0.35, 'kort');
    },
    studs: () => blip('puls50', 523, 0.05, 0.3),
    vagg: () => blip('puls25', 392, 0.03, 0.18),
    tegel: () => blip('puls50', 988, 0.05, 0.3),
    hard: () => blip('puls50', 330, 0.06, 0.3),
    stal: () => blip('puls12', 1760, 0.04, 0.2),
    miss: () => arp(['E5', 'C5', 'A4', 'F4'], 0.09),
    klar: () => arp(['C5', 'E5', 'G5', 'C6', 'G5', 'C6', 'E6'], 0.08, 'puls25'),
    bonus: () => arp(['A5', 'C#6', 'E6', 'A6'], 0.04),
    skott: () => {
      const t = ctx.currentTime;
      const o = ton(sfxVolym, 'puls25', 1400, t, 0.06, 0.12, 'kort');
      o.frequency.exponentialRampToValueAtTime(500, t + 0.06);
    },
    pang: () => ton(sfxVolym, 'brus', 0, ctx.currentTime, 0.18, 0.4, 'kort'),
    bomb: () => {
      const t = ctx.currentTime;
      ton(sfxVolym, 'brus', 0, t, 0.6, 0.55, 'kort');
      const o = ton(sfxVolym, 'triangel', 220, t, 0.5, 0.5, 'kort');
      o.frequency.exponentialRampToValueAtTime(40, t + 0.5);
    },
    varning: () => arp(['A5', 'E5', 'A5', 'E5', 'A5', 'E5'], 0.14, 'puls50', 0.3)
  };

  function sfx(namn) {
    if (!ctx || !pa || !SFX[namn]) return;
    try { SFX[namn](); } catch (e) { /* ignorera */ }
  }

  window.Ljud = {
    lasUpp,
    musik,
    sfx,
    aktuell: () => aktuell,
    pausa() { pausad = aktuell; aktuell = null; stoppaLat(); },
    fortsatt() { if (pausad) { const s = pausad; pausad = null; musik(s); } },
    pa: () => pa,
    vaxla() {
      pa = !pa;
      spara('pixelboy.ljud', pa);
      if (huvud) huvud.gain.setValueAtTime(pa ? 0.5 : 0, ctx.currentTime);
      return pa;
    }
  };
})();
