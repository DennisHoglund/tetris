# Pixelboy

Egen fickkonsol i Game Boy-stil som PWA för iPhone, med kassetterna Tetris, Tegelkross och Stjärnjakt. Egen chipmusik.

**Spela:** https://dennishoglund.github.io/tetris/
**Testrapport:** https://dennishoglund.github.io/tetris/rapport/

## Kom igång
Öppna länken i Safari → Dela → Lägg till på hemskärmen.

- Styrkorset och A/B styr. START pausar. SELECT byter färger.
- Ljudknappen uppe till höger stänger av ljudet.
- I Tegelkross och Stjärnjakt kan du också dra med fingret på skärmen.

## Lokalt
```
npm install
npm start        # http://localhost:4173
npm test         # Playwright, iPhone 14 + Pixel 7
```

## Filer
- `index.html`, `styles.css` – konsolen
- `konsol.js` – skal, meny, paus, kassettgränssnitt
- `ljud.js`, `musik.js` – ljudchip och melodier
- `kassetter/tetris/`, `kassetter/tegelkross/`, `kassetter/stjarnjakt/` – spelen (`motor.js` + `kassett.js`)
- `sw.js`, `manifest.webmanifest`, `icons/` – PWA
- `tests/` – Playwright-tester
- `SPEC.md` – spec och beslut
