// La carte « Maintenant » : le moment qui compte, ou un message que seule l'app peut donner (voyage, changement d'heure, habitude).
import { momentsAt, momentText, prayerName } from './moments.js';
import { dayTimes } from './prayer.js';
import { addDays, civil, fmtTime, keyOf, nextShift } from './tz.js';
import { favouriteMoment } from './habits.js';
import { hijriOf } from './hijri.js';
import { contextOf, hereOf, pauseDays, today } from './store.js';

const URGENT = ['now', 'last', 'iftar', 'suhoor', 'soon'];

export function cardFor(s, now) {
  const { lang } = s, L = (fr, en) => (lang === 'fr' ? fr : en), here = hereOf(s), k = today(s); if (!here) return null;
  const ctx = contextOf(s), list = momentsAt(here, now, ctx), urgent = list.find((m) => URGENT.includes(m.id));
  const show = (m) => ({ kind: 'moment', m, icon: m.icon, act: m.act, hide: !URGENT.includes(m.id), ...momentText(m, here, now, lang, ctx) });
  if (urgent) return show(urgent);
  const free = (id) => s.hidden[id] !== k;

  const pd = pauseDays(s);
  if (pd >= 8 && (s.hidden.pause || '') < k) return { kind: 'pause', icon: 'pause', title: L(`En pause depuis ${pd} jours`, `Paused for ${pd} days`), sub: L('Dis-moi quand tu veux reprendre.', 'Tell me when you want to resume.'), hide: true };
  const shift = free('dst') && nextShift(here.tz, now, 2);
  if (shift) {
    const c = civil(now, here.tz), d = addDays(c, civil(shift.at, here.tz).d === c.d ? 0 : 1), a = dayTimes(here, d, s.madhab)[0], b = dayTimes(here, addDays(d, -1), s.madhab)[0];
    return { kind: 'dst', icon: 'clock', title: L('Cette nuit, on change d’heure', 'The clocks change tonight'), sub: L(`${shift.delta > 0 ? 'On avance' : 'On recule'} d’une heure. ${prayerName('fajr', 'fr')} passe de ${fmtTime(b, here.tz, lang)} à ${fmtTime(a, here.tz, lang)}. Noor s’en occupe.`, `They go ${shift.delta > 0 ? 'forward' : 'back'} one hour. Fajr moves from ${fmtTime(b, here.tz, lang)} to ${fmtTime(a, here.tz, lang)}. Noor handles it.`), hide: true };
  }
  if (list[0]) return show(list[0]);
  if (!s.remind.verse.on && s.hidden.habit !== 'never') {
    const f = favouriteMoment(s.opens, here, now, s.madhab);
    if (f) return { kind: 'habit', icon: 'bell', fav: f, title: L(`Tu ouvres souvent Noor après ${prayerName(f.prayer, 'fr')}`, `You often open Noor after ${prayerName(f.prayer, 'en')}`), sub: L('Je t’envoie ton verset à ce moment-là ?', 'Shall I send your verse at that time?'), hide: true };
  }
  return null;
}
// Pendant le Ramadan, le Maghrib qui vient est l'iftar, et le Fajr qui vient la fin du souhour.
export const ramadanNow = (p, st, s) => (st.next.key === 'maghrib' || st.next.key === 'fajr') && hijriOf(civil(st.next.at, p.tz), s.adjust).month === 9;
export const kahfKey = (s, now) => { const here = hereOf(s), c = civil(now, here.tz), dow = new Date(Date.UTC(c.y, c.m - 1, c.d)).getUTCDay(); return keyOf(dow === 4 ? addDays(c, 1) : c); };
