import { useSyncExternalStore } from 'react';
import { now } from './clock.js';
import { addDays, civil, dayKey, keyOf, phoneZone, zoneCity } from './tz.js';
import { hijriOf } from './hijri.js';
import { pushShared, readShared, startIsland, stopIsland, planReminders } from './native.js';
import { fresh, plusOne } from './dhikr.js';
import { lightOf, inPause, isPaused } from './tracker.js';
import { logOpen, learn } from './habits.js';
import { START, already, heard, slot, slotName, wordNow, wordQueue } from './salah.js';
import { FREE, plus } from './paywall.js';
import data from '../data/methods.json' with { type: 'json' };

const KEY = 'noor.v2', OLD = 'noor.v1';
const sysLang = (navigator.language || 'fr').toLowerCase().startsWith('fr') ? 'fr' : 'en';
const defaults = {
  onboarded: false, lang: sysLang, name: '', reason: '', since: '', level: '', wants: [], intention: '',
  places: [], here: '', follow: true, phoneZone: '', travel: null,
  madhab: 'shafi', adjust: 0, sunset: true, every: 'moment',
  marks: {}, acts: {}, pauses: [], track: false, trackedSince: '', done: {}, weights: {}, hidden: {}, opens: [],
  dhikr: { idx: 0, count: 0, total: 0, day: '', seq: false, finished: false },
  qada: { left: 0, days: [] }, monthu: false,
  remind: { prayers: {}, verse: { on: false, prayer: '', after: 0, at: 450 }, kahf: false, alarm: { on: false, mode: 'last', minutes: 20 } },
  liveActivity: false, favs: [], reading: null, kahf: null, widgetSeen: 0,
  journeyStart: '', journeyDone: [], premium: false,
  // Apprendre : où j'en suis avec la prière, mes étapes, mes mots, mes questions pour l'imam.
  pray: '', path: [], word: true, words: { ...START }, wordAt: -1, school: '', shortSurah: 'ikhlas', seated: false, help: 'line', auto: false, pace: 'slow', voiceBy: '', imam: [],
};
const parse = (s) => { try { return JSON.parse(s) || null; } catch { return null; } };
const uid = () => Math.random().toString(36).slice(2, 8);

// Reprise de la première version : une seule ville, sans fuseau.
const CITY_ZONES = { Paris: ['Europe/Paris', 'FR'], Lyon: ['Europe/Paris', 'FR'], Marseille: ['Europe/Paris', 'FR'], Lille: ['Europe/Paris', 'FR'], Toulouse: ['Europe/Paris', 'FR'], Strasbourg: ['Europe/Paris', 'FR'], Bruxelles: ['Europe/Brussels', 'BE'], 'Genève': ['Europe/Zurich', 'CH'], 'Montréal': ['America/Toronto', 'CA'], Casablanca: ['Africa/Casablanca', 'MA'], Alger: ['Africa/Algiers', 'DZ'], Tunis: ['Africa/Tunis', 'TN'], Dakar: ['Africa/Dakar', 'SN'], Abidjan: ['Africa/Abidjan', 'CI'], Bamako: ['Africa/Bamako', 'ML'], London: ['Europe/London', 'GB'], Berlin: ['Europe/Berlin', 'DE'], Amsterdam: ['Europe/Amsterdam', 'NL'], Istanbul: ['Europe/Istanbul', 'TR'], Cairo: ['Africa/Cairo', 'EG'], Makkah: ['Asia/Riyadh', 'SA'], Madinah: ['Asia/Riyadh', 'SA'], Dubai: ['Asia/Dubai', 'AE'], 'New York': ['America/New_York', 'US'], Chicago: ['America/Chicago', 'US'], Houston: ['America/Chicago', 'US'], 'Los Angeles': ['America/Los_Angeles', 'US'], Toronto: ['America/Toronto', 'CA'], Jakarta: ['Asia/Jakarta', 'ID'], 'Kuala Lumpur': ['Asia/Kuala_Lumpur', 'MY'] };
export function migrate(o) {
  const s = { ...defaults };
  for (const k of ['onboarded', 'lang', 'name', 'reason', 'since', 'level', 'wants', 'intention', 'favs', 'journeyStart', 'journeyDone', 'premium', 'liveActivity', 'madhab']) if (o[k] !== undefined) s[k] = o[k];
  s.adjust = o.hijriAdjust || 0; s.every = o.verseEvery === 'day' ? 'day' : 'moment';
  s.dhikr = { ...defaults.dhikr, idx: o.dhikrIdx || 0, count: o.dhikrCount || 0, total: o.dhikrTotal || 0, day: o.dhikrDay || '' };
  if (o.place) {
    const [tz, cc] = CITY_ZONES[o.place.name] || [phoneZone(), zoneCity(phoneZone())?.[4] || 'FR'], id = uid();
    const p = { id, fr: o.place.name, en: o.place.name, cc, lat: o.place.lat, lng: o.place.lng, tz };
    if (o.method && data.methods[o.method] && o.method !== (data.countries[cc] || data.default)) p.method = o.method;
    s.places = [p]; s.here = id; s.phoneZone = phoneZone();
  }
  if (o.notif) s.remind = { ...s.remind, verse: { on: true, prayer: '', after: 0, at: { morning: 450, noon: 750, evening: 1260 }[o.moment] || 450 } };
  return s;
}

