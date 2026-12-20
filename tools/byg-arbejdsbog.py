#!/usr/bin/env python3
"""Bygger content/arbejdsbog.json ud fra arbejdsbogen (Word-fil -> pandoc -> markdown).

Fast script, ingen AI: samme kilde giver altid samme resultat.

    pandoc -f docx -t markdown --wrap=none arbejdsbog.docx -o tools/kilde/arbejdsbog-2025.5.md
    python3 tools/byg-arbejdsbog.py            # tørkørsel: viser siderne
    python3 tools/byg-arbejdsbog.py --skriv    # skriver content/arbejdsbog.json

Teksten escapes her, så JSON'en kun indeholder sikker HTML (<strong>, <em>, <br>, <a>).
Billeder fra Word-filen bruges ikke: figurerne er tegnet op igen i appen (se FIGURER).
"""
import html
import json
import re
import sys
from pathlib import Path

ROD = Path(__file__).resolve().parent.parent
KILDE = ROD / 'tools/kilde/arbejdsbog-2025.5.md'
UD = ROD / 'content/arbejdsbog.json'

SESSIONER = {
    0: 'Introduktion',
    1: 'Nærvær og bevidsthed',
    2: 'De følelsesregulerende systemer',
    3: 'Kropsbevidsthed og følelser',
    4: 'Compassion og kærlig-venlighed',
    5: 'Self-compassion og compassion for andre',
    6: 'Fælles menneskelighed',
    7: 'Integration og fremtid',
}
# Overskrifter, der IKKE starter en ny side (de hører til siden før).
SMAA = {'formelle øvelser', 'uformelle øvelser', 'noter', 'noter:', 'gør således:', 'sørg for ikke at:',
        'oversigt over de 7 kursus sessioner:', 'paul gilberts definition på compassion',
        'definition af compassion -- de 5 elementer:', 'formelle øvelser:', 'uformelle øvelser:',
        'min makker er: tlf:', 'vi er alle i samme båd.', 'fraser til kærlig-venlighedsmeditationerne',
        'vær opmærksom på hvor der er compassion i din hverdag', 'oversigt over meditationer, actioncards og uformelle øvelser',
        'vær opmærksom på hvor der opstår "compassion in action" i din hverdag'}
# Billeder i Word-filen -> figur eller citat tegnet i appen. Øvrige (QR-koder, skærmbilleder) udelades.
FIGURER = {9: ('fig', 'elementer'), 11: ('fig', 'tresystemer'), 12: ('fig', 'hjerne'), 14: ('fig', 'fokus'),
           10: ('quote', 'Mellem stimulus og respons er der et rum. I det rum ligger vores mulighed for at vælge vores respons. I vores respons ligger vores vækst og vores frihed.', 'Viktor E. Frankl'),
           19: ('quote', 'At uddanne sindet uden at uddanne hjertet er slet ingen uddannelse.', 'Aristoteles')}
# Lydfiler og Action Cards, der nævnes i hjemmearbejdet for hver session.
LYD = {1: ['inge-ctsp-1-kort-aandedraetsmeditation', 'lone-ctsp-1-kort-aandedraetsmeditation', 'inge-ctsp-1-morgenintention', 'lone-ctsp-1-morgenintention'],
       2: ['inge-ctsp-2-det-stille-vidne', 'lone-ctsp-2-det-stille-vidne', 'inge-ctsp-2-at-skifte-fokus', 'inge-ctsp-2-fodsaaleoevelsen', 'inge-ctsp-2-ekstra-stop-oevelse'],
       3: ['inge-ctsp-2-at-skifte-fokus', 'inge-ctsp-3-meditation-paa-foelelser', 'lone-ctsp-3-meditation-paa-foelelser'],
       4: ['inge-ctsp-4-kaerlig-venlighed-for-en-du-holder-af-og-for-dig-selv', 'lone-ctsp-4-kaerlig-venlighed-for-en-du-holder-af-og-for-dig-selv', 'lone-ctsp-4-mikropraksis-i-self-compassion', 'inge-ctsp-4-20-sekunders-self-compassion-gestus'],
       5: ['inge-ctsp-5-self-compassion-i-3-faser', 'lone-ctsp-5-self-compassion-i-3-faser'],
       6: ['inge-ctsp-6-indre-balance', 'lone-ctsp-6-indre-balance-for-sundhedsprofessionelle']}
