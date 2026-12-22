// La prière elle-même : ses étapes, ses mots, et le mot à écouter dans la prochaine.
// Tout est calculé à partir de src/data/salah.json : combien de fois tu dis un mot dans Maghrib, et quelle part de ta prière tu comprends.
import data from '../data/salah.json' with { type: 'json' };
import { FIVE, stateAt } from './prayer.js';
import { addDays, civil, daysBetween, keyOf } from './tz.js';
import { norm } from './cities.js';

export const { phrases: PHRASES, lex: LEX, wudu: WUDU, doubts: DOUBTS, schools: SCHOOLS, glossary: GLOSSARY } = data;
export const RAKAT = { fajr: 2, dhuhr: 4, asr: 4, maghrib: 3, isha: 4 };
export const SHORT = ['ikhlas', 'kawthar', 'asr']; // les sourates proposées après Al-Fatiha
export const joinTr = (words, i) => words.map((w) => w.tr[i]).join(' ').replace(/ ?-/g, '\u2011'); // tiret insécable : on ne coupe pas un mot en fin de ligne
export const lineAr = (l) => l.w.map((w) => w.ar).join(' ');
const aloud = (key, r) => key === 'fajr' || ((key === 'maghrib' || key === 'isha') && r <= 2);

// Assis, sur une chaise ou au sol : les mêmes mots, des gestes plus petits.
const CHAIR = { raise: 'chairraise', fold: 'chair', stand: 'chair', sit: 'chair', bow: 'chairbow', prostrate: 'chairlow', right: 'chair', left: 'chair' };
// Les étapes d'une prière faite seul. school : '' | 'maliki' | 'hanafi' | 'shafii' | 'hanbali' ; surah : la sourate courte choisie.
export function buildPrayer(key, { school = '', travel = false, surah = 'ikhlas', easy = false, seated = false } = {}) {
  const n = travel && RAKAT[key] === 4 ? 2 : RAKAT[key], arms = school === 'maliki' ? 'stand' : 'fold', steps = [];
  const add = (r, pose, say, more = {}) => steps.push({ r, pose: seated ? CHAIR[pose] || pose : pose, was: pose, say, ...more });
  for (let r = 1; r <= n; r++) {
    const loud = aloud(key, r);
    // On lève les mains au début ; en se relevant pour la troisième rak'a, les chaféites et les hanbalites aussi.
    add(r, r === 1 || (r === 3 && (school === 'shafii' || school === 'hanbali')) ? 'raise' : 'stand', ['takbir'], r === 1 ? { start: true } : { up: true });
    if (r === 1 && school !== 'maliki' && !easy) add(r, arms, ['opening']);
    add(r, arms, ['fatiha', 'amin'], { loud });
    if (r <= 2) add(r, arms, [surah], { loud });
    add(r, 'bow', ['bow'], { takbir: true });
    add(r, 'stand', ['rise', 'praise']);
    add(r, 'prostrate', ['prostrate'], { takbir: true, sujud: 1 });
    add(r, 'sit', ['between'], { takbir: true });
    add(r, 'prostrate', ['prostrate'], { takbir: true, sujud: 2 });
    if (r === 2 && n > 2) add(r, 'sit', ['tashahhud'], { takbir: true, middle: true });
    if (r === n) { add(r, 'sit', ['tashahhud'], { takbir: true, last: true }); add(r, 'sit', ['ibrahim']); add(r, 'right', ['salam']); if (school !== 'maliki') add(r, 'left', ['salam']); }
  }
  return { key, n, steps };
}
export const timesOf = (id) => PHRASES[id].times || 1;

