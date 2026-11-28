# Regler för det här repot

- Svenska i kod (namn och kommentarer), commit-meddelanden och dokumentation.
- Ren HTML/CSS/JS utan byggsteg. Inga nya beroenden i appen.
- Konsolen (`konsol.js`) känner inte till enskilda spel. Spel är kassetter i `kassetter/<id>/` med `motor.js` (regler, ingen DOM) och `kassett.js` (rendering och kontroller), och registreras med `Pixelboy.registrera`.
- All musik är egenskriven. Ingen Korobeiniki och inget ryskt. Inga Nintendo-figurer eller -namn.
- Höj `VERSION` i `sw.js` vid varje ändring av appfiler, och lägg nya filer i `FILER`.
- Nya filer eller mappar som ska publiceras måste med i steget "Bygg sajten" i `.github/workflows/pages.yml`, och ny kassett också som `<script>` i `index.html`.
- Kör testerna (`npm test`) innan push. Rött i WebKit men grönt i Chromium är oftast ett riktigt Safari-fel – fixa appen.
- Lägg till test för ny funktion.
- Uppdatera `SPEC.md` när regler, kontroller eller lagring ändras.
