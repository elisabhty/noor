// Calendrier hégirien (Umm al-Qura). `adjust` suit l'annonce locale de la lune.
// Le jour musulman commence au Maghrib : `afterMaghrib` avance la date d'un jour une fois le soleil couché.
import { addDays, daysBetween, civil } from './tz.js';

export const MONTHS = {
  fr: ['Mouharram', 'Safar', 'Rabi al-Awwal', 'Rabi ath-Thani', 'Joumada al-Oula', 'Joumada ath-Thania', 'Rajab', 'Chaabane', 'Ramadan', 'Chawwal', 'Dhou al-Qida', 'Dhou al-Hijja'],
  en: ['Muharram', 'Safar', 'Rabi al-Awwal', 'Rabi al-Thani', 'Jumada al-Ula', 'Jumada al-Thani', 'Rajab', 'Shaban', 'Ramadan', 'Shawwal', 'Dhu al-Qadah', 'Dhu al-Hijjah'],
};
const fmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' });
const cache = new Map();

// Date hégirienne d'une journée civile { y, m, d }.
export function hijriOf(c, adjust = 0) {
  const t = Date.UTC(c.y, c.m - 1, c.d + adjust, 12);
  if (!cache.has(t)) {
    const p = {}; for (const x of fmt.formatToParts(new Date(t))) p[x.type] = x.value;
    cache.set(t, { day: +p.day, month: +p.month, year: parseInt(p.year, 10) });
  }
  return cache.get(t);
}
export const hijriLabel = (h, lang) => `${h.day}${h.day === 1 && lang === 'fr' ? 'er' : ''} ${MONTHS[lang][h.month - 1]} ${h.year}`;
export const hijriMonth = (m, lang) => MONTHS[lang][m - 1];

// Repères de l'année (jour, mois). `fast` : jeûne conseillé ce jour-là ; `ref` : la source affichée.
export const EVENTS = [
  { id: 'newyear', m: 1, d: 1, fr: 'Nouvel an hégirien', en: 'Islamic New Year' },
  { id: 'tasua', m: 1, d: 9, fr: 'Tassou’a', en: 'Tasu’a', fast: true, ref: 'm1134' },
  { id: 'ashura', m: 1, d: 10, fr: 'Achoura', en: 'Ashura', fast: true, ref: 'm1162' },
  { id: 'ramadan', m: 9, d: 1, fr: 'Début du Ramadan', en: 'Start of Ramadan' },
  { id: 'lastten', m: 9, d: 21, fr: 'Dix dernières nuits', en: 'Last ten nights', ref: 'b2017' },
  { id: 'fitr', m: 10, d: 1, fr: 'Aïd al-Fitr', en: 'Eid al-Fitr' },
  { id: 'hijja', m: 12, d: 1, fr: 'Dix jours de Dhou al-Hijja', en: 'Ten days of Dhu al-Hijjah', ref: 'b969' },
  { id: 'arafat', m: 12, d: 9, fr: 'Jour d’Arafat', en: 'Day of Arafah', fast: true, ref: 'm1162' },
  { id: 'adha', m: 12, d: 10, fr: 'Aïd al-Adha', en: 'Eid al-Adha' },
];

// Prochaine date civile qui tombe un jour hégirien donné.
export function nextHijri(month, day, from, adjust = 0) {
  for (let i = 0; i < 400; i++) { const c = addDays(from, i); const h = hijriOf(c, adjust); if (h.month === month && h.day === day) return { date: c, inDays: i, year: h.year }; }
  return null;
}
export const upcoming = (from, adjust = 0) => EVENTS.map((e) => ({ e, ...nextHijri(e.m, e.d, from, adjust) })).filter((x) => x.date).sort((a, b) => a.inDays - b.inDays);
export const eventOf = (id, from, adjust = 0) => { const e = EVENTS.find((x) => x.id === id); return { e, ...nextHijri(e.m, e.d, from, adjust) }; };
export const untilRamadan = (from, adjust = 0) => (hijriOf(from, adjust).month === 9 ? 0 : nextHijri(9, 1, from, adjust).inDays);

// Trois prochains jours blancs (13, 14, 15).
export function whiteDays(from, adjust = 0) {
  const out = [];
  for (let i = 0; i < 45 && out.length < 3; i++) { const c = addDays(from, i); const h = hijriOf(c, adjust); if (h.day >= 13 && h.day <= 15) out.push({ date: c, n: h.day - 12, month: h.month }); }
  return out;
}
export const daysUntil = (c, date, tz) => daysBetween(civil(date, tz), c);
