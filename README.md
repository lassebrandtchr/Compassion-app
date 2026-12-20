# Tre cirkler — en compassion-app

En gratis app til at mærke efter i de tre følelsessystemer (trussel, drivkraft og ro), lytte til guidede compassion-øvelser, følge lektioner og bruge Action Cards. Den virker på telefon, tablet og computer og kan installeres som app (PWA).

Der er intet login i denne version. Alt, brugeren skriver, gemmes kun i browseren på brugerens egen enhed.

## Kom i gang (GitHub Pages)

1. Læg filerne i et GitHub-repo.
2. Gå til **Settings → Pages**, vælg *Deploy from a branch*, branch `main` og mappe `/ (root)`.
3. Efter et minut ligger appen på `https://<brugernavn>.github.io/<repo>/`.

Der er ingen byggetrin. Appen er almindelig HTML, CSS og JavaScript-moduler.

Lokalt: `python3 -m http.server 8765` i mappen og åbn http://localhost:8765.

## Indhold

| Fil | Indhold |
|---|---|
| `content/meditations.json` | Lydøvelserne (titel, stemme, session, url, beskrivelse, minutter) |
| `content/courses.json` | Forløb og lektioner (tekst i markdown, refleksion, øvelse, tilknyttede lydfiler) |
| `content/actioncards.json` | Action Cards og deres mapper |
| `audio/` | Lydfiler, du selv uploader |

### Tilføj lyd og lektioner uden at kode

Åbn `admin.html` (link nederst på siden *Mig*). Første gang skal du forbinde til repoet:

1. På GitHub: **Settings → Developer settings → Fine-grained tokens → Generate new token**.
2. Giv kun adgang til dette ene repo og kun **Contents: Read and write**. Sæt en udløbsdato.
3. Indsæt ejer, repo-navn, branch og token i admin-siden.

Tokenet gemmes kun i din egen browser. Del det aldrig. Admin-siden viser altid, hvad den vil skrive, og beder om bekræftelse, før noget gemmes i repoet.

Efter en ændring går der typisk 1–2 minutter, før GitHub Pages viser den.

Når du ændrer filer i appen (ikke indhold), så hæv `VERSION` i `sw.js`, så brugerne får den nye udgave.

## Rettigheder

Lydøvelserne er indtalt af Inge og Lone B. Svenningsen og afspilles direkte fra Esbjerg og Grindsted Sygehus' side. Action Cards er udarbejdet af overlæge Lone B. Svenningsen og Helle L. Lisle. Indholdet er krediteret i appen. Indhent tilladelse fra Videnssygehuset for Compassion, før appen deles bredt.

Appen er et refleksions- og træningsværktøj, ikke behandling.

## Videre udvikling

Se [docs/ROADMAP.md](docs/ROADMAP.md) for planen med egne brugere, administratorer, eget domæne og Supabase, og [supabase/schema.sql](supabase/schema.sql) for databasen.
