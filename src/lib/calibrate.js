// « Caler sur ma mosquée » : à partir des heures affichées à la mosquée, Noor retrouve la méthode suivie
// (l'angle exact du soleil à Fajr et à Icha) et les minutes d'écart de chaque prière.
import { METHODS, PRAYER_KEYS, FIVE, dayTimes, methodId } from './prayer.js';
import { instant } from './tz.js';
import { sunAt } from './sun.js';

// Méthodes qu'une mosquée peut suivre n'importe où ; les autres sont propres à un pays.
const GENERAL = new Set(['mwl', 'deg18', 'france12', 'france15', 'isna', 'moonsighting', 'karachi']);

export function calibrate(place, c, entered, madhab = 'shafi') {
  const at = {};
  for (const k of FIVE) if (entered[k]) { const [h, mi] = entered[k].split(':').map(Number); at[k] = instant({ ...c, h, mi }, place.tz); }
  const keys = Object.keys(at); if (!keys.length) return null;
  const bare = { ...place, adj: undefined, custom: undefined };
  const gap = (t, k) => Math.round((at[k] - t[PRAYER_KEYS.indexOf(k)]) / 60000);

  // Asr : l'école hanafite prie plus tard, l'écart se voit tout de suite.
  let school = madhab;
  if (at.asr) { const a = Math.abs(gap(dayTimes(bare, c, 'shafi'), 'asr')), b = Math.abs(gap(dayTimes(bare, c, 'hanafi'), 'asr')); school = b < a ? 'hanafi' : 'shafi'; }

  const tries = Object.keys(METHODS).map((id) => {
    const t = dayTimes({ ...bare, method: id }, c, school);
    const g = Object.fromEntries(keys.map((k) => [k, gap(t, k)]));
    // Les écarts de Fajr et d'Icha comptent davantage : ce sont eux qui trahissent la méthode.
    const cost = keys.reduce((s, k) => s + Math.abs(g[k]) * (k === 'fajr' || k === 'isha' ? 2 : 1), 0) + (id === methodId(bare) ? -1 : METHODS[id].moon ? 6 : GENERAL.has(id) ? 0 : 14);
    return { id, g, cost };
  }).sort((a, b) => a.cost - b.cost);
  let best = tries[0];

  // Aucune méthode connue ne colle : on garde l'angle mesuré.
  let custom = null;
  const off = Math.max(Math.abs(best.g.fajr || 0), Math.abs(best.g.isha || 0));
  if (off > 4) {
    const angle = (k, d) => { if (!at[k]) return d; const a = -sunAt(at[k], place.lat, place.lng).alt; return a > 8 && a < 22 ? Math.round(a * 2) / 2 : d; };
    // Base neutre : la méthode du pays si elle repose sur des angles, sinon celle de la Ligue islamique mondiale.
    const local = methodId(bare), id = METHODS[local].i && !METHODS[local].moon ? local : 'mwl', base = METHODS[id];
    custom = { f: angle('fajr', base.f), i: angle('isha', base.i || 17) };
    const t = dayTimes({ ...bare, method: id, custom }, c, school);
    best = { id, g: Object.fromEntries(keys.map((k) => [k, gap(t, k)])) };
  }
  const adj = Object.fromEntries(Object.entries(best.g).filter(([, v]) => v && Math.abs(v) <= 45));
  const far = keys.filter((k) => Math.abs(best.g[k]) > 45);
  return { method: best.id, custom, adj, madhab: school, far, exact: !Object.keys(adj).length && !far.length };
}