KORT = {1: ['3 dybe vejrtrækninger', 'Intentionsøvelse'], 2: ['Fodsåleøvelsen', 'STOP-øvelsen'], 3: ['Taknemmelighedsøvelse', 'Venlighedsøvelse'],
        4: ['20 sekunder'], 5: ['Self-compassion'], 6: ['Indre balance', 'Fokusøvelse']}
# Øvelser med skemaer: overskrift -> felter (label) eller gitter (kolonner, rækker).
SKEMAER = {
    'øvelse -- dine 3 følelsesregulerende systemer': {'felter': ['Trusselsystemet — hvad fylder?', 'Drivesystemet — hvad fylder?', 'Det beroligende system — hvad fylder?', 'Mine tanker om balancen'], 'tjekin': True},
    'øvelse -- advarselssignaler ved stress/ubalance': {'gitter': (['Begyndende stress/ubalance', 'Udtalt stress/ubalance'], ['Kroppen', 'Følelser', 'Adfærd', 'Tanker'])},
    'øvelse -- egne fraser til kærlig-venlighedsmeditationen': {'felter': ['Frase 1', 'Frase 2', 'Frase 3', 'Frase 4']},
    'øvelse med hjertefølelser/nærende følelser': {'gitter': (['Nærende følelse', 'Hvordan kommer du lettest i kontakt med den?'], ['1', '2', '3'])},
    'planlagte tidspunkter for fokusøvelsen til næste gang.': {'felter': ['Min makker', 'Første fokussamtale — dato og tidspunkt', 'Anden fokussamtale — dato og tidspunkt', 'Tredje fokussamtale — dato og tidspunkt'], 'kort': True},
}
# Sider, hvor spørgsmål (tekst der slutter på ? eller :) bliver til skrivefelter.
SPOERGSMAAL = ('intentionsøvelse', 'guidet øvelse', 'øvelse - den indre selvkritiker', 'øvelse: fremtidig praksis')
# Små rettelser af tydelige stavefejl i kilden (kun stavning, aldrig indhold).
RETTELSER = [('SundhedsProfesionelle', 'SundhedsProfessionelle'), ('træne vores opmærksomheden', 'træne vores opmærksomhed'),
             ('giver eller modtage compassion', 'giver eller modtager compassion'), ('Grinsted', 'Grindsted'), ('sesssion', 'session'),
             ('inspitration', 'inspiration'), ('fokus øv\n', 'fokusøvelser\n'), ('letter øje', 'lettere øje'), ('Dato og tidspunk*', 'Dato og tidspunkt'),
             ('hvor de er i de 3', 'hvor du er i de 3'), ('kortison niveau', 'kortisolniveau'), ('cortisol niveau', 'kortisolniveau'),
             ('compasion', 'compassion'), ('Actioncard', 'Action Card'), ('ligger også som kort lydf\n', 'ligger også som kort lydfil\n'),
             ('for både os selv og and\n', 'for både os selv og andre\n'), ('sammen følelser', 'samme følelser'), ('at overanalyserer', 'at overanalysere'),
             ('reducerer ens', 'reducere ens'), ('hjertestrukturer', 'hjernestrukturer'), ('i anden af guidningen', 'i anden del af guidningen'),
             ('intension', 'intention'), ('****', ''), ('Reflektere over følgende', 'Reflektér over følgende')]


def slug(s):
    s = s.lower().replace('æ', 'ae').replace('ø', 'oe').replace('å', 'aa')
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')[:40]


