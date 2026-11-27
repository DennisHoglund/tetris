# Tetris – spec

## Syfte
Klassiskt Tetris (NES/Game Boy-känsla) som PWA för iPhone. Spelas offline från hemskärmen.

## Stack
Ren HTML/CSS/JS utan byggsteg. Moduler som IIFE på `window`.
- `tetris.js` – spelmotorn (`window.Tetris`), ren logik utan DOM, 60 tick/s.
- `app.js` – rendering (canvas), kontroller, skärmar, localStorage.
- `sw.js` – service worker, nätet först med cache som reserv.
- Typsnitt Press Start 2P (OFL) ligger lokalt i `fonts/`.

## Design
Game Boy DMG: LCD `#9bbc0f`, mörk `#0f380f`, mellan `#306230`, ljus `#8bac0f`. Mörk konsol `#1c1f1a`, röda A/B-knappar.
SELECT växlar till NES-färger (blått/vitt på svart). Valet sparas.
Ikon: staplade bitar på grön LCD.

## Regler (som NES)
- Plan 10×20. Sju bitar, NES-startlägen. NES-slump (slå om vid samma bit).
- Rotation utan väggsparkar. I, S och Z har två lägen, O inget.
- Gravitation: NTSC-tabellen (48 tick på nivå 0 … 1 tick från nivå 29).
- Poäng: 40/100/300/1200 × (nivå+1). Mjukt fall +1 per rad, hårt fall +2 per rad.
- Nivåhöjning: första vid `min(start×10+10, max(100, start×10−50))` rader, sedan var 10:e.
- DAS: 16 tick innan upprepning, sedan var 6:e.
- Fulla rader blinkar 20 tick innan de försvinner.

## Kontroller
- Styrkors: ◀ ▶ flytta, ▼ mjukt fall, ▲ hårt fall (avsteg från NES, bra på mobil).
- A roterar medurs, B moturs. START startar/pausar. SELECT byter färger.
- Startskärm: pilar eller tryck väljer nivå 0–9.
- Tangentbord: pilar, Mellanslag (hårt fall), X/Z (A/B), Enter (start), Shift (select).
- Pausar automatiskt när appen hamnar i bakgrunden.

## Lagring (localStorage)
- `tetris.niva` – vald startnivå
- `tetris.palett` – `gameboy` | `nes`
- `tetris.topp` – topp 3: `{ namn, poang, niva }`

## Tester
Playwright på iPhone 14 (WebKit) och Pixel 7 (Chromium), sv-SE, Europe/Stockholm, service workers blockerade.
- `tests/motor.spec.js` – poäng, rader, game over, rotation, gravitation, nivåer.
- `tests/app.spec.js` – startskärm, nivåval, paus, DAS, rotation, tangentbord, topplista, färgbyte, layout.
CI: push till `main` → tester → app + rapport (`/rapport/`) till GitHub Pages. Röd commit om test faller.

## Beslut
- Canvas för spelplanen, DOM för skärmar och knappar.
- Inget Supabase – allt lokalt.
- Ingen ljus/mörk-växling: konsolen är alltid mörk, SELECT byter LCD-palett i stället.

## Kvar att göra
- Ljud (Korobeiniki och effekter, Web Audio)
- Egen testrapport i appens färger med trend och skärmdumpar
- Statistik per bit, B-typ-läge (rensa 25 rader)
- Vibration finns inte i iOS Safari – undersök alternativ
