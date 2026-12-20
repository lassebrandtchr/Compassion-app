# Roadmap

Målet: et samlet compassion-system med eget domæne, 4000+ brugere, egne logins, profilbilleder og én eller flere administratorer, der kan tilføje og fjerne indhold.

## Fase 0 — nu (gratis, uden login)
- Statisk app på GitHub Pages, data i browserens localStorage og IndexedDB.
- Indhold som JSON i repoet, redigeres via `admin.html` (GitHub-token).
- Responsiv: bundmenu på telefon, sidemenu fra 960 px, spiller som sidepanel på computer.

## Fase 1 — eget domæne og hosting
- Køb domæne, peg DNS til **Cloudflare**.
- Host på **Vercel** eller **Cloudflare Pages** (begge gratis i starten, automatisk deploy fra GitHub, HTTPS).
- Lydfiler flyttes til egen lagring (Supabase Storage eller Cloudflare R2) med tilladelse fra rettighedshaverne.

## Fase 2 — brugere (Supabase)
- **Supabase Auth** med e-mail + kodeord. Supabase kræver e-mail som login. Et selvvalgt *brugernavn* gemmes i `profiles.username` (unikt) og vises i appen.
- Profil: brugernavn, visningsnavn, profilbillede (Storage-bucket `avatars`), tema, stemme, tekststørrelse, påmindelse.
- Ved første login tilbydes en flytning af data fra telefonen: appens backup-format (`store.exportAll()`) uploades til tabellerne. Lagene `js/store.js` og `js/content.js` er bygget, så de kan skiftes ud med Supabase-kald.
- Glemt kodeord, slet min konto (GDPR) og hent mine data.
- Row Level Security: hver bruger kan kun se og ændre egne rækker.

## Fase 3 — administratorer
- Rolle i `user_roles` (`admin`, `editor`). Kun admins kan oprette, rette og fjerne lydfiler, forløb, lektioner og Action Cards.
- Admin-panel i appen i stedet for GitHub-tokenet. Upload af lyd direkte til Storage.
- Udgiv/kladde på indhold, rækkefølge med træk-og-slip.
- Simpel statistik: aktive brugere, mest lyttede øvelser (anonymt og samlet).

## Fase 4 — skala og drift (4000+ brugere)
- Supabase Pro (~25 USD/md) rækker til 4000+ brugere; Free-planen pauser efter inaktivitet og har 1 GB lager.
- Lyd via CDN (Cloudflare foran Storage/R2) så trafik ikke rammer databasen.
- Backup af database dagligt (Pro inkluderer), overvågning, fejllogning.
- Databehandleraftale (DPA) med Supabase, privatlivspolitik, cookieinformation. Check-ins og dagbog kan være følsomme oplysninger: gem så lidt som muligt, og overvej at lade dagbogen forblive lokal.
- Push-påmindelser (Web Push) i stedet for kalenderfil.

## Beslutninger der skal tages
- Hvem ejer domænet og Supabase-kontoen?
- Skal dagbog og check-ins synkroniseres, eller kun ligge på enheden?
- Tilladelse til lydfiler og Action Cards fra Videnssygehuset for Compassion.