const saved = parse(localStorage.getItem(KEY)), old = !saved && parse(localStorage.getItem(OLD));
let state = saved ? { ...defaults, ...saved, dhikr: { ...defaults.dhikr, ...saved.dhikr }, remind: { ...defaults.remind, ...saved.remind }, qada: { ...defaults.qada, ...saved.qada } } : old ? migrate(old) : { ...defaults };
const subs = new Set();

export const get = () => state;
export function set(patch) {
  state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch) };
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* stockage plein ou privé */ }
  subs.forEach((f) => f());
  queueSync();
}
export const useStore = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), get);

// --- Lieux
export const hereOf = (s) => s.places.find((p) => p.id === s.here) || s.places[0] || null;
export const others = (s) => { const h = hereOf(s); return s.places.filter((p) => p !== h); };
export const nameOf = (p, lang) => p.label || p[lang];
export const cityOf = (p, lang) => p[lang]; // là où l'on est, on dit la ville, pas « Maman »
export const isGuess = (p) => p?.id === 'guess';
export function addPlace(city, extra = {}, main = false) {
  const same = state.places.find((p) => Math.abs(p.lat - city.lat) < 0.02 && Math.abs(p.lng - city.lng) < 0.02 && (p.label || '') === (extra.label || ''));
  if (same) { if (main) set({ here: same.id, travel: null, phoneZone: phoneZone() }); return same; }
  const p = { id: uid(), fr: city.fr, en: city.en, cc: city.cc, lat: city.lat, lng: city.lng, tz: city.tz, ...extra };
  set((s) => ({ places: main ? [p, ...s.places] : [...s.places, p], here: main || !s.places.length ? p.id : s.here, phoneZone: main || !s.places.length ? phoneZone() : s.phoneZone, travel: main ? null : s.travel }));
  return p;
}
export const editPlace = (id, patch) => set((s) => ({ places: s.places.map((p) => (p.id === id ? { ...p, ...patch } : p)) }));
export const removePlace = (id) => set((s) => { const places = s.places.filter((p) => p.id !== id); return { places, here: s.here === id ? places[0]?.id || '' : s.here }; });
export const setHere = (id) => set({ here: id, travel: null, phoneZone: phoneZone() });

// --- Contexte du cerveau
export const today = (s = state) => { const h = hereOf(s); return dayKey(now(), h?.tz || phoneZone()); };
export const paused = (s = state) => { const k = today(s); return s.pauses.some((p) => isPaused(p, k)); };
export function flagsOf(s) {
  const f = []; if (s.track) f.push('track'); if (paused(s)) f.push('pause'); if (s.qada.left > 0) f.push('qada'); if (s.monthu) f.push('monthu'); return f;
}
export const contextOf = (s) => ({ madhab: s.madhab, adjust: s.adjust, flags: flagsOf(s), marks: s.marks, done: s.done, weights: s.weights, hidden: s.hidden, qada: s.qada.left });

