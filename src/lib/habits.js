// Noor apprend tes heures, sur le téléphone seulement : à quel moment tu l'ouvres, autour de quelle prière.
import { FIVE, fiveOf } from './prayer.js';
import { addDays, civil, keyOf } from './tz.js';

// opens : minutes depuis 1970, une par ouverture (60 au plus).
export const logOpen = (opens, now) => { const m = Math.floor(+now / 60000); const last = opens[opens.length - 1]; return last && m - last < 30 ? opens : [...opens, m].slice(-60); };

// Le moment préféré : la prière après laquelle tu ouvres Noor le plus souvent, avec le délai habituel.
export function favouriteMoment(opens, place, now, madhab) {
  const recent = opens.filter((m) => +now / 60000 - m < 21 * 1440), seen = {}, days = new Set();
  for (const m of recent) {
    const d = new Date(m * 60000), c = civil(d, place.tz); days.add(keyOf(c));
    const p = [...fiveOf(place, addDays(c, -1), madhab), ...fiveOf(place, c, madhab)].filter((x) => x.at <= d).pop();
    if (p) (seen[p.key] ||= []).push((d - p.at) / 60000);
  }
  if (days.size < 5) return null;
  const best = FIVE.map((k) => [k, seen[k] || []]).sort((a, b) => b[1].length - a[1].length)[0];
  if (best[1].length < 5 || best[1].length < recent.length * 0.35) return null;
  const mid = [...best[1]].sort((a, b) => a - b)[Math.floor(best[1].length / 2)];
  return { prayer: best[0], after: Math.min(180, Math.max(5, Math.round(mid / 5) * 5)), share: best[1].length / recent.length };
}

// Ce que tu utilises remonte, ce que tu masques s'efface (jamais les prières elles-mêmes).
const FIXED = ['now', 'last', 'iftar', 'suhoor', 'soon'];
export const learn = (weights, id, used) => (FIXED.includes(id) ? weights : { ...weights, [id]: Math.max(-60, Math.min(12, (weights[id] || 0) + (used ? 3 : -15))) });