// Combien de fois chaque mot revient. On compte la version de base : une sourate courte, trois « gloire à mon Seigneur », deux saluts, sans l'ouverture.
const count = {}, BASE = Object.fromEntries(FIVE.map((k) => [k, buildPrayer(k, { easy: true })]));
for (const k of FIVE) {
  const c = {}; let total = 0;
  const eat = (id, x) => PHRASES[id].lines.forEach((l) => l.w.forEach((w) => { if (w.id) { total += x; c[w.id] = (c[w.id] || 0) + x; } }));
  for (const s of BASE[k].steps) { if (s.takbir) eat('takbir', 1); s.say.forEach((id) => eat(id, timesOf(id))); }
  count[k] = { total, words: c };
}
export const timesIn = (word, key) => count[key].words[word] || 0;
const DAY = {}; let dayTotal = 0;
for (const k of FIVE) { dayTotal += count[k].total; for (const [w, x] of Object.entries(count[k].words)) DAY[w] = (DAY[w] || 0) + x; }
export const perDay = (word) => DAY[word] || 0;
// Du mot le plus fréquent au plus rare : chaque mot appris éclaire le plus possible de la prière.
// Les petits mots de liaison passent un peu après les mots qui portent le sens.
const SMALL = new Set(['sur', 'li', 'la', 'an', 'al', 'kama', 'inna', 'alladhi', 'kana', 'illa', 'huwa', 'ghayr']), rank = (w) => DAY[w] * (SMALL.has(w) ? 0.6 : 1);
export const ORDER = Object.keys(LEX).filter((w) => DAY[w]).sort((a, b) => rank(b) - rank(a));
export const whereIs = (word, key) => { const seen = new Set(); return BASE[key].steps.flatMap((s) => [...(s.takbir ? ['takbir'] : []), ...s.say]).filter((id) => !seen.has(id) && seen.add(id) && PHRASES[id].lines.some((l) => l.w.some((w) => w.id === word))); };

// --- Le mot de ta prière
// Un mot par prière. Il revient de plus en plus tard : à la prière suivante, puis le lendemain, trois jours, une semaine.
const GAP = [0, 1, 2, 5, 15, 35];
export const KNOWN = 3, SURE = 6; // compris après trois écoutes ; acquis après six
// Les mots que tout le monde connaît déjà : on ne part pas de zéro.
export const START = Object.fromEntries(['allah', 'salam', 'muhammad', 'amin'].map((w) => [w, { n: SURE, at: 0 }]));
export const slot = (at, key, tz) => { const c = civil(at, tz); return daysBetween({ y: 2026, m: 1, d: 1 }, c) * 5 + FIVE.indexOf(key); };
export const slotKey = (p) => FIVE[((p % 5) + 5) % 5];
// « 2026-12-22:asr », comme NoorWordNow.slot côté iPhone.
export const slotName = (p) => (p < 0 ? '' : `${keyOf(addDays({ y: 2026, m: 1, d: 1 }, Math.floor(p / 5)))}:${slotKey(p)}`);
export const isKnown = (words, w) => (words[w]?.n || 0) >= KNOWN;
export const share = (words) => ORDER.reduce((a, w) => a + (isKnown(words, w) ? DAY[w] : 0), 0) / dayTotal;
export const knownCount = (words) => ORDER.filter((w) => isKnown(words, w)).length;

export function wordFor(words, p, limit = Infinity) {
  const key = slotKey(p), list = ORDER.slice(0, limit), here = (w) => timesIn(w, key) > 0;
  const due = list.filter((w) => { const x = words[w]; return x && x.n > 0 && x.n < SURE && x.at + GAP[x.n] <= p && here(w); }).sort((a, b) => (words[a].at + GAP[words[a].n]) - (words[b].at + GAP[words[b].n]) || ORDER.indexOf(a) - ORDER.indexOf(b));
  const fresh = list.filter((w) => words[w] && words[w].n > 0 && words[w].n < KNOWN).length, next = list.find((w) => !words[w]?.n && here(w));
  // Un nouveau mot tant que trois au plus sont en cours ; sinon on consolide.
  if (next && fresh < 3 && !(due.length && words[due[0]].at + GAP[words[due[0]].n] < p)) return next;
  return due[0] || next || list.filter((w) => here(w) && words[w]?.n < SURE).sort((a, b) => words[a].at - words[b].at)[0] || list.filter(here).sort((a, b) => (words[a]?.at || 0) - (words[b]?.at || 0))[0] || null;
}
export const heard = (words, w, p) => ({ ...words, [w]: { n: Math.min(SURE, (words[w]?.n || 0) + 1), at: p } });
export const already = (words, w, p) => ({ ...words, [w]: { n: SURE, at: p } });

