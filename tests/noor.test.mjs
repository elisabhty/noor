import { QUESTIONS } from './questions.mjs';
import { DOUBTS, ORDER, RAKAT, buildPrayer, heard, perDay, share, slotKey, timesIn, wordFor } from '../src/lib/salah.js';
// npm test. Vérifie ce qui se voit : heures publiées, fuseaux, moments, questions, reprise des données de la première version.
import test from 'node:test';
import assert from 'node:assert/strict';

const box = new Map();
globalThis.localStorage = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, String(v)), removeItem: (k) => box.delete(k) };
globalThis.window ??= globalThis;
const { fmtTime, civil, diff, diffLabel, instant, offset, nextShift, fmtLeft } = await import('../src/lib/tz.js');
const { dayTimes, stateAt, hijriNow, METHODS } = await import('../src/lib/prayer.js');
const { hijriOf, untilRamadan } = await import('../src/lib/hijri.js');
const { momentsAt, momentText } = await import('../src/lib/moments.js');
const { pickVerse } = await import('../src/lib/verses.js');
const { callWindows } = await import('../src/lib/call.js');
const { flightPrayers } = await import('../src/lib/flight.js');
const { calibrate } = await import('../src/lib/calibrate.js');
const { qibla } = await import('../src/lib/qibla.js');
const { planQada } = await import('../src/lib/fasting.js');
const { parseLink } = await import('../src/lib/links.js');
const { REASONS } = await import('../src/lib/journey.js');
const { TOPICS } = await import('../src/lib/topics.js');
const { readFileSync } = await import('node:fs');

const P = (fr, lat, lng, tz, cc, extra = {}) => ({ id: fr, fr, en: fr, lat, lng, tz, cc, ...extra });
const paris = P('Paris', 48.8534, 2.3488, 'Europe/Paris', 'FR'), casa = P('Casablanca', 33.5883, -7.6114, 'Africa/Casablanca', 'MA'), mtl = P('Montréal', 45.5088, -73.5878, 'America/Toronto', 'CA'), mecque = P('La Mecque', 21.4267, 39.8261, 'Asia/Riyadh', 'SA');
const day = (y, m, d) => ({ y, m, d }), show = (p, c, m) => dayTimes(p, c, m).map((t) => fmtTime(t, p.tz, 'fr')).join(' ');

test('Casablanca le 22 décembre 2026 : heures publiées par le ministère marocain', () => assert.equal(show(casa, day(2026, 12, 22)), '5:57 7:31 12:34 15:09 17:32 18:51'));
test('Le Maroc est à GMT depuis le 20 septembre 2026', () => { assert.equal(offset('Africa/Casablanca', new Date('2026-12-22T12:00Z')), 0); assert.equal(offset('Africa/Casablanca', new Date('2026-07-01T12:00Z')), 60); });
test('Une heure s’affiche dans le fuseau de son lieu', () => { const t = dayTimes(mtl, day(2026, 12, 22))[4]; assert.equal(fmtTime(t, mtl.tz, 'fr'), '16:14'); assert.equal(fmtTime(t, paris.tz, 'fr'), '22:14'); assert.equal(fmtTime(t, 'Asia/Tokyo', 'en'), '6:14 AM'); });
test('Écart entre deux lieux', () => { const d = new Date('2026-12-22T15:20Z'); assert.equal(diffLabel(diff(casa.tz, paris.tz, d), 'fr'), '−1\u00a0h'); assert.equal(diffLabel(diff('Asia/Kolkata', paris.tz, d), 'fr'), '+4\u00a0h\u00a030'); });
test('Changement d’heure repéré la veille', () => { const s = nextShift('Europe/Paris', new Date('2027-03-27T12:00Z'), 2); assert.equal(s.delta, 60); assert.equal(s.at.toISOString(), '2027-03-28T01:00:00.000Z'); });
test('Durées lisibles', () => { assert.equal(fmtLeft(37 * 60000, 'fr'), '37\u00a0min'); assert.equal(fmtLeft(87 * 60000, 'fr'), '1\u00a0h\u00a027'); });
test('Kiritimati, de l’autre côté de la ligne de date : le bon jour', () => { const k = P('Kiritimati', 1.87, -157.36, 'Pacific/Kiritimati', 'KI'); for (const t of dayTimes(k, day(2026, 12, 22)).slice(0, 5)) assert.equal(civil(t, k.tz).d, 22); });
test('La nuit après le Maghrib, on est déjà au jour hégirien suivant', () => { assert.equal(hijriNow(paris, new Date('2026-12-22T15:20Z'), { adjust: 0, sunset: true }).day, 13); assert.equal(hijriNow(paris, new Date('2026-12-22T17:20Z'), { adjust: 0, sunset: true }).day, 14); });
test('Ramadan 1448 : le 8 février 2027', () => { assert.deepEqual([hijriOf(day(2027, 2, 8), 0).month, hijriOf(day(2027, 2, 8), 0).day], [9, 1]); assert.equal(untilRamadan(day(2026, 12, 22), 0), 48); });
test('Toutes les méthodes donnent six heures dans l’ordre, partout', () => { for (const id of Object.keys(METHODS)) for (const p of [paris, casa, mtl, mecque]) { const t = dayTimes({ ...p, method: id }, day(2027, 6, 21)); assert.ok(t.every((x, i) => !Number.isNaN(+x) && (!i || x > t[i - 1])), `${id} ${p.fr}`); } });

