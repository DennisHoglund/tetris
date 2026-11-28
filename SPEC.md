# Pixelboy – spec

## Syfte
En egen fickkonsol i Game Boy-stil som PWA för iPhone. Konsolen laddar spel (kassetter). Spelas offline från hemskärmen.

## Stack
Ren HTML/CSS/JS utan byggsteg. Moduler som IIFE på `window`.
- `konsol.js` – skalet (`window.Pixelboy`): LCD-canvas, kontroller, spelloop 60 tick/s, uppstart, kassettmeny, paus, paletter, topplistor, namninmatning.
- `ljud.js` – ljudchip (`window.Ljud`) med Web Audio: två pulsvågor, triangel och brus. Inga ljudfiler.
- `musik.js` – egna melodier (`window.Musik`).
- `kassetter/<id>/motor.js` – spelregler utan DOM. `kassetter/<id>/kassett.js` – rendering och kontroller.
- `sw.js` – service worker, nätet först med cache som reserv.
- Typsnitt Press Start 2P (OFL) ligger lokalt i `fonts/`.

## Kassettgränssnitt
`Pixelboy.registrera({ id, namn, ikon(g, x, y, storlek, f), skapa(api) })`. `skapa` returnerar
`{ starta, tick, rita(g, w, h), knapp(tangent, nere), peka(typ, x, y), spelar, pausad, lamna }`.
`api` ger färger, ljud, musik, ritverktyg (`G`), `Namnruta`, topplista, `las`/`spara` (prefix per kassett), `pausa`, `tillMeny`.
Tangenter: `upp ner vanster hoger a b start select`. SELECT tas alltid av konsolen.

## Flöde
1. Uppstart: PIXELBOY glider ner, sedan "TRYCK FÖR ATT STARTA". Trycket låser upp ljudet (krav i iOS) och spelar uppstartspling. Tryck under animationen hoppar fram.
2. Kassettmeny: pilar väljer, A/START eller tryck startar. Senaste val sparas.
3. Kassettens titelskärm. B går tillbaka till menyn.
4. Paus: START i spel eller pausknappen. FORTSÄTT eller MENY. Pausar själv när appen hamnar i bakgrunden.

## Design
LCD-paletter (SELECT byter, sparas): GRÖN `#9bbc0f/#8bac0f/#306230/#0f380f`, GRÅ, NATT (blått/vitt på svart).
Mörk konsol `#1c1f1a`, röda A/B, röd POWER-lampa. Ljudknapp och pausknapp uppe till höger.

## Ljud
Egna melodier: meny (C-dur, lugn), Tetris (a-moll, snabb), Tegelkross (D-dur), Stjärnjakt (e-moll, drivande). Ingen Korobeiniki och inget ryskt.
Effekter för flytt, rotation, landning, rader, nivå, game over, studs, stenar, bonus, paus, skott, explosion, bomb och bossvarning. Ljud av/på sparas.

## Tetris (regler som NES)
- Plan 10×20, NES-startlägen och NES-slump. Rotation utan väggsparkar.
- Gravitation enligt NTSC-tabellen. Poäng 40/100/300/1200 × (nivå+1), mjukt fall +1, hårt fall +2 per rad.
- Nivåhöjning: första vid `min(start×10+10, max(100, start×10−50))` rader, sedan var 10:e. Ingen tidshöjning (Dennis vill ha originalet).
- DAS 16/6 tick. ▲ = hårt fall (avsteg från NES).
- Titel: nivå 0–9 med pilar eller tryck, topplista.

## Tegelkross (egen Breakout)
- Värld 180×260, 11 kolumner. Stenar: vit 10 p, rutig 20 p, hård (två träffar) 50 p, stål går inte sönder.
- Fem banor som går runt med högre fart. Rensad bana +500.
- Paddeln: pilar (B = snabbare) eller dra med fingret. A eller tryck skjuter iväg bollen.
- Studsvinkel beror på var bollen träffar paddeln. Tre liv.
- Bonusar (12 % per sten): L = längre paddel, S = långsammare boll, + = extra liv.

## Stjärnjakt (egen rymdskjutare)
- Värld 180×260. Skeppet rör sig i nedre halvan, åt alla håll.
- Egna fiender: spindel (50 p, dyker från våg 3), diamant (80 p, dyker), ring (100 p, två träffar, siktar och skjuter). Dykande fiende ger dubbla poäng.
- Vågor: 2–4 rader med sex fiender som flyger in och gungar i formation. Rensad våg +100 × våg.
- Var femte våg: moderskepp med hälsomätare (30 hp, +10 per varv), skjuter solfjäder och siktade skott. 1000 p × varv och ett extra liv.
- Kontroller: pilar styr, håll A för att skjuta, B = bomb (rensar skott, skadar alla). Dra med fingret: skeppet följer en bit ovanför fingret och skjuter automatiskt.
- Tre liv, två bomber (max 3). Träff ger 2,5 s skydd och tar bort dubbelskott.
- Bonusar (9 % per fiende): D = dubbelskott, B = bomb, + = liv.

## Lagring (localStorage)
- `pixelboy.palett`, `pixelboy.ljud`, `pixelboy.vald`, `pixelboy.namn`
- `pixelboy.<id>.topp` – topp 3 per spel: `{ namn, poang, ... }`
- `pixelboy.tetris.niva`
- Gamla `tetris.*` flyttas automatiskt.

## Tester
Playwright på iPhone 14 (WebKit) och Pixel 7 (Chromium), sv-SE, Europe/Stockholm, service workers blockerade.
`konsol.spec.js`, `motor.spec.js` (Tetris-regler), `tetris.spec.js`, `tegelkross-motor.spec.js`, `tegelkross.spec.js`, `stjarnjakt-motor.spec.js`, `stjarnjakt.spec.js`.
CI: push till `main` → tester → app + rapport (`/rapport/`) till GitHub Pages. Röd commit om test faller.

## Beslut
- Allt ritas på en canvas (LCD). Kassetter är oberoende av DOM.
- Namn matas in med pilarna som i arkadspel (inget tangentbord).
- Inga Nintendo-figurer eller -namn. Dr. Mario-liknande spel valdes bort (för likt Tetris).
- Repot heter fortfarande `tetris`.

## Kvar att göra
- Egen testrapport i konsolens färger med trend och skärmdumpar
- Fler kassetter
- Inmatningsanimation när en kassett startar
