// Fabrique des milliers de cas au hasard avec le code de l'app. Le programme Swift doit retrouver les mêmes réponses.
import { readFileSync, writeFileSync } from 'node:fs';
import { loadCities } from '../../src/lib/cities.js';
import { METHODS, dayTimes } from '../../src/lib/prayer.js';
import { hijriOf } from '../../src/lib/hijri.js';
import { addDays, fmtTime, keyOf, offset, civil } from '../../src/lib/tz.js';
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
out.offsets = N(3000, () => { const tz = pick(list).tz, d = instantAt(); return { tz, t: sec(d), o: offset(tz, d), fr: fmtTime(d, tz, 'fr'), en: fmtTime(d, tz, 'en').replace(/[\u202f\u00a0]/g, ' '), day: keyOf(civil(d, tz)) }; });
out.moments = N(4000, () => {
  const p = place(), t = instantAt(), flags = ['track', 'pause', 'qada', 'monthu'].filter((f) => chance(f === 'pause' ? 0.1 : 0.5)), marks = {}, done = {}, weights = {};
  const c = civil(t, p.tz);
  for (const i of [-1, 0]) { const m = {}; for (const k of ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha']) if (chance(0.5)) m[k] = 1; marks[keyOf(addDays(c, i))] = m; }
  if (chance(0.3)) done.kahf = keyOf(addDays(c, chance(0.5) ? 1 : 0)); if (chance(0.3)) done.tasbih = `${keyOf(c)}:${pick(['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'])}`; if (chance(0.3)) weights[pick(['white', 'morning', 'kahf', 'duha'])] = pick([-60, -15, 3, 12]);
  const ctx = { madhab: chance(0.3) ? 'hanafi' : 'shafi', adjust: chance(0.2) ? 1 : 0, flags, marks, done, weights, hidden: {}, qada: 1 + Math.floor(rnd() * 9) };
  return { p, t: sec(t), ctx, m: momentsAt(p, t, ctx).map((m) => ({ id: m.id, p: m.p, from: sec(m.from), to: sec(m.to), key: m.key, k: m.prayer, count: m.count ? sec(m.count) : null, fr: Object.values(momentText(m, p, t, 'fr', ctx)), en: Object.values(momentText(m, p, t, 'en', ctx)).map((s) => s.replace(/[\u202f\u00a0]/g, ' ')) })) };
});
out.boundaries = N(60, () => { const p = place(), t = instantAt(); return { p, t: sec(t), hours: 36, b: boundaries(p, t, 36, {}).map(sec) }; });
out.verses = N(6000, () => { const p = place(), t = instantAt(), every = pick(['moment', 'moment', 'hour', 'day']), reason = chance(0.6) ? pick(Object.keys(THEME_OF)) : undefined, theme = chance(0.2) ? pick(THEMES) : undefined, max = chance(0.4) ? pick([90, 120, 200]) : 0, lang = pick(['fr', 'en']), adjust = chance(0.2) ? -1 : 0;
  const r = pickVerse({ place: p, date: t, every, reason, theme, max, lang, adjust, madhab: 'shafi' }); return { p, t: sec(t), every, reason: reason || null, theme: theme || null, max, lang, adjust, r: r.verse.r, why: r.why, w: r.window }; });
out.calls = N(250, () => { const a = place(), b = place(), t = instantAt(), w = callWindows(a, b, t, { madhab: 'shafi' }).best; return { a, b, t: sec(t), w: w ? [sec(w.from), sec(w.to)] : null }; });
out.sun = N(800, () => { const t = instantAt(), lat = rnd() * 140 - 70, lng = rnd() * 360 - 180, alt = sunAt(t, lat, lng).alt; return { t: sec(t), lat, lng, alt, sky: skyAt(alt) }; });
{ let s = { idx: 0, count: 0, total: 0, day: '', seq: true, finished: false }; out.dhikr = N(230, (_, i) => { const d = i < 150 ? '2026-12-22' : '2026-12-23'; s = plusOne(i === 120 ? { ...s, seq: false } : s, d); return { d, off: i === 120, s: [s.idx, s.count, s.total, s.finished] }; }); void fresh; }
writeFileSync(new URL('./cases.json', import.meta.url), JSON.stringify(out));
console.log(Object.entries(out).map(([k, v]) => `${k} ${v.length}`).join(', '));
