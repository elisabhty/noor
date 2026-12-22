// Génère les données du Coran à partir du paquet quran-json (texte Uthmani de quranenc.com).
// Aucun verset n'est tapé à la main : seules les références, leurs moments et leurs thèmes sont choisis ici.
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
const load = (f) => JSON.parse(readFileSync(new URL(`../node_modules/quran-json/dist/${f}`, import.meta.url)));
const fr = load('quran_fr.json'), en = load('quran_en.json');
// Noms des sourates : apostrophes typographiques et graphies courantes. Le texte des versets n'est pas touché.
const NAMES = { 21: ['Al-Anbiya'], 42: ['Ash-Shura'], 93: ['Ad-Duha'], 3: [null, 'La famille d’Imran'], 30: [null, 'Les Romains'], 34: [null, 'Saba'], 20: [null, 'Ta-Ha'], 38: [null, null, 'The Letter Sad'], 50: [null, null, 'The Letter Qaf'], 60: [null, null, 'The Woman Examined'], 86: [null, null, 'The Night Star'] };
fr.forEach((c, i) => {
  const [t, f, e] = NAMES[c.id] || [], curly = (x) => x.replace(/^'|(?<=\s|-)'(?=\p{L})/gu, '‘').replace(/'/g, '’');
  c.transliteration = curly(t || c.transliteration); c.translation = curly(f || c.translation); en[i].translation = curly(e || en[i].translation);
});

// Le texte du Complexe du Roi Fahd code les tanwin « ouverts » avec U+0657, U+065E et U+0656, choisis avant
// l'arrivée des codes officiels U+08F0 (fathatan), U+08F1 (dammatan) et U+08F2 (kasratan) que la police
// Amiri Quran attend. Sans cette conversion, le dammatan ouvert s'affiche en carré vide et les deux autres
// avec une mauvaise forme. On remplace aussi l'unique espace fine (U+2009) par une espace normale.
const STANDARD = { '\u0657': '\u08F0', '\u065E': '\u08F1', '\u0656': '\u08F2', '\u2009': ' ' };
const arabic = (text) => text.replace(/[\u0657\u065E\u0656\u2009]/g, (c) => STANDARD[c]);

// Une ligne par verset (ou groupe de versets qui se suivent) :
//   référence | moments (A aube, M matin, N midi, P après-midi, S soir, K nuit) | thèmes | occasions
const PICKS = `
1:2|M S|gratitude|eid
1:5-6|A N|guidance prayer|
2:45|N P|patience prayer|
2:115|N P|closeness|travel
2:152|A N S|closeness gratitude|
2:153|N P|patience prayer|
2:183|||ramadan fast
2:186|K S|closeness hope|ramadan lastten
2:201|M P|hope|hajj
3:8|K S|guidance|
3:31|N|closeness forgiveness|
3:92|P|kindness|
3:134|P N|kindness forgiveness|
3:139|M N|hope patience|
3:160|M|trust|
3:173|N P|trust|
4:28|N S|peace|
4:86|P|kindness|
4:110|K S|forgiveness|
6:17|N|trust|
6:162|A|closeness prayer|hajj
7:23|K|forgiveness|
7:55|K A|closeness|
7:56|M|hope kindness|
7:199|N P|kindness patience|
7:205|A S|closeness|
8:2|N|closeness|
9:51|N P|trust|
9:105|M|effort|
9:129|S N|trust|
10:57|M N|peace guidance|
10:58|M|gratitude|eid
10:62|S K|peace|
10:65|N|peace|
11:6|M|trust|
11:90|K S|forgiveness|
11:114|K A|prayer forgiveness|
11:115|N P|patience|
12:86|K|hope closeness|
12:87|N P|hope|
12:92|S|forgiveness kindness|
13:28|K N S|peace|
14:7|P M|gratitude|eid
14:24|M|kindness|
14:34|P|gratitude|
14:40|A S|prayer family|
14:41|S|family forgiveness|
15:49|K|forgiveness|
15:56|K N|hope|
15:98-99|A|prayer closeness patience|
16:18|P|gratitude|
16:53|P S|gratitude|
16:78|M|gratitude|
16:90|N|kindness|
16:96|P|patience time|
16:97|M|effort hope|
16:114|N|gratitude|
16:128|N|patience closeness|
17:9|M|guidance|
17:24|S|family|
17:44|P|gratitude|
17:53|P|kindness|
17:78|A|prayer|
17:79|K|prayer|lastten
17:80|A M|guidance|travel
17:82|N|peace|
18:1||guidance|friday
18:10|S|guidance|friday
18:46|P|time|friday
18:109||closeness|friday
18:110||effort|friday
19:31|M|prayer|
19:96|S M|closeness kindness|
20:2|M N|peace|
20:8|K|closeness|
20:14|N A|prayer|
20:25-28|M|effort hope|
20:46|N K|peace trust|travel
20:82|K|forgiveness|
20:114|M A|guidance effort|
20:130|A P|patience prayer|
21:47|P|effort time|
21:83|K|hope patience|
21:87|K|forgiveness hope|
21:88|N|hope|
21:89|K|hope family|
21:107|M|kindness|friday
22:27|||hajj
22:77|N|prayer effort|
23:1-2|N A|prayer|
23:29|||travel
23:97-98|S K|peace|
23:118|K|forgiveness|
25:47|K A|peace time|
25:58|N S|trust|
25:62|K P|time gratitude|
25:63|N P|kindness|
25:67|P|effort|
25:70|K|forgiveness|
25:74|S|family|
26:62|N M|trust|
26:78-80|N|trust hope|
26:83|A|guidance|
27:62|K|hope|
28:24|N|hope|
28:56|S|guidance|
29:20|M|effort|travel
29:45|N|prayer|
29:69|M|effort|
30:17|A S|gratitude prayer|
30:21|S|family|
30:50|P|hope|
30:60|N|patience|
31:17|N|patience family prayer|
31:18|P|kindness|
32:16|K|closeness|lastten
32:17|K|hope|
33:3|M N|trust|
33:21|M|guidance|friday
33:41-42|A S|closeness|
33:43|A|light hope|
33:56|||friday
33:70|P|kindness|
34:39|P|kindness|
35:2|M|hope|
35:15|N|trust|
35:34|S|gratitude|eid
36:40|K P|time|
36:58|S K|peace|
36:82|M|hope|
37:99|M|trust|travel
38:29|N|guidance|ramadan
39:10|P|patience|ramadan
39:53|K S|forgiveness hope|
40:44|K|trust|
40:55|A S|patience forgiveness|
40:60|N|closeness|
41:30|N|peace hope|
41:33|M|kindness|
41:34|P|kindness|
42:19|N|kindness peace|
42:25|K|forgiveness|
42:28|P|hope|
42:43|P|patience forgiveness|
46:13|N|peace|
47:7|M|effort|
48:4|S|peace|
49:10|P S|kindness family|
50:16|K S|closeness|
50:39|A P|patience|
51:17-18|K|forgiveness prayer|lastten
51:50|N|closeness|
51:56|M|closeness|
51:58|M|trust|
52:48-49|K A|patience|
53:39|M|effort|
54:17|M A|guidance|
55:1-4|M|gratitude|
55:13|P M|gratitude|
55:26-27|P|time|
55:60|P S|kindness|
57:3|K|closeness|
59:18|S P|time effort|
59:22|K|closeness|
59:24|N|closeness|
61:13|M|hope|
62:9|||friday
62:10|||friday
63:9|P|time|
64:11|N S|trust patience|
64:16|P|effort|
65:3|N|trust|
65:7|P|hope|
67:1-2|K|time|
67:13|K|closeness|
67:15|M|effort|travel
70:5|N P|patience|
73:6|K|prayer|lastten
73:8|A|closeness|
73:9|A S|trust|
74:7|N|patience|
76:8-9|S|kindness|ramadan
76:25-26|A K|prayer closeness|
78:9-11|K A|time peace|
84:6|M|effort|
85:14|K|forgiveness closeness|
87:1|A|gratitude|
87:14-15|N A|prayer|
89:1-5|A|time|
89:27-30|S K|peace|
90:4|M|effort|
91:1-4|A P|time|
91:9-10|P|effort|
92:1-4|K A|time|
92:5-7|P|kindness|
93:1-3|A M|hope peace|
93:3-5|K N S|hope peace|
93:6-8|P|hope gratitude|
93:9-11|P|kindness gratitude|
94:1-4|N|hope|
94:5-6|N M|patience hope|
94:7-8|M|effort|
95:4|M|gratitude|
96:1-5|M A|guidance effort|
97:3|||ramadan lastten
99:7-8|M P|effort|
103:1-3|P|time patience|
108:1-3||gratitude|eid hajj
110:3|K|forgiveness gratitude|
112:1-4|K S|closeness|
113:1|A|peace|
114:1|K|peace|`.trim().split('\n').map((l) => l.split('|'));

const MAX_AR = 215, MAX_TR = 252;
const digits = (n) => [...String(n)].map((d) => String.fromCharCode(0x0660 + +d)).join('');
const sup = (n) => [...String(n)].map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]).join('');
const seen = new Set();
const verses = PICKS.map(([r, w, th, sp]) => {
  if (seen.has(r)) throw new Error('Référence en double ' + r); seen.add(r);
  const [s, range] = r.split(':'), [a, b = a] = range.split('-').map(Number);
  const cf = fr[s - 1], ce = en[s - 1], idx = Array.from({ length: b - a + 1 }, (_, i) => a + i);
  for (const i of idx) {
    if (cf.verses[i - 1]?.id !== i || ce.verses[i - 1]?.id !== i) throw new Error('Référence introuvable ' + r);
    if (cf.verses[i - 1].text !== ce.verses[i - 1].text) throw new Error('Texte arabe incohérent ' + r);
  }
  // Plusieurs versets à la suite : chacun garde son numéro, le texte n'est jamais recousu.
  const join = (get, mark) => (idx.length === 1 ? get(idx[0]) : idx.map((i) => mark(get(i), i)).join(' '));
  const v = {
    r, s: +s, a, ...(b > a ? { b } : {}),
    ar: join((i) => arabic(cf.verses[i - 1].text), (t, i) => `${t} \u06DD${digits(i)}`),
    fr: join((i) => cf.verses[i - 1].translation, (t, i) => `${sup(i)} ${t}`),
    en: join((i) => ce.verses[i - 1].translation, (t, i) => `${sup(i)} ${t}`),
    name: cf.transliteration, nameFr: cf.translation, nameEn: ce.translation,
    w: w.replace(/\s+/g, ''), t: th.split(' ').filter(Boolean), o: sp.split(' ').filter(Boolean),
  };
  if (v.ar.length > MAX_AR || v.fr.length > MAX_TR || v.en.length > MAX_TR) throw new Error(`Trop long pour un widget : ${r} (${v.ar.length}/${v.fr.length}/${v.en.length})`);
  return v;
});
writeFileSync(new URL('../src/data/verses.json', import.meta.url), JSON.stringify(verses));

