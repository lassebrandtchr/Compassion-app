#!/usr/bin/env python3
"""Sætter "image" på hver lydfil i content/meditations.json, når billedet findes i img/ovelser/.

Kræver begge filer: img/ovelser/<id>.jpg (stor, til afspilleren) og <id>-lille.jpg (til lister).
Tørkørsel som standard: viser hvad der ændres. Skriv med --skriv. Læser filen igen og tjekker bagefter.
"""
import json, sys, pathlib
ROD = pathlib.Path(__file__).resolve().parent.parent
MED = ROD / 'content' / 'meditations.json'
data = json.loads(MED.read_text(encoding='utf-8'))
ændr, mangler = {}, []
for t in data['tracks']:
    stor, lille = ROD / f"img/ovelser/{t['id']}.jpg", ROD / f"img/ovelser/{t['id']}-lille.jpg"
    if stor.exists() and lille.exists():
        ny = f"img/ovelser/{t['id']}.jpg"
        if t.get('image') != ny: ændr[t['id']] = ny
    else:
        mangler.append(t['id'])
for k, v in ændr.items(): print(f'+ {k}: image = {v}')
for k in mangler: print(f'- mangler billede: {k}')
print(f'{len(ændr)} ændres, {len(mangler)} mangler billede.')
if '--skriv' not in sys.argv or not ændr: sys.exit(0)
for t in data['tracks']:
    if t['id'] in ændr: t['image'] = ændr[t['id']]
MED.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding='utf-8')
igen = {t['id']: t.get('image') for t in json.loads(MED.read_text(encoding='utf-8'))['tracks']}
fejl = [k for k, v in ændr.items() if igen.get(k) != v]
print('Skrevet og kontrolleret.' if not fejl else f'FEJL, ikke gemt korrekt: {fejl}'); sys.exit(1 if fejl else 0)
