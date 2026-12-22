// Prières en vol : on suit la route de l'avion minute par minute et on regarde la hauteur réelle du soleil au hublot.
import { along, distance } from './geo.js';
import { subsolar, sunAt } from './sun.js';
import { METHODS, methodId } from './prayer.js';

const MIN = 60000, R = Math.PI / 180;
// Durée estimée : 30 minutes de roulage, montée et descente, puis 850 km/h.
export const guessMinutes = (a, b) => Math.round((30 + (distance(a, b) / 850) * 60) / 5) * 5;

export function flightPrayers({ from, to, dep, minutes, madhab = 'shafi', cruise = 11000 }) {
  const m = METHODS[methodId(from)] || METHODS.mwl, fajr = m.f, isha = m.i || 17, shade = madhab === 'hanafi' ? 2 : 1;
  const events = [], track = []; let prev = null, sunUpAgain = false;
  for (let i = 0; i <= minutes; i++) {
    const f = i / minutes, pos = along(from, to, f), t = +dep + i * MIN;
    const h = cruise * Math.min(1, i / 20, (minutes - i) / 25);
    const s = sunAt(new Date(t), pos.lat, pos.lng, subsolar(new Date(t)));
    const horizon = -0.833 - (1.76 * Math.sqrt(Math.max(0, h))) / 60; // vu d'en haut, l'horizon est plus bas
    const asrAlt = Math.atan(1 / (shade + Math.tan(Math.abs(pos.lat - s.dec) * R))) / R;
    const cur = { t, pos, alt: s.alt, hour: s.hour, horizon, asrAlt };
    if (prev) {
      const add = (key) => { const last = events.findLast?.((e) => e.key === key); if (!last || t - last.at > 3 * 3600000) events.push({ key, at: new Date(t), pos, after: i }); };
      const am = cur.hour < 0;
      if (am && prev.alt < -fajr && cur.alt >= -fajr) add('fajr');
      if (am && prev.alt < prev.horizon && cur.alt >= horizon) add('sunrise');
      if (prev.hour < 0 && cur.hour >= 0 && cur.hour < 90) add('dhuhr');
      if (!am && prev.alt >= prev.asrAlt && cur.alt < asrAlt && cur.alt > horizon) add('asr');
      if (!am && prev.alt >= prev.horizon && cur.alt < horizon) add('maghrib');
      if (!am && prev.alt < prev.horizon && cur.alt >= horizon) sunUpAgain = true;
      if (!am && prev.alt >= -isha && cur.alt < -isha) add('isha');
    }
    if (i % 5 === 0 || i === minutes) track.push({ ...pos, alt: s.alt, t });
    prev = cur;
  }
  return { events, track, sunUpAgain, km: Math.round(distance(from, to)), arr: new Date(+dep + minutes * MIN) };
}
