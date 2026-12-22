// Fabrique des milliers de cas au hasard avec le code de l'app. Le programme Swift doit retrouver les mêmes réponses.
import { readFileSync, writeFileSync } from 'node:fs';
import { loadCities } from '../../src/lib/cities.js';
import { METHODS, dayTimes } from '../../src/lib/prayer.js';
import { hijriOf } from '../../src/lib/hijri.js';
import { addDays, civil, dowOf, fmtTime, instant, keyOf, offset } from '../../src/lib/tz.js';
import { momentsAt, momentText, boundaries } from '../../src/lib/moments.js';
import { pickVerse, THEMES, THEME_OF } from '../../src/lib/verses.js';
import { callWindows } from '../../src/lib/call.js';
import { sunAt, skyAt } from '../../src/lib/sun.js';
import { plusOne, fresh } from '../../src/lib/dhikr.js';

let seed = 20261222; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const pick = (a) => a[Math.floor(rnd() * a.length)], chance = (p) => rnd() < p;
const list = await loadCities(async () => readFileSync(new URL('../../public/cities.txt', import.meta.url), 'utf8'));
const place = () => { const c = chance(0.5) ? list[Math.floor(rnd() * 800)] : pick(list); const p = { id: 'x', fr: c.fr, en: c.en, cc: c.cc, lat: c.lat, lng: c.lng, tz: c.tz };
  if (chance(0.3)) p.method = pick(Object.keys(METHODS)); if (chance(0.15)) p.adj = { fajr: Math.floor(rnd() * 9) - 4, dhuhr: Math.floor(rnd() * 9), maghrib: Math.floor(rnd() * 6) }; if (chance(0.08)) p.custom = { f: 10 + Math.floor(rnd() * 20) / 2, i: 10 + Math.floor(rnd() * 20) / 2 }; return p; };
const instantAt = () => new Date(Math.floor(Date.UTC(2026, 0, 1) / 1000 + rnd() * 4 * 365.25 * 86400) * 1000);
const day = () => addDays({ y: 2026, m: 1, d: 1 }, Math.floor(rnd() * 1461)), sec = (d) => Math.floor(+d / 1000);
const N = (n, f) => Array.from({ length: n }, f);

const out = {};
out.times = N(6000, () => { const p = place(), c = day(), madhab = chance(0.3) ? 'hanafi' : 'shafi'; return { p, c: keyOf(c), madhab, t: dayTimes(p, c, madhab).map(sec) }; });
// Des lieux extrêmes : cercle polaire, ligne de changement de date.
for (const [lat, lng, tz, cc] of [[69.65, 18.96, 'Europe/Oslo', 'NO'], [78.22, 15.65, 'Arctic/Longyearbyen', 'SJ'], [66.5, 25.7, 'Europe/Helsinki', 'FI'], [1.98, -157.47, 'Pacific/Kiritimati', 'KI'], [-13.83, -171.76, 'Pacific/Apia', 'WS'], [64.15, -21.94, 'Atlantic/Reykjavik', 'IS'], [-54.8, -68.3, 'America/Argentina/Ushuaia', 'AR'], [59.33, 18.07, 'Europe/Stockholm', 'SE']])
  for (let i = 0; i < 60; i++) for (const method of [undefined, 'moonsighting']) { const p = { id: 'x', fr: '', en: '', cc, lat, lng, tz, ...(method ? { method } : {}) }, c = day(); out.times.push({ p, c: keyOf(c), madhab: 'shafi', t: dayTimes(p, c, 'shafi').map(sec) }); }