// --- Gestes
const act = (s, k, what) => { const a = s.acts[k] || []; return a.includes(what) ? s.acts : { ...s.acts, [k]: [...a, what] }; };
export const didAct = (what) => set((s) => ({ acts: act(s, today(s), what) }));
export function toggleMark(day, key) {
  set((s) => {
    const m = { ...(s.marks[day] || {}) }; if (m[key]) delete m[key]; else m[key] = Math.floor(+now() / 1000);
    const marks = { ...s.marks, [day]: m }; if (!Object.keys(m).length) delete marks[day];
    return { marks, track: true, trackedSince: s.trackedSince || day };
  });
}
export const countDhikr = () => {
  const k = today(); const next = plusOne(state.dhikr, k), ended = next.finished && !state.dhikr.finished;
  set((s) => ({ dhikr: next, acts: next.count >= 33 || ended ? act(s, k, 'dhikr') : s.acts }));
  return { next, ended };
};
export const setDhikr = (patch) => set((s) => ({ dhikr: { ...fresh(s.dhikr, today(s)), ...patch } }));
export const finish = (id, key) => set((s) => ({ done: { ...s.done, [id]: key }, weights: learn(s.weights, id, true) }));
export const hideMoment = (id, key) => set((s) => ({ hidden: { ...s.hidden, [id]: key }, weights: learn(s.weights, id, false) }));
export function togglePause() {
  set((s) => {
    const k = today(s), open = s.pauses.find((p) => isPaused(p, k) && !p.to);
    if (!open) return { pauses: [...s.pauses, { from: k, to: null }] };
    // Les jours de Ramadan passés en pause deviennent des jours à rattraper.
    let n = 0; for (let c = { ...civilKey(open.from) }; keyOf(c) < k; c = addDays(c, 1)) if (hijriOf(c, s.adjust).month === 9) n++;
    const last = keyOf(addDays(civilKey(k), -1));
    return { pauses: last < open.from ? s.pauses.filter((p) => p !== open) : s.pauses.map((p) => (p === open ? { ...p, to: last } : p)), qada: n ? { ...s.qada, left: s.qada.left + n } : s.qada };
  });
}
const civilKey = (k) => { const [y, m, d] = k.split('-').map(Number); return { y, m, d }; };
export const pauseDays = (s) => { const p = s.pauses.find((x) => !x.to); return p ? Math.round((Date.parse(today(s)) - Date.parse(p.from)) / 86400000) + 1 : 0; };
export { lightOf, inPause };

// --- Apprendre
export const wordLimit = (s = state) => (plus(s) ? Infinity : FREE.words);
export const currentWord = (s, at) => { const h = hereOf(s); return h && s.word && !paused(s) ? wordNow(s, h, at, wordLimit(s)) : null; };
export const hearWord = (w, yes) => set((s) => ({ words: yes ? heard(s.words, w.id, w.p) : s.words, wordAt: w.p }));
export const knowWord = (id, p) => set((s) => ({ words: already(s.words, id, p) }));
export const forgetWord = (id) => set((s) => { const words = { ...s.words }; delete words[id]; return { words }; });
export const doneStep = (id) => set((s) => ({ path: s.path.includes(id) ? s.path : [...s.path, id], pray: s.pray === 'new' ? 'learning' : s.pray }));
export const askImam = (q) => set((s) => (s.imam.some((x) => x.q === q) ? {} : { imam: [{ id: uid(), q: q.slice(0, 200), a: '' }, ...s.imam] }));