test('Les moments : heure de la prière, iftar, vendredi', () => {
  const ids = (iso, flags = [], marks = {}) => momentsAt(paris, new Date(iso), { madhab: 'shafi', flags, marks, done: {}, weights: {}, hidden: {} }).map((m) => m.id);
  assert.equal(ids('2026-12-22T13:44Z')[0], 'now'); assert.equal(ids('2027-02-18T16:40Z')[0], 'iftar'); assert.ok(ids('2026-12-25T10:05Z').includes('jumua') || ids('2026-12-25T10:05Z').includes('kahf'));
  assert.ok(!ids('2026-12-22T13:44Z', ['pause']).includes('now'), 'rien ne presse pendant une pause');
  const m = momentsAt(paris, new Date('2026-12-22T13:44Z'), { madhab: 'shafi', flags: [], marks: {}, done: {}, weights: {}, hidden: {} })[0];
  assert.equal(momentText(m, paris, new Date('2026-12-22T13:44Z'), 'fr').title, 'C’est l’heure d’Asr');
});
test('Le verset change avec le moment et ne revient pas deux jours de suite', () => { const at = (d) => pickVerse({ place: paris, date: new Date(d), every: 'moment', madhab: 'shafi', adjust: 0, lang: 'fr' }).verse.r; assert.notEqual(at('2026-12-22T08:00Z'), at('2026-12-22T19:30Z')); assert.notEqual(at('2026-12-22T19:30Z'), at('2026-12-23T19:30Z')); });
test('Appeler Montréal : ni la nuit, ni pendant une prière', () => { const { best } = callWindows(paris, mtl, new Date('2026-12-22T15:20Z'), { madhab: 'shafi' }); for (const [p, hi] of [[paris, 22.5], [mtl, 21.5]]) { const c = civil(best.from, p.tz); assert.ok(c.h >= 8 && c.h + c.mi / 60 < hi); } });
test('Un vol immobile retrouve les heures du lieu', () => { const dep = instant({ y: 2026, m: 12, d: 22, h: 12, mi: 0 }, paris.tz), f = flightPrayers({ from: paris, to: paris, dep, minutes: 480, madhab: 'shafi', cruise: 0 }), m = f.events.find((e) => e.key === 'maghrib'); assert.ok(Math.abs(m.at - dayTimes(paris, day(2026, 12, 22))[4]) < 180000); });
test('Caler sur la mosquée : méthode retrouvée, sinon angles mesurés, et les heures tombent juste', () => {
  assert.equal(calibrate(paris, day(2026, 12, 22), { fajr: '07:05', isha: '18:34' }).method, 'france15');
  for (const v of [{ fajr: '06:52', isha: '18:33' }, { fajr: '07:10' }, { fajr: '06:40', isha: '18:20', asr: '15:18' }]) { const r = calibrate(paris, day(2026, 12, 22), v), t = dayTimes({ ...paris, method: r.method, custom: r.custom || undefined, adj: r.adj }, day(2026, 12, 22), r.madhab), at = { fajr: 0, asr: 3, isha: 5 }; for (const k of Object.keys(v)) assert.equal(fmtTime(t[at[k]], paris.tz, 'fr').padStart(5, '0'), v[k], `${k} ${JSON.stringify(r)}`); }
});
test('Qibla de Paris : 119,2° et 4 496 km', () => { const q = qibla(paris); assert.ok(Math.abs(q.deg - 119.2) < 0.2); assert.equal(Math.round(q.km), 4496); });
test('Jours à rattraper : tous placés avant le Ramadan, jamais un Aïd', () => { const p = planQada({ left: 12, from: day(2026, 12, 22), place: paris, madhab: 'shafi', adjust: 0 }); assert.equal(p.list.length, 12); assert.ok(!p.late); for (const d of p.list) assert.ok(hijriOf(d.c, 0).month !== 9); });
test('Liens : seules les adresses connues ouvrent quelque chose', () => { assert.deepEqual(parseLink('noor://quran/18'), { tab: 'quran', surah: { id: 18, verse: undefined } }); assert.equal(parseLink('noor://place/mam').props.id, 'mam'); assert.equal(parseLink('noor://read/night?key=2026-12-22').props.doneKey, '2026-12-22'); for (const x of ['noor://evil', 'javascript:alert(1)', 'https://a.b', 'noor://quran/999']) { const r = parseLink(x); assert.ok(!r || !r.surah, x); } assert.equal(parseLink('noor://evil'), null); });
test('Chaque référence citée existe dans le Coran', () => { const n = JSON.parse(readFileSync(new URL('../src/data/surahs.json', import.meta.url))).map((s) => s.n); const refs = [...Object.values(REASONS).flatMap((r) => r.days.map((d) => d[0])), ...TOPICS.flatMap((t) => t.refs)]; for (const r of refs) { const [s, x] = r.split(':'), [a, b = a] = x.split('-').map(Number); assert.ok(a >= 1 && b >= a && b <= n[s - 1], r); } });

