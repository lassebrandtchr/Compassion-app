# Tre cirkler — compassion-app

Statisk PWA: almindelig HTML, CSS og JavaScript-moduler. Intet byggetrin, ingen afhængigheder.

## Køre appen
- `./start.sh` starter en lokal server på http://localhost:8765 (anden port: `./start.sh 9000`).
- Samme kommando virker på Lasses Mac og i Claude Code-cloudsessioner. I cloud: `NO_OPEN=1 ./start.sh` i baggrunden, og tjek siden med Playwright.
- Lydfilerne streames fra esbjerggrindstedsygehus.dk og ligger ikke i repoet.

## Regler
- Ændrer du kode (ikke indhold), så hæv `VERSION` i `sw.js`, ellers får brugerne den gamle udgave fra cachen.
- `main` udgives automatisk med GitHub Pages: push til `main` er en offentlig udgivelse. Arbejd på en gren, og spørg før merge til `main`.
- Indhold ligger i `content/*.json`; værktøjer til at bygge indhold ligger i `tools/`.
- Ingen tokens eller nøgler i repoet. Admin-siden gemmer GitHub-tokenet i brugerens egen browser.
- Planen for domæne, Supabase og logins står i `docs/ROADMAP.md`.
