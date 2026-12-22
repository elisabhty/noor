// Jours à rattraper avant le Ramadan : Noor propose un rythme réaliste et préfère les jours où jeûner est déjà conseillé.
import { addDays, dowOf, keyOf, daysBetween } from './tz.js';
import { hijriOf, untilRamadan } from './hijri.js';
import { fastLength } from './prayer.js';

const forbidden = (h) => (h.month === 10 && h.day === 1) || (h.month === 12 && h.day >= 10 && h.day <= 13);

// left : jours restants. from : premier jour possible (journée civile). Renvoie les dates proposées.
export function planQada({ left, from, place, madhab, adjust = 0, skip = [] }) {
  const until = untilRamadan(from, adjust); if (!left || !until) return { list: [], until, late: false };
  const days = [];
  for (let i = 0; i < until - 1; i++) { // la veille du Ramadan reste libre
    const c = addDays(from, i), h = hijriOf(c, adjust), dow = dowOf(c), k = keyOf(c);
    if (forbidden(h) || skip.includes(k)) continue;
    const white = h.day >= 13 && h.day <= 15, monthu = dow === 1 || dow === 4;
    // Le vendredi seul est déconseillé (Boukhari 1985) : on ne le propose qu'en dernier recours.
    days.push({ c, k, i, white, monthu, s: (monthu ? 3 : 0) + (white ? 2 : 0) - (dow === 5 ? 6 : 0) });
  }
  if (days.length <= left) return { list: days.map((d) => ({ ...d, len: fastLength(place, d.c, madhab) })), until, late: days.length < left };
  // Un jour par tranche, pour étaler l'effort, en prenant le meilleur de chaque tranche.
  const span = Math.min(days.length, Math.max(left * 4, Math.ceil(days.length * 0.6))), out = [];
  for (let n = 0; n < left; n++) {
    const a = Math.floor((n * span) / left), b = Math.max(a + 1, Math.floor(((n + 1) * span) / left));
    const slice = days.slice(a, b).filter((d) => !out.some((o) => Math.abs(o.i - d.i) < 1));
    out.push([...slice].sort((x, y) => y.s - x.s || x.i - y.i)[0]);
  }
  const list = out.filter(Boolean).map((d) => ({ ...d, len: fastLength(place, d.c, madhab) }));
  return { list, until, late: false, spare: until - list[list.length - 1].i - 1 };
}

// Où se situe la journée dans l'année : en Europe, l'hiver offre les jeûnes les plus courts.
export function fastSeason(place, c, madhab) {
  let min = Infinity, max = 0, minDay = null;
  for (let i = 0; i < 365; i += 5) { const d = addDays(c, i), l = fastLength(place, d, madhab); if (l < min) { min = l; minDay = d; } max = Math.max(max, l); }
  const len = fastLength(place, c, madhab);
  return { len, min, max, minDay, short: max - min > 2 * 3600000 && len - min < 0.12 * (max - min) };
}
export const daysTo = daysBetween;
