// Le cerveau de Noor : à chaque instant, ce qui compte maintenant, une chose à la fois.
// Les règles sont dans moments.json ; le widget Swift (NoorMoments.swift) lit le même fichier et doit répondre pareil.
import data from '../data/moments.json' with { type: 'json' };
import { FIVE, PRAYER_KEYS, dayTimes, night, fastLength } from './prayer.js';
import { hijriOf, untilRamadan } from './hijri.js';
import { addDays, civil, dowOf, fmtCivil, fmtLeft, fmtTime, instant, keyOf } from './tz.js';

export const REFS = data.refs;
export const refText = (id, lang) => (REFS[id] ? REFS[id][lang === 'fr' ? 0 : 1] : '');
const NAMES = { fr: { fajr: 'Fajr', sunrise: 'Chourouq', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Icha' }, en: { fajr: 'Fajr', sunrise: 'Sunrise', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha' } };
export const prayerName = (k, lang) => NAMES[lang][k];
const MIN = 60000;

// Repères d'une journée civile du lieu, en millisecondes. « + » : le lendemain.
function anchorsOf(place, c, madhab) {
  const t = dayTimes(place, c, madhab), u = dayTimes(place, addDays(c, 1), madhab), n = night(place, c, madhab), a = {};
  PRAYER_KEYS.forEach((k, i) => { a[k] = +t[i]; a[`${k}+`] = +u[i]; });
  a.midnight = +n.midnight; a.lastthird = +n.lastThird;
  return a;
}
const endKey = { fajr: 'sunrise', dhuhr: 'asr', asr: 'maghrib', maghrib: 'isha', isha: 'midnight' };

// ctx : { madhab, adjust, flags: ['track', 'pause', 'qada', 'monthu'], marks: { jour: { prière: ts } }, done: { règle: clé }, weights, hidden, qada }
export function momentsAt(place, date, ctx = {}) {
  const now = +date, today = civil(date, place.tz), flags = ctx.flags || [], out = [];
  for (const shift of [-1, 0]) {
    const c = addDays(today, shift), day = keyOf(c), a = anchorsOf(place, c, ctx.madhab), marks = ctx.marks?.[day] || {};
    for (const r of data.rules) {
      if (r.need && !r.need.every((f) => flags.includes(f))) continue;
      if (r.no && r.no.some((f) => flags.includes(f))) continue;
      if (r.dow && !r.dow.includes(dowOf(c))) continue;
      if (r.hijri) {
        const h = hijriOf(addDays(c, r.hijri.shift || 0), ctx.adjust);
        if (r.hijri.m && !r.hijri.m.includes(h.month)) continue;
        if (r.hijri.d && !r.hijri.d.includes(h.day)) continue;
        if (r.hijri.not && r.hijri.not.includes(h.month)) continue;
      }
      const each = r.from[0] === 'each' || r.from[0] === 'end' ? FIVE.filter((k) => !r.skip?.includes(k)) : [null];
      for (const k of each) {
        const at = (x) => (x === 'each' ? a[k] : x === 'end' ? a[endKey[k]] : a[x]);
        let from = at(r.from[0]) + r.from[1] * MIN; const to = at(r.to[0]) + r.to[1] * MIN;
        if (r.notBefore) from = Math.max(from, +instant({ ...c, mi: r.notBefore }, place.tz));
        if (!(now >= from && now < to)) continue;
        if (k && r.mark === true && !marks[k]) continue;
        if (k && r.mark === false && marks[k]) continue;
        const key = r.done === 'each' ? `${day}:${k}` : r.done === 'next' ? keyOf(addDays(c, 1)) : day;
        if (r.done && ctx.done?.[r.id] === key) continue;
        if (ctx.hidden?.[r.id] === day) continue;
        const w = ctx.weights?.[r.id] || 0; if (w <= -45) continue;
        const count = r.count === 'end' ? a[endKey[k]] : r.count === 'prayer' ? a[k] : r.count ? a[r.count] : null;
        out.push({ id: r.id, p: r.p + w, from, to, key, day, prayer: k, act: r.act || null, ref: r.ref || null, icon: r.icon, count: count && new Date(count), rule: r, a, c });
      }
    }
  }
  return out.sort((x, y) => y.p - x.p || y.from - x.from);
}

// Texte d'un moment, dans la langue et à l'heure du lieu.
export function momentText(m, place, date, lang, ctx = {}) {
  const h = hijriOf(m.c, ctx.adjust), T = (ms) => fmtTime(ms, place.tz, lang);
  const days = (n) => (lang === 'fr' ? `${n} jour${n > 1 ? 's' : ''}` : `${n} day${n > 1 ? 's' : ''}`);
  const v = {
    prayer: m.prayer && prayerName(m.prayer, lang), of: m.prayer && (m.prayer === 'asr' || m.prayer === 'isha' ? `d’${prayerName(m.prayer, 'fr')}` : `de ${prayerName(m.prayer, 'fr')}`), end: m.prayer && T(m.a[endKey[m.prayer]]), left: m.count && fmtLeft(m.count - date, lang),
    fajr: T(m.a.fajr), 'fajr+': T(m.a['fajr+']), dhuhr: T(m.a.dhuhr), maghrib: T(m.a.maghrib), white: h.day - 12,
    tomorrow: fmtCivil(addDays(m.c, 1), lang, { weekday: 'long' }), 'fast+': fmtLeft(fastLength(place, addDays(m.c, 1), ctx.madhab), lang),
    qada: days(ctx.qada || 0), ramadan: days(untilRamadan(m.c, ctx.adjust)),
  };
  const fill = (s) => s.replace(/\{([a-z+]+)\}/g, (_, k) => v[k] ?? '');
  const [title, sub] = m.rule[lang];
  return { title: fill(title), sub: fill(sub), source: refText(m.ref, lang) };
}

// Tous les instants où la réponse peut changer (pour les widgets et les tests).
export function boundaries(place, from, hours, ctx = {}) {
  const set = new Set(), start = civil(from, place.tz);
  for (let i = -1; i <= Math.ceil(hours / 24) + 1; i++) {
    const a = anchorsOf(place, addDays(start, i), ctx.madhab);
    for (const r of data.rules) for (const [n, off] of [r.from, r.to]) {
      const keys = n === 'each' ? FIVE : n === 'end' ? FIVE.map((k) => endKey[k]) : [n];
      for (const k of keys) set.add(a[k] + off * MIN);
      if (r.notBefore && n === r.from[0]) set.add(+instant({ ...addDays(start, i), mi: r.notBefore }, place.tz));
    }
  }
  return [...set].filter((t) => t > +from && t < +from + hours * 3600000).sort((x, y) => x - y);
}