// La prière visée : celle dont c'est l'heure si elle n'est pas encore faite, sinon la prochaine.
export function wordNow(s, place, now, limit) {
  const st = stateAt(place, now, s.madhab), cur = st.current, tz = place.tz, p0 = cur && slot(cur.at, cur.key, tz);
  const open = cur && now < st.end && !s.marks[keyOf(civil(cur.at, tz))]?.[cur.key] && (s.wordAt ?? -1) < p0, t = open ? cur : st.next, p = slot(t.at, t.key, tz);
  // La prière vient d'être cochée : c'est le moment de demander « l'as-tu entendu ? »
  const justDone = !open && cur && (s.wordAt ?? -1) < p0 && !!s.marks[keyOf(civil(cur.at, tz))]?.[cur.key];
  const use = justDone ? { p: p0, key: cur.key } : { p, key: t.key }, id = wordFor(s.words, use.p, limit);
  return id && { id, ...use, open: !!open, ask: justDone || !!open, times: timesIn(id, use.key) };
}
// Pour le widget : les prochains mots, si chacun est entendu. Il avance d'un cran à chaque « entendu ».
export function wordQueue(s, place, now, lang, limit, n = 8) {
  const first = wordNow(s, place, now, limit); if (!first) return [];
  const i = lang === 'fr' ? 0 : 1, out = []; let words = s.words;
  for (let k = 0; k < n; k++) {
    const p = first.p + k, id = k ? wordFor(words, p, limit) : first.id; if (!id) break;
    out.push({ id, ar: LEX[id].ar, tr: LEX[id].tr[i], mean: LEX[id].g[i], n: Object.fromEntries(FIVE.map((f) => [f, timesIn(id, f)])), pct: Math.round(share(words) * 100) });
    words = heard(words, id, p);
  }
  return out;
}

// --- Ma première prière : sept petites étapes, dans l'ordre.
export const PATH = [
  { id: 'wudu', min: 3, fr: 'Te préparer : les ablutions', en: 'Getting ready: wudu', go: ['wudu', {}] },
  { id: 'moves', min: 2, fr: 'Les gestes d’une prière', en: 'The movements of a prayer', go: ['pray', { mode: 'moves', prayer: 'fajr' }] },
  { id: 'short', min: 3, fr: 'Les trois phrases que tu répètes', en: 'The three phrases you repeat', go: ['phrase', { id: 'takbir', list: ['takbir', 'bow', 'prostrate'] }] },
  { id: 'fatiha', min: 8, fr: 'Al-Fatiha, verset après verset', en: 'Al-Fatiha, verse by verse', go: ['phrase', { id: 'fatiha' }] },
  { id: 'surah', min: 4, fr: 'Une sourate courte', en: 'A short surah', go: ['phrase', { id: 'ikhlas' }] },
  { id: 'end', min: 6, fr: 'La fin : tachahhoud et salut', en: 'The ending: tashahhud and salam', go: ['phrase', { id: 'tashahhud', list: ['tashahhud', 'ibrahim', 'salam'] }] },
  { id: 'first', min: 6, fr: 'Une prière entière, avec Noor', en: 'A full prayer, with Noor', go: ['pray', { mode: 'all', prayer: 'fajr' }] },
];
export const nextLesson = (s) => PATH.find((x) => !s.path.includes(x.id));
export const isLearning = (s) => s.pray === 'new' || s.pray === 'learning';