def inline(raw):
    """Pandoc-inline -> (sikker html, ren tekst, alt-fed, alt-kursiv)."""
    s = re.sub(r'\[([^\]]*)\]\{\.underline\}', r'\1', raw)
    s = re.sub(r'\\([\\`*_{}\[\]()#+\-.!"\'<>|$])', lambda m: '\x00' + m.group(1), s)  # escapede tegn
    out, plain, b, i = [], [], False, False
    nb = ni = nt = 0  # tegn i alt / fede / kursive (uden mellemrum)
    k = 0
    while k < len(s):
        c = s[k]
        if c == '\x00':
            ch = s[k + 1]; out.append(html.escape(ch)); plain.append(ch); nt += 1; nb += b; ni += i; k += 2; continue
        if c == '[':
            m = re.match(r'\[([^\]]+)\]\((https?://[^)\s]+)\)', s[k:])
            if m:
                t = re.sub(r'\\(.)', r'\1', m.group(1)).replace('\x00', '')
                out.append(f'<a href="{html.escape(m.group(2))}" target="_blank" rel="noopener">{html.escape(t)}</a>'); plain.append(t)
                nt += len(t); k += m.end(); continue
        if c == '<':
            m = re.match(r'<(https?://[^>]+)>', s[k:])
            if m:
                out.append(f'<a href="{html.escape(m.group(1))}" target="_blank" rel="noopener">{html.escape(m.group(1))}</a>'); plain.append(m.group(1))
                nt += len(m.group(1)); k += m.end(); continue
        if s.startswith('***', k):
            b, i = not b, not i; out.append(('<strong>' if b else '</strong>') + ('<em>' if i else '</em>')); k += 3; continue
        if s.startswith('**', k):
            b = not b; out.append('<strong>' if b else '</strong>'); k += 2; continue
        if c == '*':
            i = not i; out.append('<em>' if i else '</em>'); k += 1; continue
        if c == '\n':
            out.append('<br>'); plain.append('\n'); k += 1; continue
        out.append(html.escape(c)); plain.append(c)
        if not c.isspace():
            nt += 1; nb += b; ni += i
        k += 1
    if b: out.append('</strong>')
    if i: out.append('</em>')
    h = ''.join(out)
    # rydder tomme tags og overflødige linjeskift
    for _ in range(3):
        h = re.sub(r'<(strong|em)>(\s*(?:<br>)?\s*)</\1>', r'\2', h)
    h = re.sub(r'^(\s*<br>\s*)+|(\s*<br>\s*)+$', '', h).strip()
    h = re.sub(r'(<br>\s*){2,}', '<br>', h)
    # Word-linjeskift midt i en sætning (lille bogstav på begge sider) bliver til mellemrum
    h = re.sub(r'(?<=[a-zæøå,])\s*<br>\s*(?=(?:</?(?:em|strong)>)*[a-zæøå])', ' ', h)
    h = h.replace(' -- ', ' – ').replace('--', '–')
    p = re.sub(r'\s+', ' ', ''.join(plain)).strip()
    return h, p, nt > 0 and nb == nt, nt > 0 and ni == nt


def markoerer(s):
    """Fed/kursiv-tilstand efter strengen (springer escapede tegn over)."""
    b = i = False
    for m in re.finditer(r'\\.|\*\*\*|\*\*|\*', s):
        t = m.group(0)
        if t.startswith('\\'): continue
        if t == '***': b, i = not b, not i
        elif t == '**': b = not b
        else: i = not i
    return b, i


def del_ved_linjeskift(raw):
    """Et afsnit med hårde linjeskift -> flere afsnit, hvor fed/kursiv lukkes og genåbnes pænt."""
    stykker, b, i = [], False, False
    for d in raw.split('\\\n'):
        aab = ('**' if b else '') + ('*' if i else '')
        nb, ni = markoerer(aab + d)
        luk = ('*' if ni else '') + ('**' if nb else '')
        stykker.append(aab + d + luk)
        b, i = nb, ni
    # Word-sideskift midt i en sætning ("Ofte\\\n\\\ner vi ...") samles igen
    ren = lambda x: re.sub(r'[*\s\\]', ' ', x).strip()
    samlet = []
    for st in stykker:
        if not ren(st):
            continue
        if samlet and not re.search(r'[.:!?"”)]$', ren(samlet[-1])) and re.match(r'^[a-zæøå]', ren(st)):
            samlet[-1] = samlet[-1] + ' ' + st
        else:
            samlet.append(st)
    return samlet


LISTE = re.compile(r'^\s*(?:(\d+)(?:\\)?\.\s+|[-•]\s+|\\-\s*)')