// --- Partage avec les widgets
export function sharedState(s = state) {
  return {
    v: 2, lang: s.lang, name: s.name.trim(), here: s.here, follow: s.follow, phoneZone: s.phoneZone || phoneZone(), places: s.places,
    madhab: s.madhab, adjust: s.adjust, sunset: s.sunset, every: s.every, reason: s.reason || null, flags: flagsOf(s), weights: s.weights, hidden: s.hidden, qada: s.qada.left, remind: s.remind,
  };
}
let timer;
function queueSync() { clearTimeout(timer); timer = setTimeout(syncNative, 200); }
const recent = (marks) => Object.fromEntries(Object.entries(marks).sort().slice(-21));
let planned = '';
export async function syncNative() {
  const s = sharedState(), k = today(), h = hereOf(state);
  // Les prochains mots à écouter : le widget avance dans cette liste à chaque « entendu ».
  const words = h && state.word ? wordQueue(state, h, now(), state.lang, wordLimit(state)) : [];
  await pushShared({ 'noor.v2': s, marks: recent(state.marks), done: state.done, dhikr: state.dhikr, words, wordHeard: [], wordLast: slotName(state.wordAt) });
  // Les rappels ne sont reprogrammés que si quelque chose les concerne a changé, et une fois par jour.
  const sign = JSON.stringify([k, phoneZone(), s.lang, s.here, s.places, s.madhab, s.adjust, s.every, s.reason, s.flags, s.remind, state.marks[k], state.done.kahf]);
  if (sign !== planned) { planned = sign; await planReminders(false); }
}

// Un geste fait depuis un widget, la Dynamic Island ou le Centre de contrôle : l'app relit.
export async function pullWidgets() {
  const x = await readShared(['widgetTouch', 'marks', 'done', 'dhikr', 'wordHeard']); const t = Number(x.widgetTouch) || 0;
  if (t <= state.widgetSeen) return;
  // Les mots entendus depuis le widget : { id, at (secondes), key }.
  const h = hereOf(state);
  if (h) for (const w of parse(x.wordHeard) || []) { const p = slot(new Date(w.at * 1000), w.key, h.tz); if (p > state.wordAt) hearWord({ id: w.id, p }, true); }
  const marks = parse(x.marks) || {}, dhikr = parse(x.dhikr), keep = Object.fromEntries(Object.entries(state.marks).filter(([k]) => !(Object.keys(recent(state.marks)).includes(k))));
  set((s) => ({ widgetSeen: t, marks: { ...keep, ...marks }, done: { ...s.done, ...parse(x.done) }, dhikr: dhikr ? { ...s.dhikr, ...dhikr } : s.dhikr, track: s.track || Object.keys(marks).length > 0, trackedSince: s.trackedSince || Object.keys(marks).sort()[0] || '' }));
}
export async function refreshIsland() {
  if (!state.liveActivity || !hereOf(state)) { await stopIsland(); return { ok: false }; }
  return startIsland();
}

// Changement de fuseau : Noor suit si le lieu est connu, sinon elle demande.
export function checkTravel() {
  const zone = phoneZone(), s = state; if (!s.places.length) return;
  if (!s.phoneZone) { set({ phoneZone: zone }); return; }
  if (zone === s.phoneZone) return;
  const from = hereOf(s), known = s.places.find((p) => p.tz === zone);
  if (s.follow && known) set({ here: known.id, phoneZone: zone, travel: known.id === from.id ? null : { kind: 'auto', from: from.id, to: known.id, zone } });
  else set({ phoneZone: zone, travel: { kind: 'ask', from: from.id, zone } });
}

// À chaque ouverture ou retour dans l'app.
export async function onOpen() {
  checkTravel();
  set((s) => ({ opens: logOpen(s.opens, now()), dhikr: fresh(s.dhikr, today(s)) }));
  await pullWidgets(); await syncNative(); await refreshIsland();
}
export const exportData = () => JSON.stringify({ app: 'noor', version: 2, date: now().toISOString(), data: state }, null, 1);
export function importData(text) { const x = parse(text); if (x?.app !== 'noor' || !x.data) return false; set({ ...defaults, ...x.data }); return true; }
export function resetAll() { localStorage.removeItem(KEY); localStorage.removeItem(OLD); state = { ...defaults }; set({}); }
export const civilToday = (s = state) => civil(now(), hereOf(s)?.tz || phoneZone());
