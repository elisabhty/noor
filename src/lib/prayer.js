// Heures de prière d'un lieu : son jour, son fuseau, la méthode de son pays, et les minutes calées sur ta mosquée.
import { Coordinates, CalculationMethod, PrayerTimes, Madhab, HighLatitudeRule, PolarCircleResolution, Rounding } from 'adhan';
import data from '../data/methods.json' with { type: 'json' };
import { addDays, civil, daysBetween, keyOf } from './tz.js';
import { hijriOf } from './hijri.js';

export const METHODS = data.methods;
export const PRAYER_KEYS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
export const FIVE = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

export const methodId = (place) => (place.method && METHODS[place.method] ? place.method : data.countries[place.cc] || data.default);

function params(id, place, madhab, c) {
  const m = METHODS[id];
  const p = m.moon ? CalculationMethod.MoonsightingCommittee() : CalculationMethod.Other();
  p.fajrAngle = m.f; p.ishaAngle = m.i || 0; p.maghribAngle = m.m || 0;
  p.ishaInterval = m.ramadanInt && hijriOf(c).month === 9 ? m.ramadanInt : m.int || 0;
  if (place.custom) { p.fajrAngle = place.custom.f; p.ishaAngle = place.custom.i; p.ishaInterval = 0; } // angles retrouvés sur l'affiche de la mosquée
  p.methodAdjustments = { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0, ...m.adj };
  p.adjustments = { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0, ...place.adj };
  p.rounding = m.round === 'up' ? Rounding.Up : Rounding.Nearest;
  p.madhab = madhab === 'hanafi' ? Madhab.Hanafi : Madhab.Shafi;
  // Au nord (et au sud) la nuit d'été devient trop courte pour certains angles : on borne par une part de la nuit.
  p.highLatitudeRule = Math.abs(place.lat) > 48 ? HighLatitudeRule.TwilightAngle : HighLatitudeRule.MiddleOfTheNight;
  p.polarCircleResolution = PolarCircleResolution.AqrabBalad;
  return p;
}

const cache = new Map();
// Les six heures (fajr, lever, dhuhr, asr, maghrib, icha) d'une journée civile du lieu.
export function dayTimes(place, c, madhab = 'shafi', id = methodId(place)) {
  const key = `${place.lat},${place.lng},${place.tz},${id},${madhab},${place.adj ? JSON.stringify(place.adj) : ''},${place.custom ? `${place.custom.f}/${place.custom.i}` : ''},${keyOf(c)}`;
  let t = cache.get(key);
  if (!t) {
    const run = (x) => { const pt = new PrayerTimes(new Coordinates(place.lat, place.lng), new Date(x.y, x.m - 1, x.d, 12), params(id, place, madhab, c)); return PRAYER_KEYS.map((k) => pt[k]); };
    t = run(c);
    // Près de la ligne de changement de date (Kiritimati, Samoa…), le midi calculé peut tomber la veille ou le lendemain.
    const off = place.tz ? daysBetween(c, civil(t[2], place.tz)) : 0;
    if (off) t = run(addDays(c, -off));
    if (cache.size > 4000) cache.clear();
    cache.set(key, t);
  }
  return t;
}

// Les cinq prières d'une journée : [{ key, at, day }].
export const fiveOf = (place, c, madhab) => { const t = dayTimes(place, c, madhab); return FIVE.map((key) => ({ key, at: t[PRAYER_KEYS.indexOf(key)], day: keyOf(c) })); };

// La nuit qui suit le Maghrib d'une journée : milieu et dernier tiers.
export function night(place, c, madhab) {
  const from = +dayTimes(place, c, madhab)[4], to = +dayTimes(place, addDays(c, 1), madhab)[0], n = to - from;
  return { from: new Date(from), to: new Date(to), midnight: new Date(from + n / 2), lastThird: new Date(from + (n * 2) / 3) };
}

// Où en est-on ? Prière en cours (avec sa fin), prochaine prière, avancement.
export function stateAt(place, date, madhab) {
  const c = civil(date, place.tz);
  const list = [-1, 0, 1].flatMap((i) => fiveOf(place, addDays(c, i), madhab));
  const n = list.findIndex((p) => p.at > date);
  const next = list[n], prev = list[n - 1];
  const day = dayTimes(place, civil(prev.at, place.tz), madhab);
  const end = prev.key === 'fajr' ? day[1] : prev.key === 'isha' ? night(place, civil(prev.at, place.tz), madhab).midnight : next.at;
  return {
    civil: c, next, prev, end,
    current: prev.key === 'fajr' && date >= day[1] ? null : prev, // entre le lever du soleil et Dhuhr, aucune prière en cours
    progress: Math.min(1, Math.max(0, (date - prev.at) / (next.at - prev.at))),
    left: next.at - date,
  };
}

// Durée du jeûne d'une journée, de Fajr à Maghrib.
export const fastLength = (place, c, madhab) => { const t = dayTimes(place, c, madhab); return t[4] - t[0]; };
export const imsak = (place, c, madhab) => new Date(dayTimes(place, c, madhab)[0] - 600000);

// Le jour musulman en cours : après le Maghrib, on est déjà demain.
export function hijriNow(place, date, { adjust = 0, sunset = true, madhab } = {}) {
  const c = civil(date, place.tz);
  const after = sunset && date >= dayTimes(place, c, madhab)[4];
  return { ...hijriOf(after ? addDays(c, 1) : c, adjust), after };
}
