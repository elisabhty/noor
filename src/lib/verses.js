// Le verset qui convient au moment. Même calcul que dans le widget Swift (NoorVerses) : l'app et le widget montrent le même.
import verses from '../data/verses.json' with { type: 'json' };
import { addDays, civil, daysBetween, dowOf } from './tz.js';
import { dayTimes, night } from './prayer.js';
import { hijriOf } from './hijri.js';

export { verses };
export const byRef = new Map(verses.map((v) => [v.r, v]));
export const verseOf = (ref) => byRef.get(ref) || null;

const EPOCH = { y: 1970, m: 1, d: 1 };
// Empreinte FNV-1a sur 32 bits, facile à refaire à l'identique en Swift.
export function hash(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h >>> 0; }

// Les six moments de la journée du lieu. La nuit après minuit appartient encore à la veille.
export function windowAt(place, date, madhab) {
  const c = civil(date, place.tz), t = dayTimes(place, c, madhab).map(Number), now = +date, H = 3600000;
  if (now < t[0]) return { w: 'K', c: addDays(c, -1) };
  if (now < t[1] + H) return { w: 'A', c };
  if (now < t[2]) return { w: 'M', c };
  if (now < t[3]) return { w: 'N', c };
  if (now < t[4]) return { w: 'P', c };
  if (now < t[5] + H) return { w: 'S', c };
  return { w: 'K', c };
}
export function windowEnds(place, c, madhab) {
  const t = dayTimes(place, c, madhab).map(Number), H = 3600000;
  return [t[0], t[1] + H, t[2], t[3], t[4], t[5] + H];
}

export function occasionOf(c, w, adjust = 0) {
  const h = hijriOf(w === 'S' || w === 'K' ? addDays(c, 1) : c, adjust); // le soir, on est déjà au jour musulman suivant
  if ((h.month === 10 && h.day === 1) || (h.month === 12 && h.day === 10)) return 'eid';
  if (h.month === 9) return h.day >= 21 ? 'lastten' : 'ramadan';
  if (h.month === 12 && h.day <= 13) return 'hajj';
  const dow = dowOf(c);
  if ((dow === 5 && w !== 'S' && w !== 'K') || (dow === 4 && (w === 'S' || w === 'K'))) return 'friday';
  return null;
}
export const THEMES = ['peace', 'hope', 'patience', 'gratitude', 'trust', 'forgiveness', 'prayer', 'closeness', 'guidance', 'kindness', 'effort', 'family', 'time'];
// Le thème du parcours choisi pèse dans le choix des versets.
export const THEME_OF = { peace: 'peace', closer: 'closeness', understand: 'guidance', regular: 'prayer', hardship: 'patience', grateful: 'gratitude' };

const shuffled = (pool, seed) => pool.map((v) => [hash(`${seed}|${v.r}`), v]).sort((a, b) => a[0] - b[0] || (a[1].r < b[1].r ? -1 : 1)).map((x) => x[1]);
const at = (list, n) => list[((n % list.length) + list.length) % list.length];
// Si aucun passage n'est assez court, on prend dans tous.
const short = (pool, fits) => { const p = pool.filter(fits); return p.length ? p : pool; };

// Par périodes de 28 jours, chaque passage est rattaché à un seul moment : il ne revient donc pas deux fois de suite.
const PERIOD = 28;
const home = (v, turn) => v.w[(hash(v.r) + turn) % v.w.length];
function monthOf(w, order, turn, mine, fits) {
  const pool = shuffled(short(verses.filter((v) => v.w && home(v, turn) === w), fits), `${w}${turn}`);
  if (!mine) return pool;
  // Un jour sur trois, le moment croise le thème de ton parcours.
  const a = pool.filter((v) => v.t.includes(mine)), b = pool.filter((v) => !v.t.includes(mine)), out = [];
  for (let i = 0; i < pool.length; i++) out.push((i % 3 === order % 3 && a.length) || !b.length ? a.shift() : b.shift());
  return out;
}

// every : 'moment' (six fois par jour), 'hour' ou 'day'. theme : pour un widget réglé sur un thème. max : longueur du texte.
export function pickVerse({ place, date, every = 'moment', reason, theme, madhab, adjust = 0, max = 0, lang = 'fr' }) {
  const { w, c } = windowAt(place, date, madhab);
  const day = daysBetween(EPOCH, c), order = 'AMNPSK'.indexOf(w), hour = Math.floor(+date / 3600000);
  const fits = (v) => !max || v[lang].length <= max;
  const pack = (verse, why) => ({ verse, why, window: w });
  if (theme) return pack(at(shuffled(short(verses.filter((v) => v.t.includes(theme)), fits), `t${theme}`), every === 'day' ? day : every === 'hour' ? hour : day * 6 + order), 'theme');
  const turn = Math.floor(day / PERIOD);
  if (every === 'day') return pack(at(shuffled(short(verses.filter((v) => v.w), fits), 'd'), day), 'day');
  const occ = occasionOf(c, w, adjust);
  if (occ && (every === 'hour' ? hour : order) % 2 === 0) {
    const pool = shuffled(short(verses.filter((v) => v.o.includes(occ)), fits), `o${occ}`);
    if (pool.length) return pack(at(pool, every === 'hour' ? hour / 2 : day * 3 + order / 2), occ);
  }
  const mine = THEME_OF[reason], list = monthOf(w, order, turn, mine, fits), i = every === 'hour' ? hour : day % PERIOD;
  const verse = at(list, i);
  return pack(verse, mine && i % 3 === order % 3 && verse.t.includes(mine) ? 'mine' : w);
}