def afsnit(tekst):
    """Splitter kilden i afsnit (blanklinje-adskilt). Hårde linjeskift giver nye afsnit, undtagen i lister."""
    linjer = tekst.split('\n')
    blokke, cur, tabel = [], [], None
    for ln in linjer:
        if tabel == 'grid':
            if ln.startswith(('+', '|')): continue
            tabel = None
        elif tabel == 'simpel':
            if ln.strip() == '' or ln.startswith(' '): continue
            tabel = None
        if re.match(r'^\+[-=+]+\+\s*$', ln) or re.match(r'^\s+-{5,}[\s-]*$', ln):
            if cur: blokke.append(cur); cur = []
            blokke.append(['<<TABEL>>'])
            tabel = 'grid' if ln.startswith('+') else 'simpel'
            continue
        if ln.strip() == '':
            if cur: blokke.append(cur); cur = []
        else:
            cur.append(ln)
    if cur: blokke.append(cur)
    ud = []
    for blok in blokke:
        if blok == ['<<TABEL>>']:
            ud.append(blok); continue
        raw = '\n'.join(blok)
        stykker = [raw] if LISTE.match(raw) and not raw.lstrip().startswith('**') else del_ved_linjeskift(raw)
        for st in stykker:
            ud.append(st.split('\n'))
    return ud


def klassificer(blok):
    """Et afsnit -> liste af (type, data)."""
    if blok == ['<<TABEL>>']:
        return [('tabel', None)]
    raw = '\n'.join(blok)
    res = []
    for m in re.finditer(r'!\[[^\]]*\]\(\./media/image(\d+)\.\w+\)(\{[^}]*\})?', raw):
        res.append(('img', int(m.group(1))))
    raw = re.sub(r'!\[[^\]]*\]\(\./media/image\d+\.\w+\)(\{[^}]*\})?', '', raw)
    raw = re.sub(r'\\\n', '\n', raw)
    raw = re.sub(r'^\s*> ', '', raw, flags=re.M)
    if not re.sub(r'[\s*\\]', '', raw):
        return res
    m = LISTE.match(raw)
    if m and not raw.lstrip().startswith('**'):
        kind = 'ol' if m.group(1) else 'ul'
        body = re.sub(r'\n\s+', '\n', raw[m.end():])
        h, p, allb, _ = inline(body)
        if allb and len(p) < 60 and kind == 'ol':  # "1. Monkeymind" = afsnitsoverskrift
            return [('h', p.strip())] + res
        return [(kind, h)] + res
    h, p, allb, alli = inline(raw)
    if allb and len(p) < 110:
        return [('h', p.strip())] + res
    if alli:
        return [('bog', h)] + res
    # fed start, der er et punkt i en liste ("1. Monkeymind" står som fed tekst efter nummer)
    return [('p', h)] + res


