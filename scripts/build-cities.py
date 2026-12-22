#!/usr/bin/env python3
"""Fabrique la base des villes du monde de Noor (recherche hors ligne) à partir de GeoNames (CC BY 4.0).

Usage : python3 scripts/build-cities.py DOSSIER
DOSSIER contient cities5000.txt, alternateNamesV2.txt et admin1CodesASCII.txt (https://download.geonames.org/export/dump/).

Écrit :
  public/cities.txt        une ville par ligne, triées par population : nom fr | nom en | pays | lat | lng | n° de fuseau | région | autres noms
  src/data/zones.json      fuseaux (dans l'ordre des numéros), ville principale de chacun, et anciens noms de fuseaux
"""
import json, re, sys, unicodedata, collections, pathlib

src = pathlib.Path(sys.argv[1]); root = pathlib.Path(__file__).resolve().parent.parent
# Pays où l'on descend jusqu'à 5 000 habitants (public francophone) ; ailleurs, 15 000.
FINE = set('FR BE CH LU MC MA DZ TN MR SN ML CI GN NE TD CM GA BJ TG BF KM DJ MG RE GP MQ GF YT MU PM NC PF'.split())
ARAB = set('MA DZ TN MR LY EG SD SA YE OM AE QA BH KW IQ JO PS SY LB DJ KM SO TD EH'.split())
COARSE = {'IN': 40000, 'CN': 100000, 'BR': 40000, 'US': 20000, 'JP': 60000, 'PH': 30000, 'MX': 40000}

def norm(s):
    s = unicodedata.normalize('NFD', s.lower())
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
    return re.sub(r'[^a-z0-9\u0621-\u064a]+', ' ', s).strip()

cities = {}
for line in open(src / 'cities5000.txt', encoding='utf8'):
    r = line.rstrip('\n').split('\t')
    gid, name, lat, lng, fcode, cc, a1, pop, tz = r[0], r[1], float(r[4]), float(r[5]), r[7], r[8], r[10], int(r[14] or 0), r[17]
    if fcode in ('PPLX', 'PPLQ', 'PPLH', 'PPLW', 'PPLCH') or not tz: continue
    floor = 5000 if cc in FINE else COARSE.get(cc, 15000)
    if pop < floor and fcode != 'PPLC': continue
    cities[gid] = dict(name=name, lat=lat, lng=lng, cc=cc, a1=a1, pop=pop, tz=tz, cap=fcode == 'PPLC', fr=None, en=None, ar=None, alt=set())

best = collections.defaultdict(dict)
for line in open(src / 'alternateNamesV2.txt', encoding='utf8'):
    r = line.rstrip('\n').split('\t')
    if len(r) < 8 or r[1] not in cities or r[2] not in ('fr', 'en', 'ar'): continue
    pref, short, colloq, hist = (r[4] == '1', r[5] == '1', r[6] == '1', r[7] == '1')
    if colloq or hist: continue
    score = (2 if pref else 0) + (0 if short else 1)
    cur = best[r[1]].get(r[2])
    if cur is None or score > cur[0]: best[r[1]][r[2]] = (score, r[3])
    if r[2] in ('fr', 'en'): cities[r[1]]['alt'].add(r[3])

regions = {}
for line in open(src / 'admin1CodesASCII.txt', encoding='utf8'):
    k, n, *_ = line.rstrip('\n').split('\t'); regions[k] = n

# Quelques noms d'usage que GeoNames range autrement.
FORCE = {'104515': ('La Mecque', 'Makkah'), '109223': ('Médine', 'Madinah'), '281184': ('Jérusalem', 'Jerusalem'), '2988507': ('Paris', 'Paris')}
for gid, c in cities.items():
    b = best.get(gid, {})
    c['fr'] = b['fr'][1] if 'fr' in b else (b['en'][1] if 'en' in b and c['cc'] not in FINE else c['name'])
    c['en'] = b['en'][1] if 'en' in b else c['name']
    if c['cc'] == 'FR' or c['cc'] in ('RE', 'GP', 'MQ', 'GF', 'YT'): c['fr'] = c['name']
    if c['cc'] in ARAB and 'ar' in b: c['ar'] = b['ar'][1]
    if gid in FORCE: c['fr'], c['en'] = FORCE[gid]
    c['alt'].add(c['name'])

rows = sorted(cities.values(), key=lambda c: (-c['pop'], c['name']))
dup = collections.Counter((norm(c['fr']), c['cc']) for c in rows)
zones, zi = [], {}
for c in rows:
    if c['tz'] not in zi: zi[c['tz']] = len(zones); zones.append(c['tz'])

out = []
for c in rows:
    keys = {norm(c['fr']), norm(c['en'])}
    alts = []
    for a in sorted(c['alt'], key=len):
        n = norm(a)
        if n and n not in keys and not any(n in k for k in keys) and len(alts) < 3 and len(a) < 28: keys.add(n); alts.append(a)
    if c['ar']: alts.append(c['ar'])
    reg = regions.get(f"{c['cc']}.{c['a1']}", '') if dup[(norm(c['fr']), c['cc'])] > 1 else ''
    clean = lambda s: s.replace('|', ' ').replace(';', ',')
    out.append('|'.join([clean(c['fr']), '' if c['en'] == c['fr'] else clean(c['en']), c['cc'], f"{c['lat']:.3f}", f"{c['lng']:.3f}", str(zi[c['tz']]), clean(reg), ';'.join(clean(a) for a in alts)]))
(root / 'public/cities.txt').write_text('\n'.join(out), encoding='utf8')

# Ville principale de chaque fuseau : sert quand le téléphone change de fuseau et que le lieu n'est pas enregistré.
main = {}
for c in rows:
    if c['tz'] not in main: main[c['tz']] = [c['fr'], c['en'], round(c['lat'], 3), round(c['lng'], 3), c['cc']]
# Anciens noms (Asia/Calcutta, Europe/Kiev…) vers le nom utilisé ici.
links = {}
parent = {}
for line in open('/usr/share/zoneinfo/tzdata.zi', encoding='utf8'):
    p = line.split()
    if p and p[0] == 'L': parent[p[2]] = p[1]
groups = collections.defaultdict(set)
for a, t in parent.items():
    seen = set()
    while t in parent and t not in seen: seen.add(t); t = parent[t]
    groups[t].add(a)
for t, al in groups.items():
    known = [z for z in {t, *al} if z in zi]
    if not known: continue
    target = t if t in zi else known[0]
    for a in {t, *al}:
        if a not in zi: links[a] = target
(root / 'src/data/zones.json').write_text(json.dumps({'names': zones, 'main': main, 'links': links}, ensure_ascii=False, separators=(',', ':')), encoding='utf8')
print(len(out), 'villes,', len(zones), 'fuseaux,', len(links), 'anciens noms')
