# Regler för det här repot

- Svenska i kod (namn och kommentarer), commit-meddelanden och dokumentation.
- Ren HTML/CSS/JS utan byggsteg. Inga nya beroenden i appen.
- Spelregler bor i `tetris.js` (ingen DOM där). Gränssnitt i `app.js`.
- Höj `VERSION` i `sw.js` vid varje ändring av appfiler, och lägg nya filer i `FILER`.
- Kör testerna (`npm test`) innan push. Rött i WebKit men grönt i Chromium är oftast ett riktigt Safari-fel – fixa appen.
- Lägg till test för ny funktion.
- Uppdatera `SPEC.md` när regler, kontroller eller lagring ändras.
- Nya filer som ska publiceras måste med i steget "Bygg sajten" i `.github/workflows/pages.yml`.
