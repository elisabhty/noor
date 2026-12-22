// Suivi des prières, sur le téléphone uniquement. marks : { '2026-12-22': { fajr: heure du geste (s), … } }.
// La pause (règles, maladie, voyage…) met tout en attente : rien n'est compté, rien n'est perdu.
import { FIVE, PRAYER_KEYS, dayTimes, night } from './prayer.js';
import { addDays, civil, daysBetween, dowOf, fromKey, keyOf } from './tz.js';

export const isPaused = (pause, key) => !!pause && key >= pause.from && (!pause.to || key <= pause.to);
export const inPause = (pauses, key) => (pauses || []).some((p) => isPaused(p, key));
export const countOf = (marks, key) => Object.keys(marks?.[key] || {}).length;

// La lumière de Noor : cinq prières, un peu de dhikr, un moment avec le Coran. Entre 0 et 1.
export function lightOf(s, key) {
  const p = countOf(s.marks, key) / 5, acts = s.acts?.[key] || [];
  return Math.min(1, p * 0.7 + (acts.includes('dhikr') ? 0.15 : 0) + (acts.includes('verse') ? 0.15 : 0));
}

// Jours de suite avec un geste, quel qu'il soit. Aujourd'hui ne casse pas la série tant qu'il n'est pas fini ; une pause non plus.
export function streakOf(s, today) {
  let c = fromKey(today), n = 0;
  if (lightOf(s, today) > 0) n = 1;
  for (let i = 1; i < 2000; i++) {
    c = addDays(c, -1); const k = keyOf(c);
    if (inPause(s.pauses, k)) continue;
    if (lightOf(s, k) > 0) n++; else break;
  }
  return n;
}

const endOf = (place, c, k, madhab) => { const t = dayTimes(place, c, madhab); return k === 'fajr' ? +t[1] : k === 'isha' ? +night(place, c, madhab).midnight : +t[PRAYER_KEYS.indexOf(k) + 1]; };

// Ce que les deux dernières semaines racontent. Jamais un reproche : un constat, et une aide si elle existe.
export function insights(s, place, now, madhab) {
  const today = civil(now, place.tz), days = [];
  for (let i = 1; i <= 14; i++) { const c = addDays(today, -i), k = keyOf(c); if (!inPause(s.pauses, k) && k >= (s.trackedSince || '9999')) days.push({ c, k, m: s.marks[k] || {} }); }
  if (days.length < 5) return { days: days.length, need: 5 - days.length, list: [] };
  const rate = (k, list = days) => list.filter((d) => d.m[k]).length / Math.max(1, list.length);
  const rates = Object.fromEntries(FIVE.map((k) => [k, rate(k)])), list = [];
  const sorted = [...FIVE].sort((a, b) => rates[a] - rates[b]), weak = sorted[0], strong = sorted[4];

  const we = days.filter((d) => [0, 6].includes(dowOf(d.c))), wd = days.filter((d) => ![0, 6].includes(dowOf(d.c)));
  if (we.length >= 2 && wd.length >= 3 && rate('fajr', wd) - rate('fajr', we) >= 0.4) list.push({ id: 'weekendFajr', help: { type: 'last', prayer: 'fajr' } });
  if (rates[weak] < 0.6 && rates[strong] - rates[weak] >= 0.25) list.push({ id: 'weak', prayer: weak, strong, pct: Math.round(rates[weak] * 100), help: { type: 'last', prayer: weak } });

  // Prié souvent en toute fin de temps ? On le lit dans l'heure du geste, sans rien demander.
  for (const k of FIVE) {
    const pos = days.filter((d) => d.m[k] > 1).map((d) => { const t = +dayTimes(place, d.c, madhab)[PRAYER_KEYS.indexOf(k)]; return (d.m[k] * 1000 - t) / (endOf(place, d.c, k, madhab) - t); }).filter((x) => x >= 0 && x <= 1.05);
    if (pos.length >= 4) { const mid = [...pos].sort((a, b) => a - b)[Math.floor(pos.length / 2)]; if (mid > 0.75) list.push({ id: 'late', prayer: k, help: { type: 'soon', prayer: k } }); }
  }
  const total = (l) => l.reduce((n, d) => n + Object.keys(d.m).length, 0) / Math.max(1, l.length);
  const recent = days.filter((d) => daysBetween(d.c, today) <= 7), before = days.filter((d) => daysBetween(d.c, today) > 7);
  if (recent.length >= 4 && before.length >= 4 && total(recent) - total(before) >= 0.5 && total(recent) >= 2.5) list.push({ id: 'up', from: total(before), to: total(recent) });
  if (!list.length && total(days) >= 4.5) list.push({ id: 'steady' });
  else if (!list.length) list.push({ id: rates[strong] < 0.4 ? 'start' : 'strong', prayer: strong, pct: Math.round(rates[strong] * 100) });
  return { days: days.length, need: 0, rates, list: list.slice(0, 2) };
}