// --- Comprendre une question sur la prière. Renvoie { doubt } | { term } | { word } | { rakat } | { learn } ou null.
const inside = (n, k) => ` ${n} `.includes(` ${k} `) || (k.length > 9 && n.includes(k));
const MEANING = /\b(veut dire|signifie|signification|c est quoi|ca veut dire|sens de|definition|traduction de|what is|what s|mean|means|meaning|translate)\b/;
const COMPUTED = /\b(qibla|kibla|tahajjud|tahajjoud|qiyam|tarawih|taraweeh)\b/;
const PRAY = /\b(prier|prie|priere|prieres|salat|salah|pray|prayer|praying)\b/;
const flat = (t) => norm(t).replace(/ou/g, 'u').replace(/[^a-z]/g, '');
const RULING = /\b(ai je le droit|a t on le droit|on a le droit|j ai le droit|est ce permis|c est permis|est ce autorise|est ce halal|est ce haram|est ce que c est halal|est ce que c est haram|c est halal|c est haram|halal ou haram|c est un peche|est ce un peche|est ce que je peux|est ce qu on peut|dois je|faut il|suis je oblige|is it allowed|is it haram|is it halal|am i allowed|is it a sin|do i have to|can i pray|can i fast)\b/;
export function askSalah(n, prayerKey) {
  const best = DOUBTS.map((d) => ({ d, k: d.k.split(',').filter((k) => inside(n, k)).sort((a, b) => b.length - a.length)[0] })).filter((x) => x.k).sort((a, b) => b.k.length - a.k.length)[0];
  if (/\b(rak|raka|rakat|rakaa|rakaat|rakah|rakats|rakahs)\b/.test(n) && /\b(combien|how many|nombre)\b/.test(n) && !/\b(j ai|i have|oublie|forgot|doute)\b/.test(n)) return { rakat: prayerKey || null };
  if (best) return { doubt: best.d };
  if (RULING.test(n)) return { ruling: true }; // un avis religieux : Noor n'en donne pas
  if (/\b(ablution|ablutions|wudu|woudou|wudhu|woudhou|oudou)\b/.test(n) && !MEANING.test(n)) return { learn: 'wudu' };
  const term = GLOSSARY.find((g) => g.k.some((k) => inside(n, k)));
  if (MEANING.test(n)) {
    const rest = n.replace(MEANING, ' ').split(' ').filter((w) => !/^(que|qu|quoi|est|ce|c|le|la|les|l|un|une|mot|dans|a|the|word|does|do|what|in|of|s|en|arabe|arabic|et)$/.test(w) && w), q = flat(rest.join(''));
    if (term) return { term };
    const w = q.length > 1 && Object.entries(LEX).find(([id, x]) => { const t = flat(x.tr[0]), b = q.replace(/^(al|as|ar|ad|at)(?=[a-z]{3})/, ''); return [q, b].some((y) => id === y || t === y || (t.length > 3 && y.length <= t.length + 2 && y.startsWith(t))); });
    if (w) return { word: w[0] };
    const p = q.length > 4 && Object.entries(PHRASES).find(([, x]) => x.lines.some((l) => { const t = flat(joinTr(l.w, 0)); return t.startsWith(q) || flat(joinTr(l.w, 1)).startsWith(q); }));
    if (p) return { phrase: p[0] };
  }
  const at = [['bow', /\b(inclin|inclinaison|ruku|roukou|bow|bowing)/], ['prostrate', /\b(prostern|sujud|soujoud|prostrat)/], ['tashahhud', /\b(tachahhoud|tashahhud|tahiyat|tahiyyat|tachahud)/], ['ibrahim', /\b(ibrahimiya|ibrahimiyya|salat ibrahim)/], ['salam', /\b(salut|taslim)\b/], ['opening', /\b(ouverture de la priere|istiftah)\b/], ['rise', /\b(sami allah|samia|samiallah)/]].find(([, r]) => r.test(n));
  if (at && (/\b(dit|dire|disent|dis|say|said|reciter|recite|apprendre|learn|mots|words|quoi)\b/.test(n) || n.split(' ').length < 4)) return { phrase: at[0] };
  if (PRAY.test(n) && /\b(comment|apprendre|apprend|apprends|sais pas|savoir|debut|debuter|commencer|commence|premiere|etapes|how|learn|don t know|begin|beginner|start|first|teach|steps|enseigne|guide|convertir|converti|convertie|convert)\b/.test(n)) return { learn: 'pray' };
  if (/\b(me convertir|convertir a l islam|converti|convertie|reverti|revertie|nouveau musulman|nouvelle musulmane|new muslim|convert|revert|became muslim|devenir musulman|devenu musulman|devenue musulmane)\b/.test(n)) return { learn: 'pray' };
  if (term && n.split(' ').length <= 3 && !COMPUTED.test(n)) return { term }; // « qibla » ou « tahajjud » seuls : on calcule, on ne définit pas
  return null;
}