out.hijri = N(1500, () => { const c = day(), adjust = Math.floor(rnd() * 5) - 2, h = hijriOf(c, adjust); return { c: keyOf(c), adjust, h: [h.day, h.month, h.year] }; });
out.offsets = N(3000, () => { const tz = pick(list).tz, d = instantAt(); return { tz, t: sec(d), o: offset(tz, d), fr: fmtTime(d, tz, 'fr'), en: fmtTime(d, tz, 'en'), day: keyOf(civil(d, tz)) }; });
out.moments = N(4000, () => {
  const p = place(), t = instantAt(), flags = ['track', 'pause', 'qada', 'monthu'].filter((f) => chance(f === 'pause' ? 0.1 : 0.5)), marks = {}, done = {}, weights = {};
  const c = civil(t, p.tz);
  for (const i of [-1, 0]) { const m = {}; for (const k of ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha']) if (chance(0.5)) m[k] = 1; marks[keyOf(addDays(c, i))] = m; }
  if (chance(0.3)) done.kahf = keyOf(addDays(c, chance(0.5) ? 1 : 0)); if (chance(0.3)) done.tasbih = `${keyOf(c)}:${pick(['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'])}`; if (chance(0.3)) weights[pick(['white', 'morning', 'kahf', 'duha'])] = pick([-60, -15, 3, 12]);
  const ctx = { madhab: chance(0.3) ? 'hanafi' : 'shafi', adjust: chance(0.2) ? 1 : 0, flags, marks, done, weights, hidden: {}, qada: 1 + Math.floor(rnd() * 9) };
  return { p, t: sec(t), ctx, m: momentsAt(p, t, ctx).map((m) => ({ id: m.id, p: m.p, from: sec(m.from), to: sec(m.to), key: m.key, k: m.prayer, count: m.count ? sec(m.count) : null, fr: Object.values(momentText(m, p, t, 'fr', ctx)), en: Object.values(momentText(m, p, t, 'en', ctx)) })) };
});
out.boundaries = N(60, () => { const p = place(), t = instantAt(); return { p, t: sec(t), hours: 36, b: boundaries(p, t, 36, {}).map(sec) }; });
out.verses = N(6000, () => { const p = place(), t = instantAt(), every = pick(['moment', 'moment', 'hour', 'day']), reason = chance(0.6) ? pick(Object.keys(THEME_OF)) : undefined, theme = chance(0.2) ? pick(THEMES) : undefined, max = chance(0.4) ? pick([90, 120, 200]) : 0, lang = pick(['fr', 'en']), adjust = chance(0.2) ? -1 : 0;
  const r = pickVerse({ place: p, date: t, every, reason, theme, max, lang, adjust, madhab: 'shafi' }); return { p, t: sec(t), every, reason: reason || null, theme: theme || null, max, lang, adjust, r: r.verse.r, why: r.why, w: r.window }; });
out.calls = N(250, () => { const a = place(), b = place(), t = instantAt(), w = callWindows(a, b, t, { madhab: 'shafi' }).best; return { a, b, t: sec(t), w: w ? [sec(w.from), sec(w.to)] : null }; });
out.sun = N(800, () => { const t = instantAt(), lat = rnd() * 140 - 70, lng = rnd() * 360 - 180, alt = sunAt(t, lat, lng).alt; return { t: sec(t), lat, lng, alt, sky: skyAt(alt) }; });
{ let s = { idx: 0, count: 0, total: 0, day: '', seq: true, finished: false }; out.dhikr = N(230, (_, i) => { const d = i < 150 ? '2026-12-22' : '2026-12-23'; s = plusOne(i === 120 ? { ...s, seq: false } : s, d); return { d, off: i === 120, s: [s.idx, s.count, s.total, s.finished] }; }); void fresh; }
// Rappels et réveil : ce que l'iPhone doit programmer, à partir du même état que l'app écrit pour lui.
out.reminders = N(400, () => {
  const near = list.slice(0, 900), here = { ...place(), id: 'h' }, kin = { ...pick(near), id: 'k', bell: true, label: 'Maman' }, now = new Date(chance(0.4) ? Date.UTC(2027, 1, 5) + rnd() * 30 * 86400000 : +instantAt()), adjust = chance(0.2) ? 1 : 0, madhab = chance(0.3) ? 'hanafi' : 'shafi';
  const before = pick([0, 0, 10]), keys = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'], prayers = Object.fromEntries(keys.filter(() => chance(0.6)).map((k) => [k, { on: chance(0.8), before, last: chance(0.4) }]));
  const remind = { prayers, verse: chance(0.5) ? { on: true, prayer: chance(0.5) ? pick(keys) : '', after: 10, at: 450 } : { on: false }, kahf: chance(0.5), alarm: { on: chance(0.6), mode: pick(['last', 'fajr', 'suhoor']), minutes: pick([20, 45]) } };
  const flags = ['pause', 'monthu'].filter((f) => chance(f === 'pause' ? 0.15 : 0.5)), pausing = flags.includes('pause'), c0 = civil(now, here.tz), marks = {}, done = {}, want = [], M = 60000, at = (c, mi) => +instant({ y: c.y, m: c.m, d: c.d, h: 0, mi }, here.tz);
  for (const k of keys) if (chance(0.3)) (marks[keyOf(c0)] ||= {})[k] = 1;
  for (let i = 0; i < 9; i++) {
    const c = addDays(c0, i), k = keyOf(c), t = dayTimes(here, c, madhab), five = { fajr: +t[0], dhuhr: +t[2], asr: +t[3], maghrib: +t[4], isha: +t[5] }, end = { fajr: +t[1], dhuhr: +t[3], asr: +t[4], maghrib: +t[5] };
    if (!pausing) {
      for (const p of keys) { const o = prayers[p]; if (!o) continue; if (o.on) { want.push([`at-${k}-${p}`, five[p]]); if (before) want.push([`before-${k}-${p}`, five[p] - before * M]); } if (o.last && p !== 'isha' && !marks[k]?.[p]) want.push([`last-${k}-${p}`, end[p] - 30 * M]); }
      const n = addDays(c, 1), w = dowOf(n); if (flags.includes('monthu') && (w === 1 || w === 4) && hijriOf(n, adjust).month !== 9) want.push([`fast-${k}`, Math.max(five.isha + 15 * M, at(c, 1230))]);
    }
    if (remind.kahf && dowOf(c) === 5) want.push([`kahf-${k}`, Math.max(five.fajr + 40 * M, at(c, 540))]);
    if (remind.verse.on) want.push([`verse-${k}`, remind.verse.prayer ? five[remind.verse.prayer] + 10 * M : at(c, 450)]);
    const kc = addDays(civil(now, kin.tz), i); if (hijriOf(kc, adjust).month === 9) want.push([`iftar-k-${keyOf(kc)}`, +dayTimes(kin, kc, madhab)[4]]);
  }
  const alarm = []; if (remind.alarm.on && !pausing) for (let i = 0; i <= 7 && alarm.length < 7; i++) { const t = dayTimes(here, addDays(c0, i), madhab), x = remind.alarm.mode === 'fajr' ? +t[0] : remind.alarm.mode === 'suhoor' ? +t[0] - remind.alarm.minutes * M : +t[1] - remind.alarm.minutes * M; if (x > +now) alarm.push(sec(x)); }
  // Le message de relance : juste après le dernier rappel quotidien, ou six heures après le dernier réveil.
  const ready = want.filter(([, x]) => x > +now).sort((a, b) => a[1] - b[1]).map(([a, b]) => [a, sec(b)]);
  const daily = remind.verse.on || (!pausing && Object.values(prayers).some((o) => o.on || o.last)), ends = [];
  if (daily && ready.length) ends.push(ready.at(-1)[1] + 60); if (alarm.length) ends.push(alarm.at(-1) + 6 * 3600);
  if (ends.length) ready.push(['renew', Math.min(...ends)]);
  return { state: { v: 2, lang: pick(['fr', 'en']), name: '', here: 'h', follow: false, phoneZone: here.tz, places: [here, kin], madhab, adjust, sunset: true, every: 'moment', reason: null, flags, weights: {}, hidden: {}, qada: 0, remind }, marks, done, t: sec(now), alarm,
    want: ready };
});
writeFileSync(new URL('./cases.json', import.meta.url), JSON.stringify(out));
console.log(Object.entries(out).map(([k, v]) => `${k} ${v.length}`).join(', '));