def byg():
    kilde = KILDE.read_text(encoding='utf-8')
    for a, b in RETTELSER:
        kilde = kilde.replace(a, b)
    poster = []
    for blok in afsnit(kilde):
        poster += klassificer(blok)
    # Forsiden (titel + billede) tegnes af appen selv.
    while poster and poster[0][0] in ('h', 'img'):
        poster.pop(0)
    sider, side, session = [], None, 0
    noter_id = 0

    def ny(titel, s, art=''):
        nonlocal side
        side = {'id': f's{s}-{slug(titel)}', 's': s, 'title': titel, 'kind': art, 'blocks': []}
        sider.append(side)

    ny('Om arbejdsbogen', 0, 'intro')
    sidst_liste = None
    for typ, data in poster:
        if typ == 'h':
            t = re.sub(r'\s+', ' ', data).strip()
            ms = re.match(r'^Session\s*(\d)\s*:\s*(.+)$', t)
            if ms:
                n = int(ms.group(1))
                if n > session:  # ny session
                    session = n
                    ny(SESSIONER[n], n, 'session')
                    continue
                ny(f'Session {n}: {SESSIONER[n]}', session, 'resume')
                continue
            tl = t.lower().rstrip()
            if t.startswith('-') or tl.startswith(('log in med', 'når du er inde i plan2learn')):
                continue
            if tl.startswith('ctsp hjemmearbejde'):
                if not any(b['t'] == 'p2l' for b in side['blocks']): side['blocks'].append({'t': 'p2l'})
                continue
            if 'qr' in tl.split('-')[0].split() or tl.startswith('qr'):
                if not any(b['t'] == 'p2l' for b in side['blocks']): side['blocks'].append({'t': 'p2l'})
                continue
            if not er_sidetitel(t, side) and tl not in SMAA and tl.rstrip('.') not in SMAA and not tl.startswith('noter'):
                if len(t) < 60 and not BYDE.match(t) and not re.match(r'^\d', t):
                    side['blocks'].append({'t': 'h', 'h': html.escape(t.rstrip(':'))})
                else:
                    m2 = re.match(r'^(\d+)\.\s+(.*)$', t)
                    if m2:
                        last = side['blocks'][-1] if side['blocks'] else None
                        if last and last['t'] == 'ol': last['items'].append(html.escape(m2.group(2)))
                        else: side['blocks'].append({'t': 'ol', 'items': [html.escape(m2.group(2))]})
                    else:
                        side['blocks'].append({'t': 'p', 'h': '<strong>' + html.escape(t) + '</strong>'})
                continue
            if tl == 'tusind tak for denne gang':
                ny('Tusind tak for denne gang', session, 'slut'); continue
            if tl in SMAA or tl.rstrip('.') in SMAA or side is None:
                if tl.startswith('noter'):
                    noter_id += 1
                    side['blocks'].append({'t': 'field', 'id': f's{session}-noter', 'label': 'Noter', 'rows': 5})
                    continue
                side['blocks'].append({'t': 'h', 'h': html.escape(t.rstrip(':'))})
                sk = SKEMAER.get(tl)
                if sk: tilfoej_skema(side, sk)
                continue
            titel = t.rstrip('.').rstrip(':')
            titel = titel.replace(' -- ', ' – ').replace('--', '–').replace('Links I måske', 'Links, I måske')
            ny(titel, session, 'hjemme' if tl.startswith('hjemmearbejde') else 'pointer' if tl.startswith('pointer') else '')
            sk = SKEMAER.get(tl)
            if sk: tilfoej_skema(side, sk)
            if tl.startswith('hjemmearbejde') and session in LYD:
                side['lyd'] = LYD[session]; side['kort'] = KORT.get(session, [])
            continue
        if typ == 'img':
            f = FIGURER.get(data)
            if f and f[0] == 'fig': side['blocks'].append({'t': 'fig', 'name': f[1]})
            elif f: side['blocks'].append({'t': 'quote', 'h': html.escape(f[1]), 'by': f[2]})
            continue
        if typ == 'tabel':
            continue
        h = data
        plain = html.unescape(re.sub(r'<[^>]+>', '', h))
        if re.search(r'QR', plain) or plain.startswith('Søg på plan2learn') or plain.startswith('Når du er logget ind'):
            if not any(b['t'] == 'p2l' for b in side['blocks']):
                side['blocks'].append({'t': 'p2l'})
            continue
        if plain.startswith('Følgende tekst er en forkortet') or plain.startswith('Ref.') or plain.startswith('©') or plain.startswith('Modificeret'):
            side['blocks'].append({'t': 'kilde', 'h': h}); continue
        if plain.startswith('->') or plain.startswith('-&gt;'):
            continue
        spg = any(side['title'].lower().startswith(x) for x in SPOERGSMAAL)
        if spg and re.search(r'[?:]\s*$', plain) and not plain.startswith('Skriv dine svar'):
            side['blocks'].append({'t': 'field', 'id': f'{side["id"]}-{sum(1 for b in side["blocks"] if b["t"] == "field") + 1}', 'label': h, 'rows': 3})
            continue
        if typ in ('ul', 'ol'):
            last = side['blocks'][-1] if side['blocks'] else None
            if last and last['t'] == typ:
                last['items'].append(h)
            else:
                side['blocks'].append({'t': typ, 'items': [h]})
            continue
        if typ == 'p' and re.match(r'^["“”]', plain.strip()) and re.search(r'["“”]\.?$', plain.strip()):
            side['blocks'].append({'t': 'quote', 'h': h.strip().strip('"“”'), 'by': 'Paul Gilbert' if 'lidelse' in plain else ''})
            continue
        side['blocks'].append({'t': typ, 'h': h})
    # Plan2learn-trin i session 3 (stod som pile ved skærmbilleder)
    for sd in sider:
        if sd['title'].startswith('Anvisninger for fokusøvelsen'):
            sd['blocks'].append({'t': 'p', 'h': 'I Plan2learn: vælg <strong>session 3</strong> → fuldfør mindst 3 fokusøvelser → <strong>Lad samtalen begynde</strong> → tryk på <strong>Se timer</strong>.'})
    # tomme sider (kun overskrift) slås sammen med næste
    rene = []
    for sd in sider:
        forrige = rene[-1] if rene else None
        if forrige and not forrige['blocks'] and forrige['kind'] not in ('session', 'slut') and sd['kind'] not in ('session', 'resume', 'slut'):
            forrige['blocks'] = [{'t': 'h', 'h': html.escape(sd['title'])}] + sd['blocks']
            for k in ('lyd', 'kort'):
                if k in sd: forrige[k] = sd[k]
            continue
        rene.append(sd)
    # "Følgende tekst er fra bogen ..." står før overskriften i kilden: flyt den med over på næste side
    for a, b in zip(rene, rene[1:]):
        while a['blocks'] and a['blocks'][-1]['t'] == 'kilde' and 'Følgende tekst' in a['blocks'][-1]['h']:
            b['blocks'].insert(0, a['blocks'].pop())
    # unikke id'er
    set_ = {}
    for sd in rene:
        n = set_.get(sd['id'], 0); set_[sd['id']] = n + 1
        if n: sd['id'] += f'-{n + 1}'
    return {
        'title': 'Compassion Træning for SundhedsProfessionelle',
        'short': 'Arbejdsbog · CTSP',
        'edition': '2025.5',
        'credit': 'Kursusforløbet er udviklet af speciallæge i almen medicin Lone B. Svenningsen og speciallæge i psykiatri Helle Lisle. Uddrag fra bogen “Mindfulness & Compassion – en vej til mere nærvær og livsglæde” af Helle Lisle. © Helle Lisle, Heartbased Life 2023.',
        'sessions': [{'n': k, 'title': v} for k, v in SESSIONER.items()],
        'pages': rene,
    }


