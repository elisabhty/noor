// Le bon moment pour appeler un proche dans un autre fuseau : ni la nuit, ni pendant une prière, chez l'un comme chez l'autre.
import { addDays, civil, instant, dowOf } from './tz.js';
import { dayTimes, FIVE, PRAYER_KEYS } from './prayer.js';
import { hijriOf } from './hijri.js';

const MIN = 60000, STEP = 5 * MIN;

function busy(place, from, to, madhab) {
  const out = []; let c = addDays(civil(from, place.tz), -1);
  const last = +to + 86400000;
  while (+instant(c, place.tz) < last) {
    const t = dayTimes(place, c, madhab), ramadan = hijriOf(c).month === 9;
    for (const k of FIVE) { const at = +t[PRAYER_KEYS.indexOf(k)]; out.push(ramadan && k === 'maghrib' ? [at - 25 * MIN, at + 45 * MIN] : [at - 5 * MIN, at + 25 * MIN]); }
    c = addDays(c, 1);
  }
  return out;
}

// `wake` et `sleep` : heures raisonnables chez chacun (en heures décimales, à l'heure du lieu).
export function callWindows(me, them, from, { madhab, hours = 36, mine = [8, 22.5], theirs = [8, 21.5], limit = 3 } = {}) {
  const start = Math.ceil(+from / STEP) * STEP, end = start + hours * 3600000;
  const blocks = [...busy(me, from, end, madhab), ...busy(them, from, end, madhab)];
  const slots = [];
  for (let t = start; t < end; t += STEP) {
    const a = civil(t, me.tz), b = civil(t, them.tz), ha = a.h + a.mi / 60, hb = b.h + b.mi / 60;
    if (ha < mine[0] || ha >= mine[1] || hb < theirs[0] || hb >= theirs[1]) continue;
    if (blocks.some(([x, y]) => t >= x && t < y)) continue;
    const work = (c, h) => { const w = dowOf(c); return w >= 1 && w <= 5 && h >= 9 && h < 17.5; };
    const evening = (h) => (h >= 18 && h < 21 ? 0.35 : 0);
    slots.push({ t, s: 1 - (work(a, ha) ? 0.4 : 0) - (work(b, hb) ? 0.4 : 0) + evening(ha) + evening(hb) - (t - start) / 86400000 / 3 });
  }
  // Plages libres d'un seul tenant, puis la meilleure heure dans chacune.
  const runs = [];
  for (const x of slots) { const r = runs[runs.length - 1]; if (r && x.t - r[r.length - 1].t === STEP) r.push(x); else runs.push([x]); }
  const wins = runs.filter((r) => r.length >= 4).map((r) => {
    const n = Math.min(r.length, 12); let sum = 0, top = -Infinity, at = 0;
    for (let i = 0; i < r.length; i++) { sum += r[i].s; if (i >= n) sum -= r[i - n].s; if (i >= n - 1 && sum / n > top + 1e-9) { top = sum / n; at = i - n + 1; } }
    return { from: new Date(r[at].t), to: new Date(r[at + n - 1].t + STEP), score: top, start: r[0].t, end: r[r.length - 1].t + STEP };
  });
  const byScore = [...wins].sort((a, b) => b.score - a.score);
  return { best: byScore[0] || null, list: byScore.slice(0, limit).sort((a, b) => a.from - b.from), now: wins.some((w) => w.start - from <= STEP && w.end > from) };
}
