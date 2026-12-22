// Direction de la qibla, et comment la vérifier avec le soleil, sans boussole.
import { bearing, distance } from './geo.js';
import { subsolar, sunAt } from './sun.js';
import { dayTimes } from './prayer.js';
import { civil } from './tz.js';

export const KAABA = { lat: 21.4225, lng: 39.8262 };
export const qibla = (place) => ({ deg: bearing(place, KAABA), km: distance(place, KAABA) });
const turn = (a, b) => ((a - b + 540) % 360) - 180;

// Les instants du jour où le soleil est pile dans la direction de la qibla, ou pile à l'opposé (ton ombre la montre).
export function sunQibla(place, date) {
  const t = dayTimes(place, civil(date, place.tz)), { deg } = qibla(place), out = [];
  const from = +t[1] + 12 * 60000, to = +t[4] - 12 * 60000, step = 120000;
  for (const [mode, target] of [['sun', deg], ['shadow', (deg + 180) % 360]]) {
    let prev = null;
    for (let x = from; x <= to; x += step) {
      const v = turn(sunAt(new Date(x), place.lat, place.lng).az, target);
      if (prev !== null && Math.sign(v) !== Math.sign(prev) && Math.abs(v) < 40 && Math.abs(prev) < 40) {
        let lo = x - step, hi = x;
        for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (Math.sign(turn(sunAt(new Date(m), place.lat, place.lng).az, target)) === Math.sign(prev)) lo = m; else hi = m; }
        out.push({ mode, at: new Date(Math.round(hi / 60000) * 60000) });
      }
      prev = v;
    }
  }
  return out.sort((a, b) => a.at - b.at);
}

// Deux fois par an, le soleil passe au zénith de la Kaaba : partout où il est visible, il donne la qibla exacte.
export function kaabaZenith(from, days = 370) {
  const start = Math.floor(+from / 86400000) * 86400000;
  const noon = (i) => { let t = start + i * 86400000 + (12 - KAABA.lng / 15) * 3600000; for (let k = 0; k < 3; k++) t += turn(subsolar(new Date(t)).lng, KAABA.lng) * 240000; return t; };
  const miss = (i) => Math.abs(subsolar(new Date(noon(i))).lat - KAABA.lat);
  for (let i = 0; i <= days; i++) {
    const d = miss(i);
    if (d < 0.25 && d <= miss(i - 1) && d <= miss(i + 1) && noon(i) >= +from - 600000) return new Date(Math.round(noon(i) / 60000) * 60000);
  }
  return null;
}