BYDE = re.compile(r'^(Læg|Lav|Vær|Brug|Øv dig|Skriv|Svar|Reflekt|Tegn|Genbesøg|Overvej|Action Card|Lydfil|Søg|Hvilke|Hvordan|Hvad kunne|Min makker|Fortsæt|Sæt|Husk)', re.I)
LAAST_OK = re.compile(r'^(Øvelse|CTSP|Links|Tusind|Oversigt|Planlagte)', re.I)


def er_sidetitel(t, side):
    """Starter overskriften en ny side? Hjemmearbejde og resuméer holdes samlet."""
    if re.match(r'^Session\s*\d', t): return True
    if BYDE.match(t) or re.match(r'^\d+\.', t) or len(t) > 90: return False
    if side and side['kind'] in ('hjemme', 'resume'): return bool(LAAST_OK.match(t))
    return True


def tilfoej_skema(side, sk):
    if 'felter' in sk:
        for i, lab in enumerate(sk['felter'], 1):
            side['blocks'].append({'t': 'field', 'id': f'{side["id"]}-{i}', 'label': html.escape(lab), 'rows': 1 if sk.get('kort') else 3})
    if 'gitter' in sk:
        kol, rk = sk['gitter']
        side['blocks'].append({'t': 'grid', 'id': side['id'], 'cols': kol, 'rows': rk})
    if sk.get('tjekin'):
        side['blocks'].append({'t': 'tjekin'})


def main():
    bog = byg()
    sider = bog['pages']
    felter = sum(1 for s in sider for b in s['blocks'] if b['t'] in ('field', 'grid'))
    ids = [b['id'] for s in sider for b in s['blocks'] if b['t'] in ('field', 'grid')]
    assert len(ids) == len(set(ids)), 'dublerede felt-id\'er'
    for s in sider:
        print(f"S{s['s']} {s['kind'] or '-':8} {s['title'][:60]:60} {len(s['blocks']):3} blokke  {','.join(sorted(set(b['t'] for b in s['blocks'])))}")
    print(f'\n{len(sider)} sider, {felter} skrivefelter/skemaer')
    if '--skriv' in sys.argv:
        UD.write_text(json.dumps(bog, ensure_ascii=False, indent=1), encoding='utf-8')
        igen = json.loads(UD.read_text(encoding='utf-8'))
        assert igen == bog, 'filen blev ikke skrevet korrekt'
        print('Skrevet og kontrolleret:', UD.relative_to(ROD))
    else:
        print('Tørkørsel. Brug --skriv for at gemme.')


if __name__ == '__main__':
    main()
