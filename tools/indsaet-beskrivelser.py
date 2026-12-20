#!/usr/bin/env python3
"""Indsætter ChatGPT's lydbeskrivelser i content/meditations.json.

Brug:  python3 tools/indsaet-beskrivelser.py beskrivelser.json          (tjek, skriver intet)
       python3 tools/indsaet-beskrivelser.py beskrivelser.json --skriv  (gemmer)

Gemmer kun felterne description og minutes. Rører intet andet.
Afviser hele filen ved ukendte id'er, dubletter eller for lange tekster.
"""
import json, sys, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
TARGET = ROOT / "content" / "meditations.json"
MAX_WORDS = 40

def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    write = "--skriv" in sys.argv
    if len(args) != 1:
        sys.exit(__doc__)
    raw = pathlib.Path(args[0]).read_text(encoding="utf-8").strip()
    if raw.startswith("```"):
        raw = raw.split("\n", 1)[1].rsplit("```", 1)[0]
    items = json.loads(raw)
    if not isinstance(items, list):
        sys.exit("FEJL: forventede et JSON-array")

    data = json.loads(TARGET.read_text(encoding="utf-8"))
    tracks = {t["id"]: t for t in data["tracks"]}
    errors, changes, skipped, seen = [], [], [], set()

    for it in items:
        i = it.get("id")
        if i not in tracks:
            errors.append(f"ukendt id: {i!r}"); continue
        if i in seen:
            errors.append(f"dublet: {i}"); continue
        seen.add(i)
        if it.get("hørt") is not True:
            skipped.append(f"{i} (ikke hørt) {it.get('note', '')}".strip()); continue
        desc = (it.get("beskrivelse") or "").strip()
        mins = it.get("minutter")
        if not desc:
            errors.append(f"{i}: tom beskrivelse"); continue
        if len(desc.split()) > MAX_WORDS:
            errors.append(f"{i}: beskrivelsen er {len(desc.split())} ord (max {MAX_WORDS})"); continue
        if not (isinstance(mins, (int, float)) and 0 < mins < 120):
            errors.append(f"{i}: ugyldige minutter {mins!r}"); continue
        t = tracks[i]
        if t.get("description") != desc or t.get("minutes") != round(mins):
            changes.append((i, t.get("description"), desc, t.get("minutes"), round(mins)))

    missing = sorted(set(tracks) - seen)
    for i, od, nd, om, nm in changes:
        print(f"~ {i}\n    minutter: {om} -> {nm}\n    før:  {od!r}\n    nu:   {nd!r}")
    for s in skipped: print(f"- springer over: {s}")
    for m in missing: print(f"? mangler i svaret: {m}")
    for e in errors: print(f"! FEJL {e}")
    print(f"\n{len(changes)} ændringer, {len(skipped)} ikke hørt, {len(missing)} mangler, {len(errors)} fejl")

    if errors:
        sys.exit("Intet gemt: ret fejlene først.")
    if not write:
        print("Tjek kun. Kør igen med --skriv for at gemme."); return
    if not changes:
        print("Intet at gemme."); return
    # Ret kun linjerne "description" og "minutes" i hvert spor, så resten af filen står uændret.
    lines = TARGET.read_text(encoding="utf-8").split("\n")
    for i, _, nd, _, nm in changes:
        start = next(n for n, l in enumerate(lines) if l.strip() == f'"id": {json.dumps(i)},')
        done = set()
        for n in range(start + 1, len(lines)):
            key = lines[n].strip().split(":", 1)[0]
            if key == '"id"' or lines[n].strip().startswith("}"):
                break
            if key in ('"description"', '"minutes"'):
                ind = lines[n][: len(lines[n]) - len(lines[n].lstrip())]
                comma = "," if lines[n].rstrip().endswith(",") else ""
                val = json.dumps(nd, ensure_ascii=False) if key == '"description"' else str(nm)
                lines[n] = f"{ind}{key}: {val}{comma}"
                done.add(key)
        if len(done) != 2:
            sys.exit(f"FEJL: fandt ikke begge felter for {i}; intet gemt")
    TARGET.write_text("\n".join(lines), encoding="utf-8")
    back = {t["id"]: t for t in json.loads(TARGET.read_text(encoding="utf-8"))["tracks"]}
    bad = [i for i, _, nd, _, nm in changes if back[i]["description"] != nd or back[i]["minutes"] != nm]
    if bad:
        sys.exit(f"FEJL: genlæsning afviger for {bad}")
    print(f"Gemt og genlæst: {len(changes)} spor opdateret. Husk at hæve VERSION i sw.js.")

if __name__ == "__main__":
    main()