const dir = new URL('../public/quran/', import.meta.url);
mkdirSync(dir, { recursive: true });
const index = fr.map((c, i) => ({ id: c.id, ar: c.name, name: c.transliteration, fr: c.translation, en: en[i].translation, type: c.type, n: c.total_verses }));
writeFileSync(new URL('../src/data/surahs.json', import.meta.url), JSON.stringify(index));
writeFileSync(new URL('../src/data/meta.json', import.meta.url), JSON.stringify({ bismillah: arabic(fr[0].verses[0].text) }));
fr.forEach((c, i) => writeFileSync(new URL(`${c.id}.json`, dir),
  JSON.stringify(c.verses.map((v, j) => [arabic(v.text), v.translation, en[i].verses[j].translation]))));

// Index de recherche plein texte : référence, français, anglais, arabe sans signes. Chargé à la première recherche.
const bare = (t) => t.normalize('NFD').replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08FF\u0640]/g, '').replace(/[\u0671\u0622\u0623\u0625]/g, '\u0627').replace(/\s+/g, ' ').trim();
writeFileSync(new URL('../public/search.txt', import.meta.url),
  fr.flatMap((c, i) => c.verses.map((v, j) => [`${c.id}:${v.id}`, v.translation, en[i].verses[j].translation, bare(v.text)].map((x) => x.replace(/[|\n]/g, ' ')).join('|'))).join('\n'));

// Les widgets embarquent les mêmes fichiers que l'app : une seule source, les mêmes réponses des deux côtés.
for (const f of ['verses', 'methods', 'zones', 'zonefixes', 'sky', 'moments']) copyFileSync(new URL(`../src/data/${f}.json`, import.meta.url), new URL(`../ios/App/NoorWidgets/Data/${f}.json`, import.meta.url));

const count = (k) => verses.filter((v) => v.w.includes(k)).length;
console.log(`${verses.length} passages (aube ${count('A')}, matin ${count('M')}, midi ${count('N')}, après-midi ${count('P')}, soir ${count('S')}, nuit ${count('K')})`);
