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

<!-- kunde-standard -->
## Kunde-standard (VesterWorks)

Projektets 5 faste dokumenter (sikkerhed, login, data, trusler, lancering) ligger i det private repo `vesterworks-os` i `docs/kunder/compassion-app/`. Læg dem aldrig her. Har du ikke adgang til det repo, så stop ved ændringer af login, persondata og første lancering, og sig det til Lasse; andet arbejde kan fortsætte.

- Læs dem, før du ændrer noget om login, persondata, formularer, betaling, sporing eller tredjepartstjenester, og før første lancering. Rene tekst-, billed- og designrettelser kræver det ikke.
- Er et felt, du har brug for, stadig `[udfyld: …]`, så udled det af koden eller spørg Lasse. Gæt aldrig.
- Kode og dokumenter skal passe sammen: ret dokumentet i samme omgang som koden.
- Første lancering kræver, at lanceringstjeklisten er afkrydset med bevis, og at Lasse har sagt ja. Projektets egne regler og Lasses stående tilladelser til at udgive gælder uændret.
- Ingen nøgler, adgangskoder eller persondata i dokumenterne.
