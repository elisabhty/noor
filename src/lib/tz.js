// Fuseaux horaires. Tout passe par ici : une heure s'affiche toujours dans le fuseau de son lieu,
// jamais dans celui du téléphone.
import zones from '../data/zones.json' with { type: 'json' };
import fixes from '../data/zonefixes.json' with { type: 'json' };
import { simulatedZone } from './clock.js';

const MIN = 60000;

// Décisions récentes que les téléphones pas à jour ignorent encore. Le Maroc est repassé définitivement
// à GMT le 20 septembre 2026 à 2 h (décret n° 2.26.530) : sans zonefixes.json, un iPhone ancien affiche une heure de trop.

export const canon = (tz) => zones.links[tz] || tz;
export const zoneCity = (tz) => zones.main[canon(tz)] || null; // [fr, en, lat, lng, pays]
export const zoneNames = zones.names;

export function phoneZone() {
  if (simulatedZone) return canon(simulatedZone);
  try { return canon(Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'); } catch { return 'UTC'; }
}

const formats = new Map();
function fields(tz) {
  if (!formats.has(tz)) {
    const opt = { hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' };
    let f;
    try { f = new Intl.DateTimeFormat('en-US', { ...opt, timeZone: tz }); } catch { f = new Intl.DateTimeFormat('en-US', { ...opt, timeZone: 'UTC' }); }
    formats.set(tz, f);
  }
  return formats.get(tz);
}

// Décalage avec UTC, en minutes, à un instant donné.
const offsets = new Map();
export function offset(tz, date) {
  const t = +date;
  const fix = fixes.find((x) => t >= x.from * 1000 && x.zones.includes(tz));
  if (fix) return fix.offset;
  const key = `${tz}|${Math.floor(t / (15 * MIN))}`;
  let o = offsets.get(key);
  if (o === undefined) {
    const p = {};
    for (const x of fields(tz).formatToParts(new Date(t))) p[x.type] = +x.value;
    o = Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(t / 1000) * 1000) / MIN);
    if (offsets.size > 20000) offsets.clear();
    offsets.set(key, o);
  }
  return o;
}

// Date dont les champs UTC sont l'heure affichée par une horloge du lieu.
export const wall = (date, tz) => new Date(+date + offset(tz, date) * MIN);

export function civil(date, tz) {
  const w = wall(date, tz);
  return { y: w.getUTCFullYear(), m: w.getUTCMonth() + 1, d: w.getUTCDate(), h: w.getUTCHours(), mi: w.getUTCMinutes(), dow: w.getUTCDay() };
}

// L'instant où l'horloge du lieu affiche cette heure.
export function instant({ y, m, d, h = 0, mi = 0 }, tz) {
  const asUtc = Date.UTC(y, m - 1, d, h, mi);
  let t = asUtc - offset(tz, asUtc) * MIN;
  t = asUtc - offset(tz, t) * MIN;
  return new Date(t);
}

const pad = (n) => String(n).padStart(2, '0');
export const keyOf = ({ y, m, d }) => `${y}-${pad(m)}-${pad(d)}`;
export const dayKey = (date, tz) => keyOf(civil(date, tz));
export const fromKey = (key) => { const [y, m, d] = key.split('-').map(Number); return { y, m, d }; };
export function addDays({ y, m, d }, n) {
  const x = new Date(Date.UTC(y, m - 1, d + n));
  return { y: x.getUTCFullYear(), m: x.getUTCMonth() + 1, d: x.getUTCDate(), dow: x.getUTCDay() };
}
export const dowOf = ({ y, m, d }) => new Date(Date.UTC(y, m - 1, d)).getUTCDay();
export const daysBetween = (a, b) => Math.round((Date.UTC(b.y, b.m - 1, b.d) - Date.UTC(a.y, a.m - 1, a.d)) / 86400000);
export const nextMidnight = (date, tz) => instant(addDays(civil(date, tz), 1), tz);

// Affichage
const loc = (lang) => (lang === 'fr' ? 'fr-FR' : 'en-US');
const shown = new Map();
function show(lang, opt) {
  const k = lang + JSON.stringify(opt);
  if (!shown.has(k)) shown.set(k, new Intl.DateTimeFormat(loc(lang), { ...opt, timeZone: 'UTC' }));
  return shown.get(k);
}
export const fmtTime = (date, tz, lang) => show(lang, { hour: 'numeric', minute: '2-digit' }).format(wall(date, tz)).replace(/\u202f/g, ' ');
const first = (s, lang) => (lang === 'fr' ? s.replace(/(^|\s)1 (?=\p{L})/u, '$11er ') : s); // « 1er mars »
export const fmtDate = (date, tz, lang, opt = { weekday: 'long', day: 'numeric', month: 'long' }) => first(show(lang, opt).format(wall(date, tz)), lang);
export const fmtCivil = (c, lang, opt = { weekday: 'long', day: 'numeric', month: 'long' }) => first(show(lang, opt).format(new Date(Date.UTC(c.y, c.m - 1, c.d, 12))), lang);

// Durée : « 1 h 27 », « 12 min ».
export function fmtLeft(ms, lang = 'fr') {
  const m = Math.max(0, Math.ceil(ms / MIN - 0.001)); const h = Math.floor(m / 60);
  if (!h) return `${m}\u00a0min`;
  return lang === 'fr' ? `${h}\u00a0h\u00a0${pad(m % 60)}` : `${h}h\u00a0${pad(m % 60)}m`;
}

export const diff = (a, b, date) => offset(a, date) - offset(b, date);
export function diffLabel(min, lang) {
  if (!min) return lang === 'fr' ? 'même heure' : 'same time';
  const a = Math.abs(min), h = Math.floor(a / 60), r = a % 60;
  const s = min > 0 ? '+' : '−';
  return lang === 'fr' ? `${s}${h ? `${h}\u00a0h` : ''}${r ? `${h ? '\u00a0' : ''}${pad(r)}${h ? '' : '\u00a0min'}` : ''}` : `${s}${h ? `${h}h` : ''}${r ? `${pad(r)}m` : ''}`;
}

// Prochain changement d'heure (été / hiver) dans les `days` jours, ou null.
export function nextShift(tz, from, days = 2) {
  const start = +from; const o0 = offset(tz, start);
  for (let i = 1; i <= days * 24; i++) {
    const t = start + i * 3600000; const o = offset(tz, t);
    if (o !== o0) {
      let lo = t - 3600000, hi = t;
      while (hi - lo > MIN) { const mid = Math.floor((lo + hi) / 2 / MIN) * MIN; if (mid <= lo) break; if (offset(tz, mid) === o0) lo = mid; else hi = mid; }
      return { at: new Date(hi), delta: o - o0 };
    }
  }
  return null;
}