test('Première version : la ville, les réponses et les versets gardés sont repris', async () => {
  const { migrate, sharedState, get, set, addPlace, toggleMark, countDhikr, togglePause, importData, exportData } = await import('../src/lib/store.js');
  const s = migrate({ onboarded: true, lang: 'fr', name: 'Elisa', reason: 'peace', place: { name: 'Casablanca', lat: 33.5731, lng: -7.5898 }, method: 'mwl', favs: ['2:152'], dhikrTotal: 842, notif: true, moment: 'evening', hijriAdjust: 1, verseEvery: 'day' });
  assert.equal(s.places[0].tz, 'Africa/Casablanca'); assert.equal(s.places[0].method, 'mwl'); assert.equal(s.here, s.places[0].id); assert.deepEqual(s.favs, ['2:152']); assert.equal(s.dhikr.total, 842); assert.equal(s.remind.verse.at, 1260); assert.equal(s.adjust, 1); assert.equal(s.every, 'day');
  addPlace(paris, {}, true); addPlace(casa, { label: 'Maman' }); assert.equal(get().places.length, 2); assert.equal(get().here, get().places[0].id);
  toggleMark('2026-12-22', 'asr'); assert.ok(sharedState().flags.includes('track')); toggleMark('2026-12-22', 'asr'); assert.deepEqual(get().marks, {});
  set({ dhikr: { idx: 0, count: 0, total: 0, day: '', seq: true, finished: false } }); for (let i = 0; i < 99; i++) countDhikr(); assert.equal(get().dhikr.finished, false); assert.equal(countDhikr().ended, true); assert.equal(get().dhikr.total, 100);
  togglePause(); assert.ok(sharedState().flags.includes('pause')); togglePause(); assert.ok(!sharedState().flags.includes('pause'));
  const copy = exportData(); set({ name: 'x' }); assert.ok(importData(copy)); assert.notEqual(get().name, 'x'); assert.equal(importData('{"a":1}'), false);
});
test('Demande à Noor : heures, appels, sentiments, détresse', async () => {
  const { ask } = await import('../src/lib/ask.js'), { loadCities } = await import('../src/lib/cities.js');
  globalThis.fetch = async (u) => ({ ok: true, text: async () => readFileSync(new URL(`../public/${u.replace('./', '')}`, import.meta.url), 'utf8') });
  await loadCities();
  const here = { ...paris, id: 'par' }, mam = { ...casa, id: 'mam', label: 'Maman' }, q = (t, lang = 'fr') => ask(t, { now: new Date('2026-12-22T15:20Z'), lang, here, places: [here, mam], madhab: 'shafi', adjust: 0, sunset: true });
  assert.equal(q('Quand appeler maman ?').kind, 'call'); assert.equal(q('maghrib à djakarta demain').big, '18:08'); assert.equal(q('quelle heure est-il à montréal').big, '10:20'); assert.equal(q('je suis triste').kind, 'topic'); assert.equal(q('what time is fajr tomorrow', 'en').kind, 'prayer');
  for (const t of ['je veux mourir', 'j’ai envie d’en finir', 'j’ai envie de disparaître', 'je me scarifie', 'I want to kill myself', 'I don’t want to be alive']) assert.equal(q(t, t.startsWith('I') ? 'en' : 'fr').kind, 'crisis', t);
  for (const t of ['j’ai peur de mourir', 'ma grand-mère va mourir', 'comment vivre sa foi']) assert.notEqual(q(t).kind, 'crisis', t);
});

