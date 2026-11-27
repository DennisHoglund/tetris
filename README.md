# Tetris

Klassiskt Tetris i Game Boy-stil som PWA för iPhone.

**Spela:** https://dennishoglund.github.io/tetris/
**Testrapport:** https://dennishoglund.github.io/tetris/rapport/

## Kom igång
Öppna länken i Safari → Dela → Lägg till på hemskärmen.

Kontroller: styrkorset flyttar (▲ släpper direkt), A/B roterar, START pausar, SELECT byter färger.

## Lokalt
```
npm install
npm start        # http://localhost:4173
npm test         # Playwright, iPhone 14 + Pixel 7
```

## Filer
- `index.html`, `styles.css` – layout och design
- `tetris.js` – spelmotorn (NES-regler)
- `app.js` – rendering, kontroller, topplista
- `sw.js`, `manifest.webmanifest`, `icons/` – PWA
- `tests/` – Playwright-tester
- `SPEC.md` – spec och beslut
