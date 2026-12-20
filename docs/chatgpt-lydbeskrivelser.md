# Prompt til ChatGPT: beskriv lydøvelserne

**Sådan bruger du den**
1. Hent lydfilerne fra sygehusets side (højreklik → Gem som). Behold filnavnene.
2. Åbn en ny samtale i ChatGPT (en model, der kan modtage lydfiler).
3. Kopiér prompten nedenfor ind, og vedhæft 4–5 lydfiler ad gangen. Skriv "næste", og vedhæft de næste, til alle 20 er med.
4. Gem ChatGPT's endelige JSON som `tools/beskrivelser.json`, eller send den til Alfred.
5. Kør `python3 tools/indsaet-beskrivelser.py tools/beskrivelser.json` (tjek) og derefter med `--skriv`.

Siger ChatGPT, at den ikke kan høre en fil, så skal den skrive det. Den må ikke gætte ud fra titlen.

---

## Prompt (kopiér alt herunder)

Du hjælper med en dansk compassion-app. Jeg vedhæfter guidede lydøvelser fra Videnssygehuset for Compassion (Esbjerg og Grindsted Sygehus), indtalt af Inge og Lone B. Svenningsen. Lyt til hver fil fra start til slut, og skriv en kort beskrivelse, så en bruger ved, hvad de skal til at høre.

**Regler**
- Beskriv kun det, du faktisk hører i lydfilen. Gæt aldrig ud fra titlen eller filnavnet.
- Kan du ikke høre eller afspille en fil, så sæt `"hørt": false` og lad `beskrivelse` være tom.
- Skriv på dansk, med dine egne ord. Citér ikke fra optagelsen.
- `beskrivelse`: 1–2 sætninger, højst 35 ord. Sig hvad øvelsen går ud på, og hvad brugeren bliver guidet til at gøre (fx sidde, trække vejret, mærke efter i kroppen, sende venlige ønsker). Skriv i du-form, i et varmt og roligt sprog, fx "Du bliver guidet til …".
- `minutter`: længden afrundet til hele minutter, ud fra filens faktiske længde.
- `stilling`: hvordan man bør være, fx "siddende", "liggende", "stående", "hvor som helst" eller "ikke nævnt".
- `passer_til`: et kort stikord om hvornår øvelsen passer, fx "morgen", "pause i arbejdsdagen", "når noget er svært", "før søvn" eller "ikke nævnt".
- Hver fil skal have det id, der står i tabellen herunder. Match på filnavn og stemme. Er du i tvivl om, hvilken fil der er hvilken, så skriv det i `note`.

**Filerne**

| id | Titel | Stemme | Session |
|---|---|---|---|
| inge-ctsp-1-kort-aandedraetsmeditation | Kort åndedrætsmeditation | Inge | 1 |
| inge-ctsp-1-morgenintention | Morgenintention | Inge | 1 |
| inge-ctsp-2-at-skifte-fokus | At skifte fokus | Inge | 2 |
| inge-ctsp-2-det-stille-vidne | Det stille vidne | Inge | 2 |
| inge-ctsp-2-ekstra-stop-oevelse | Ekstra STOP-øvelse | Inge | 2 |
| inge-ctsp-2-fodsaaleoevelsen | Fodsåleøvelsen | Inge | 2 |
| inge-ctsp-3-meditation-paa-foelelser | Meditation på følelser | Inge | 3 |
| inge-ctsp-4-20-sekunders-self-compassion-gestus | 20 sekunders self-compassion-gestus | Inge | 4 |
| inge-ctsp-4-kaerlig-venlighed-for-en-du-holder-af-og-for-dig-selv | Kærlig venlighed for en du holder af og for dig selv | Inge | 4 |
| inge-ctsp-5-self-compassion-i-3-faser | Self-compassion i 3 faser | Inge | 5 |
| inge-ctsp-6-indre-balance | Indre balance | Inge | 6 |
| lone-ctsp-1-morgenintention | Morgenintention | Lone | 1 |
| lone-ctsp-1-kort-aandedraetsmeditation | Kort åndedrætsmeditation | Lone | 1 |
| lone-ctsp-2-det-stille-vidne | Det stille vidne | Lone | 2 |
| lone-ctsp-2-fokusoevelse | Fokusøvelse | Lone | 2 |
| lone-ctsp-3-meditation-paa-foelelser | Meditation på følelser | Lone | 3 |
| lone-ctsp-4-mikropraksis-i-self-compassion | Mikropraksis i self-compassion | Lone | 4 |
| lone-ctsp-4-kaerlig-venlighed-for-en-du-holder-af-og-for-dig-selv | Kærlig venlighed for en du holder af og for dig selv | Lone | 4 |
| lone-ctsp-5-self-compassion-i-3-faser | Self-compassion i 3 faser | Lone | 5 |
| lone-ctsp-6-indre-balance-for-sundhedsprofessionelle | Indre balance for sundhedsprofessionelle | Lone | 6 |

**Svar**
Når du har hørt et parti filer, så svar kun med de nye objekter. Når jeg skriver "færdig", så svar med ét samlet JSON-array med alle filer og intet andet før eller efter:

```json
[
  {
    "id": "inge-ctsp-1-kort-aandedraetsmeditation",
    "hørt": true,
    "minutter": 9,
    "beskrivelse": "…",
    "stilling": "siddende",
    "passer_til": "pause i arbejdsdagen",
    "note": ""
  }
]
```