test('Demande à Noor : les questions de celles et ceux qui apprennent à prier', async () => {
  const { ask } = await import('../src/lib/ask.js'), { loadCities } = await import('../src/lib/cities.js');
  await loadCities(async () => readFileSync(new URL('../public/cities.txt', import.meta.url), 'utf8'));
  const maman = { ...casa, id: 'mam', label: 'Maman' }, ctx = (q) => ({ now: new Date('2026-12-22T15:20:00Z'), lang: /^(how|what|i )/.test(q) ? 'en' : 'fr', here: paris, places: [paris, maman], madhab: 'shafi', adjust: 0, sunset: true }), wrong = [];
  for (const [q, want] of QUESTIONS) {
    const r = ask(q, ctx(q)), got = r.kind !== 'salah' ? r.kind : r.ruling ? 'ruling' : r.doubt ? `doubt:${r.doubt.id}` : r.learn ? `learn:${r.learn}` : r.word ? `word:${r.word}` : r.term ? `term:${r.term.t}` : `phrase:${r.phrase}`;
    if (got !== want) wrong.push(`${q} : ${got} au lieu de ${want}`);
  }
  assert.deepEqual(wrong, []);
});
test('La prière : le bon nombre de rak’at, de prosternations et de saluts', () => {
  for (const [k, n] of Object.entries(RAKAT)) { const { steps } = buildPrayer(k), c = (f) => steps.filter(f).length; assert.equal(c((x) => x.pose === 'prostrate'), n * 2); assert.equal(c((x) => x.say.includes('fatiha')), n); assert.equal(c((x) => x.say.includes('ikhlas')), 2); assert.equal(c((x) => x.say.includes('tashahhud')), n > 2 ? 2 : 1); assert.equal(c((x) => x.say[0] === 'salam'), 2); }
  assert.equal(buildPrayer('isha', { travel: true }).n, 2); assert.equal(buildPrayer('maghrib', { travel: true }).n, 3); assert.equal(buildPrayer('fajr', { school: 'maliki' }).steps.filter((x) => x.say[0] === 'salam').length, 1);
  assert.ok(buildPrayer('fajr', { seated: true }).steps.every((x) => x.pose.startsWith('chair')));
});
test('Le mot de ta prière : dix mots font plus de la moitié, et chaque mot est vraiment dans la prière visée', () => {
  assert.equal(timesIn('sirat', 'fajr'), 4); assert.equal(perDay('alamin'), 17); // « chemin » deux fois et « mondes » une fois par Al-Fatiha
  assert.ok(share(Object.fromEntries(ORDER.slice(0, 10).map((w) => [w, { n: 3, at: 0 }]))) > 0.5);
  assert.equal(share(Object.fromEntries(ORDER.map((w) => [w, { n: 3, at: 0 }]))), 1); // rien n'est oublié : on peut arriver à 100 %
  let w = {}; for (let p = 1800; p < 1800 + 5 * 45; p++) { const id = wordFor(w, p); assert.ok(timesIn(id, slotKey(p)) > 0); w = heard(w, id, p); }
  assert.ok(share(w) > 0.85);
});
test('Chaque question a une réponse, et une source ou un avis à demander', () => { for (const d of DOUBTS) { assert.ok(d.a[0] && d.a[1]); assert.ok(d.src || d.window); for (const r of d.refs || []) assert.match(r, /^\d+:\d+$/); } });
