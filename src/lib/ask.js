// « Demande à Noor » : comprend une question écrite normalement, en français ou en anglais, sans serveur.
// Les réponses viennent de calculs (heures, fuseaux, dates) ou du texte du Coran. Noor n'invente jamais une phrase religieuse.
import surahs from '../data/surahs.json' with { type: 'json' };
import { norm, searchCities, citiesReady, exactCity } from './cities.js';
import { addDays, civil, daysBetween, diff, diffLabel, dowOf, fmtCivil, fmtDate, fmtLeft, fmtTime, instant, keyOf } from './tz.js';
import { PRAYER_KEYS, dayTimes, fastLength, hijriNow, imsak, night, stateAt } from './prayer.js';
import { EVENTS, MONTHS, hijriLabel, hijriOf, nextHijri, whiteDays } from './hijri.js';
import { compass } from './geo.js';
import { qibla, sunQibla } from './qibla.js';
import { callWindows } from './call.js';
import { matchTopics, isCrisis, HELPLINES } from './topics.js';
import { prayerName } from './moments.js';
import { RAKAT, askSalah } from './salah.js';

const has = (n, list) => list.find((x) => ` ${n} `.includes(` ${x} `));
const starts = (n, list) => n.split(' ').some((w) => list.some((x) => w.startsWith(x)));

const PRAYERS = {
  fajr: ['fajr', 'fadjr', 'fejr', 'sobh', 'soubh', 'subh', 'sobeh', 'priere du matin', 'morning prayer'],
  sunrise: ['chourouk', 'chourouq', 'shuruq', 'shourouk', 'lever du soleil', 'sunrise'],
  dhuhr: ['dhuhr', 'dohr', 'dhohr', 'duhr', 'zuhr', 'zohr', 'dhor', 'douhr', 'priere du midi'],
  asr: ['asr', 'asser', 'el asr', '3asr'],
  maghrib: ['maghrib', 'maghreb', 'moghreb', 'magrib', 'coucher du soleil', 'sunset', 'iftar', 'ftour', 'ftor', 'rupture du jeune', 'rompre le jeune', 'break my fast'],
  isha: ['isha', 'icha', 'ichaa', 'ishaa', 'icha a', '3icha', 'tarawih', 'tarawihs'],
};
const MONTH = { fr: ['janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre'], en: ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'] };
const DAYS = { dimanche: 0, lundi: 1, mardi: 2, mercredi: 3, jeudi: 4, vendredi: 5, samedi: 6, sunday: 0, monday: 1, tuesday: 2, wednesday: 3, thursday: 4, friday: 5, saturday: 6 };
const HIJRI = [['mouharram', 'muharram', 'moharram'], ['safar'], ['rabi al awwal', 'rabia al awwal', 'rabi 1', 'rabi awal'], ['rabi ath thani', 'rabi al thani', 'rabi 2'], ['joumada al oula', 'jumada al ula', 'joumada 1'], ['joumada ath thania', 'jumada al thani', 'joumada 2'],
  ['rajab', 'radjab', 'redjeb'], ['chaabane', 'chaaban', 'shaban', 'chaban', 'shaaban'], ['ramadan', 'ramadhan', 'ramazan'], ['chawwal', 'shawwal', 'chawal'], ['dhou al qida', 'dhul qida', 'dhu al qadah', 'dhoul qi da'], ['dhou al hijja', 'dhul hijja', 'dhu al hijjah', 'dhoul hijja']];
const EVENT_WORDS = [
  ['lastten', ['nuit du destin', 'laylat al qadr', 'laylatul qadr', 'leilat el qadr', 'dix dernieres nuits', 'last ten nights', 'night of qadr', 'night of power']],
  ['adha', ['aid al adha', 'aid el adha', 'aid el kebir', 'aid al kabir', 'aid kebir', 'grand aid', 'grande fete', 'tabaski', 'eid al adha', 'fete du mouton', 'eid ul adha']],
  ['fitr', ['aid al fitr', 'aid el fitr', 'aid es seghir', 'petit aid', 'petite fete', 'korite', 'eid al fitr', 'eid ul fitr', 'fin du ramadan', 'end of ramadan', 'aid', 'eid']],
  ['ashura', ['achoura', 'ashura', 'achura', 'ashoura', 'tamkharit']], ['tasua', ['tassou a', 'tassoua', 'tasua', 'tasu a']], ['arafat', ['arafat', 'arafa', 'arafah']],
  ['newyear', ['nouvel an hegirien', 'nouvel an musulman', 'islamic new year', 'hijri new year', '1er mouharram']], ['hijja', ['dix jours de dhou al hijja', 'ten days of dhu al hijjah']],
  ['ramadan', ['ramadan', 'ramadhan', 'ramazan']],
];
const MAWLID = ['mawlid', 'mouloud', 'maoulid', 'gamou', 'naissance du prophete'];
const WHITE = ['jour blanc', 'jours blancs', 'white day', 'white days', 'ayyam al bid'];
const FAMILY = [['maman', 'mere', 'mama', 'mum', 'mom', 'mother', 'yemma', 'oumi'], ['papa', 'pere', 'dad', 'father', 'baba'], ['soeur', 'sister', 'frangine'], ['frere', 'brother'], ['famille', 'family'], ['mari', 'husband'], ['femme', 'wife'], ['fils', 'son'], ['fille', 'daughter'], ['mamie', 'grand mere', 'grandma', 'jeda'], ['papi', 'grand pere', 'grandpa', 'jeddi'], ['bureau', 'travail', 'office', 'work']];
const MINE = ['chez moi', 'ici', 'a la maison', 'home', 'here', 'my place', 'pour moi', 'heure ici'];

// Mots qui ne sont jamais une ville, même si un village porte ce nom.
const STOP = new Set(`a au aux avec avant apres aujourd hui bien bon bonne ce ces cette c ca chez combien comment d dans de demain depuis des dis donne du elle en encore est et eux fait faut heure heures hui il ils j jour jours je l la le les leur lui m ma mais me mes moi mon n ne nous on ou par pas pendant peux pour prochain prochaine quand que quel quelle quelles quels qui quoi reste s sa se semaine ses si soir son sont sur t ta te temps tes toi ton tu un une va vais veux y moment meilleur appeler telephoner joindre priere prieres prier verset versets sourate coran soleil lever coucher nuit matin midi minuit jeune jeuner mois annee an ans date hegirien hegirienne qibla direction vers sens
the a an and at be before best by call calls can city day days do does for from give how i if in into is it its left long many me minutes month my next now of on or pray prayer prayers please qibla quran reach remaining say start starts surah tell that them there this time times to today tomorrow tonight until verse verses week what when where which who will with year you your nice bonjour salam merci stp svp trouve cherche montre show find about sur peur est`.split(/\s+/));
const NOCITY = new Set([...STOP, ...'triste seul seule amour paix vie mer sud nord ouest ville pays hotel vue bar car tours vol avion flight plane fly billet aller retour trajet ajoute ajouter add entretien malade examen moise horaire horaires decalage jalouse colere patience pardon joie'.split(' ')]);

const surahNames = surahs.flatMap((s) => { const full = norm(s.name), bare = full.replace(/^(al|an|ar|as|ash|at|az|ad|adh) /, ''); return [[full, s.id], [bare, s.id], [`sourate ${norm(s.fr)}`, s.id], [`surah ${norm(s.en)}`, s.id]]; });
const EXTRA = [['kahf', 18], ['kehf', 18], ['yassine', 36], ['yasin', 36], ['ya sin', 36], ['yacine', 36], ['baqara', 2], ['bakara', 2], ['fatiha', 1], ['mulk', 67], ['moulk', 67], ['tabarak', 67], ['waqia', 56], ['waqi a', 56], ['ikhlas', 112], ['falaq', 113], ['nas', 114], ['maryam', 19], ['meriem', 19], ['youssouf', 12], ['yusuf', 12], ['rahman', 55], ['duha', 93], ['douha', 93], ['sharh', 94], ['inshirah', 94], ['asr', 103]];

function findPrayer(n) { for (const [k, w] of Object.entries(PRAYERS)) { const x = has(n, w); if (x) return { key: k, word: x }; } return null; }

function findDate(n, today) {
  const cut = (c, w) => ({ c, word: w });
  let m;
  if ((m = has(n, ['apres demain', 'day after tomorrow']))) return cut(addDays(today, 2), m);
  if ((m = has(n, ['demain', 'tomorrow']))) return cut(addDays(today, 1), m);
  if ((m = has(n, ['avant hier']))) return cut(addDays(today, -2), m);
  if ((m = has(n, ['hier', 'yesterday']))) return cut(addDays(today, -1), m);
  if ((m = has(n, ['aujourd hui', 'ce soir', 'ce matin', 'cette nuit', 'today', 'tonight', 'this evening']))) return cut(today, m);
  if ((m = n.match(/\b(?:dans|in) (\d{1,3}) (?:jours?|days?)\b/))) return cut(addDays(today, +m[1]), m[0]);
  if ((m = n.match(/\b(?:dans|in) (\d{1,2}) (?:semaines?|weeks?)\b/))) return cut(addDays(today, 7 * m[1]), m[0]);
  const pick = (d, mo, y) => { const c = { y: y || today.y, m: mo, d }; return !y && daysBetween(today, c) < -1 ? { ...c, y: c.y + 1 } : c; };
  for (const lang of ['fr', 'en']) for (let i = 0; i < 12; i++) {
    const w = MONTH[lang][i];
    if ((m = n.match(new RegExp(`\\b(\\d{1,2})(?:er|st|nd|rd|th)? (?:of )?${w}(?: (\\d{4}))?\\b`)))) return cut(pick(+m[1], i + 1, +m[2] || 0), m[0]);
    if ((m = n.match(new RegExp(`\\b${w} (\\d{1,2})(?:st|nd|rd|th)?(?: (\\d{4}))?\\b`)))) return cut(pick(+m[1], i + 1, +m[2] || 0), m[0]);
  }
  for (const [w, d] of Object.entries(DAYS)) if (has(n, [w, `${w} prochain`])) return cut(addDays(today, ((d - dowOf(today) + 7) % 7) || 7), w);
  return null;
}

function findHijri(n, today, adjust) {
  for (let i = 0; i < 12; i++) for (const w of HIJRI[i]) {
    const m = n.match(new RegExp(`\\b(\\d{1,2})(?:er|st|nd|rd|th)? (?:de |du |of )?${w}(?: (\\d{4}))?\\b`));
    if (m && +m[1] >= 1 && +m[1] <= 30) { const x = nextHijri(i + 1, +m[1], today, adjust); if (x) return { ...x, m: i + 1, d: +m[1], word: m[0] }; }
  }
  return null;
}

function findClock(n) {
  const m = n.match(/\b(\d{1,2})(?: ?(?:h|heures?|:) ?(\d{2})?| (\d{2})(?= )|(am|pm)| (am|pm)| (?:o clock))\b/);
  if (!m) return null;
  let h = +m[1]; const mi = +(m[2] || m[3] || 0), ap = m[4] || m[5];
  if (h > 24 || mi > 59) return null;
  if (ap === 'pm' && h < 12) h += 12; if (ap === 'am' && h === 12) h = 0;
  return { h, mi, word: m[0] };
}

function findPlace(n, ctx) {
  for (const p of ctx.places) {
    const l = p.label && norm(p.label); if (!l) continue;
    if (has(n, [l])) return { place: p, word: l, label: true };
    const g = FAMILY.find((x) => x.includes(l) || l.split(' ').some((w) => x.includes(w))); const w = g && has(n, g); if (w) return { place: p, word: w, label: true };
  }
  for (const p of ctx.places) { const x = has(n, [norm(p.fr), norm(p.en)]); if (x) return { place: p, word: x }; }
  const words = n.split(' ');
  if (citiesReady()) for (let size = Math.min(4, words.length); size > 0; size--) for (let i = 0; i + size <= words.length; i++) {
    const part = words.slice(i, i + size); if (part.every((x) => NOCITY.has(x) || /^\d+$/.test(x)) || (size === 1 && part[0].length < 3)) continue;
    if (size > 1 && (STOP.has(part[size - 1]) || (STOP.has(part[0]) && !['la', 'le', 'los', 'san', 'new'].includes(part[0])))) continue;
    const q = part.join(' ');
    let c = exactCity(q);
    // « saint denis reunion » : une ville suivie de son pays. « Djakarta » : une lettre de travers après « à » ou « avec ».
    if (!c && size > 1) { const x = searchCities(q, 1)[0]; if (x && x.names.some((m) => q.startsWith(m))) c = x; }
    if (!c && size === 1 && q.length > 5 && ['a', 'au', 'avec', 'de', 'in', 'to', 'with', 'pour', 'en'].includes(words[i - 1]) && !NOCITY.has(q)) { const x = searchCities(q, 1)[0]; if (x && x.names.some((m) => Math.abs(m.length - q.length) < 2)) c = x; }
    if (c) return { place: { ...c, id: null }, word: q };
  }
  const w = has(n, MINE); if (w && ctx.here) return { place: ctx.here, word: w, mine: true };
  return null;
}

const where = (p, lang) => (p.label ? `${p.label}, ${p[lang]}` : p[lang]);
const atPlace = (p, lang) => (lang === 'fr' ? (p.label ? `Chez ${p.label}` : `À ${p.fr}`.replace('À Le ', 'Au ').replace('À Les ', 'Aux ')) : p.label ? `${p.label}, ${p.en}` : `In ${p.en}`);

// Renvoie { kind, title, big, sub, rows, topic, refs, go, source }
export function ask(raw, ctx) {
  const { now, lang, here, madhab, adjust = 0 } = ctx, fr = lang === 'fr', L = (a, b) => (fr ? a : b);
  const n = norm(raw).replace(/\bheure est il\b/, 'quelle heure est il'); if (!n) return null;
  if (isCrisis(n)) { const h = here && HELPLINES[here.cc]; return { kind: 'crisis', line: h && { n: h.n, about: h[lang] } }; }
  const place0 = here, today = place0 ? civil(now, place0.tz) : civil(now, 'UTC');

  // Un verset : « 2:255 », « sourate 18 verset 10 », « ayat al kursi ».
  if (has(n, ['ayat al kursi', 'ayat el kursi', 'ayatul kursi', 'ayat koursi', 'ayat al koursi', 'verset du trone', 'throne verse'])) return { kind: 'verses', title: 'Ayat al-Kursi', refs: ['2:255'] };
  // Prier : gestes, mots, doutes, définitions. Avant les sourates, pour que « je ne connais pas la Fatiha » ouvre la leçon et pas le texte.
  const p1 = findPrayer(n), pr = askSalah(n, p1?.key);
  if (pr) {
    if ('rakat' in pr) return pr.rakat && RAKAT[pr.rakat] ? { kind: 'rakat', title: prayerName(pr.rakat, lang), big: L(`${RAKAT[pr.rakat]} rak’at`, `${RAKAT[pr.rakat]} rak’ahs`), prayer: pr.rakat, sub: RAKAT[pr.rakat] === 4 ? L('Deux en voyage.', 'Two when travelling.') : '' } : { kind: 'rakat', title: L('Les cinq prières', 'The five prayers'), big: L('17 rak’at par jour', '17 rak’ahs a day'), sub: Object.entries(RAKAT).map(([k, v]) => `${prayerName(k, lang)} ${v}`).join(' · ') };
    return { kind: 'salah', ...pr };
  }
  const quranic = starts(n, ['sourate', 'surah', 'sura', 'verset', 'verse', 'ayah', 'ayat', 'aya', 'chapitre', 'coran', 'quran']);
  let m = raw.trim().match(/^\D{0,12}(\d{1,3})\s*[:.]\s*(\d{1,3})(?:\s*-\s*(\d{1,3}))?\s*$/) || (quranic && n.match(/(\d{1,3})\D+(\d{1,3})(?:\D+(\d{1,3}))?/));
  if (m) { const s = surahs[+m[1] - 1], a = +m[2], b = +(m[3] || m[2]); if (s && a >= 1 && a <= s.n && b >= a && b <= s.n && b - a < 12 && (quranic || +m[1] > 24 || +m[2] > 59 || !findPlace(n, ctx))) return { kind: 'verses', title: `${s.name} ${m[1]}:${a}${b > a ? `-${b}` : ''}`, refs: [`${m[1]}:${a}${b > a ? `-${b}` : ''}`] }; }
  if (quranic || has(n, EXTRA.filter(([w]) => w.length > 4).map(([w]) => w))) {
    const hit = [...surahNames, ...EXTRA].filter(([w]) => w.length > 1 && has(n, [w])).sort((a, b) => b[0].length - a[0].length)[0];
    const num = n.match(/\b(?:sourate|surah|sura|chapitre) (\d{1,3})\b/), id = hit ? hit[1] : num && +num[1];
    if (id && surahs[id - 1]) {
      const v = n.match(/\b(?:verset|verse|ayah|ayat|aya) (\d{1,3})\b/) || (hit && n.match(/\b(\d{1,3})\b/)), s = surahs[id - 1];
      if (v && +v[1] <= s.n) return { kind: 'verses', title: `${s.name} ${id}:${v[1]}`, refs: [`${id}:${v[1]}`] };
      return { kind: 'surah', title: s.name, sub: `${s[lang]} · ${s.n} ${L('versets', 'verses')}`, id };
    }
  }

  { const bareName = n.replace(/^(al|an|ar|as|ash|at|az|ad|el) /, ''), hit = [...surahNames, ...EXTRA].find(([w]) => w === n || w === bareName); if (hit && !['asr', 'nas', 'fajr'].includes(n)) { const s = surahs[hit[1] - 1]; return { kind: 'surah', title: s.name, sub: `${s[lang]} · ${s.n} ${L('versets', 'verses')}`, id: hit[1] }; } }

  const clock = findClock(n), prayer = findPrayer(n), found = findPlace(n, ctx), place = found?.place || here;
  const date = findDate(n, place ? civil(now, place.tz) : today), day = date?.c || (place ? civil(now, place.tz) : today);
  const other = found && !found.mine && here && place.tz && (place.id !== here.id || place.fr !== here.fr);
  const dayName = !date ? '' : daysBetween(today, day) === 0 ? L('aujourd’hui', 'today') : daysBetween(today, day) === 1 ? L('demain', 'tomorrow') : fmtCivil(day, lang, { weekday: 'long', day: 'numeric', month: 'long' });

  // Ajouter un lieu.
  if (found && starts(n, ['ajout', 'add', 'rajout']) && !place.id) return { kind: 'add', title: place[lang], city: place };

  // Un vol : deux villes et un mot de voyage.
  if (starts(n, ['vol', 'avion', 'flight', 'plane', 'fly'])) {
    const rest = found ? ` ${n} `.replace(` ${found.word} `, ' ').trim() : n, second = found && findPlace(rest, ctx);
    if (found && second) { const i = n.indexOf(found.word), j = n.indexOf(second.word); return { kind: 'flight', from: i < j ? found.place : second.place, to: i < j ? second.place : found.place, day, clock }; }
    if (found && here && place.fr !== here.fr) return { kind: 'flight', from: here, to: place, day, clock };
    return { kind: 'flight' };
  }

  // Le bon moment pour appeler.
  if (starts(n, ['appel', 'telephon', 'joindre', 'call', 'phone', 'ring'])) {
    const who = other ? place : ctx.places.find((p) => here && p.id !== here.id);
    if (who && here) {
      const w = callWindows(here, who, now, { madhab });
      if (w.best) return { kind: 'call', title: L(`Pour appeler ${who.label || who.fr}`, `To call ${who.label || who.en}`), big: `${fmtTime(w.best.from, here.tz, lang)} – ${fmtTime(w.best.to, here.tz, lang)}`,
        sub: `${fmtDate(w.best.from, here.tz, lang, { weekday: 'long' })} · ${fmtTime(w.best.from, who.tz, lang)} – ${fmtTime(w.best.to, who.tz, lang)} ${L('là-bas', 'there')}`, note: L('Ni la nuit, ni pendant une prière, chez toi comme là-bas.', 'Not at night, not during a prayer, for either of you.'), place: who, source: 'b5986' };
    }
  }

  // Convertir une heure d'un lieu à l'autre.
  if (clock && other && !prayer) {
    const wantsThere = /\b(chez moi|ici|here|home)\b/.test(n) && n.indexOf(clock.word) < n.search(/\b(chez moi|ici|here|home)\b/) && n.search(/\b(chez moi|ici|here|home)\b/) < n.indexOf(found.word);
    const [a, b] = wantsThere ? [here, place] : [place, here], at = instant({ ...day, h: clock.h, mi: clock.mi }, a.tz), move = daysBetween(day, civil(at, b.tz));
    return { kind: 'clock', title: L(`${fmtTime(at, a.tz, lang)} ${a === here ? 'chez toi' : `à ${a.fr}`}, c’est`, `${fmtTime(at, a.tz, lang)} ${a === here ? 'for you' : `in ${a.en}`} is`), big: fmtTime(at, b.tz, lang),
      sub: `${b === here ? L('chez toi', 'for you') : atPlace(b, lang)}${move ? ` · ${move > 0 ? L('le lendemain', 'the next day') : L('la veille', 'the day before')}` : ''} · ${diffLabel(diff(b.tz, a.tz, at), lang)}`, place };
  }

  // Combien d'heures de jeûne ?
  if (starts(n, ['jeun', 'fast']) && (starts(n, ['combien', 'duree', 'long', 'dure']) || (/\bhow\b/.test(n))) && place) {
    const t = dayTimes(place, day, madhab);
    return { kind: 'fast', title: `${atPlace(place, lang)}${dayName ? `, ${dayName}` : ''}`, big: fmtLeft(fastLength(place, day, madhab), lang), sub: L(`De Fajr, ${fmtTime(t[0], place.tz, lang)}, à Maghrib, ${fmtTime(t[4], place.tz, lang)}`, `From Fajr, ${fmtTime(t[0], place.tz, lang)}, to Maghrib, ${fmtTime(t[4], place.tz, lang)}`), place };
  }

  if (starts(n, ['qibla', 'kibla', 'qiblah', 'kaaba', 'mecque']) && place && !prayer && !(found && /mecque/.test(found.word) && !starts(n, ['qibla', 'kibla']))) {
    const q = qibla(place), s = sunQibla(place, now).find((x) => x.at > now);
    return { kind: 'qibla', title: L(`Qibla ${place === here ? 'chez toi' : `à ${place.fr}`}`, `Qibla ${place === here ? 'for you' : `in ${place.en}`}`), big: `${Math.round(q.deg)}° ${compass(q.deg, lang)}`, sub: L(`${Math.round(q.km).toLocaleString('fr-FR')} km jusqu’à la Kaaba`, `${Math.round(q.km).toLocaleString('en-US')} km to the Kaaba`), note: s && L(`À ${fmtTime(s.at, place.tz, lang)}, ${s.mode === 'sun' ? 'le soleil est pile dans cette direction' : 'ton ombre pointe vers la qibla'}.`, `At ${fmtTime(s.at, place.tz, lang)}, ${s.mode === 'sun' ? 'the sun is exactly in that direction' : 'your shadow points to the qibla'}.`), place };
  }

  if (place && has(n, ['dernier tiers', 'tiers de la nuit', 'last third', 'tahajjud', 'tahajjoud', 'qiyam'])) {
    const x = night(place, day, madhab);
    return { kind: 'night', title: L('Le dernier tiers de la nuit', 'The last third of the night'), big: fmtTime(x.lastThird, place.tz, lang), sub: L(`Jusqu’à Fajr, ${fmtTime(x.to, place.tz, lang)}. Milieu de la nuit : ${fmtTime(x.midnight, place.tz, lang)}`, `Until Fajr, ${fmtTime(x.to, place.tz, lang)}. Middle of the night: ${fmtTime(x.midnight, place.tz, lang)}`), source: 'b1145', place };
  }
  if (place && has(n, ['imsak', 'suhoor', 'souhour', 'shour', 'suhur', 'sehri', 's hour'])) return { kind: 'prayer', title: L(`Imsak, ${where(place, lang)}${dayName ? `, ${dayName}` : ''}`, `Imsak, ${where(place, lang)}${dayName ? `, ${dayName}` : ''}`), big: fmtTime(imsak(place, day, madhab), place.tz, lang), sub: L(`Dix minutes avant Fajr, ${fmtTime(dayTimes(place, day, madhab)[0], place.tz, lang)}`, `Ten minutes before Fajr, ${fmtTime(dayTimes(place, day, madhab)[0], place.tz, lang)}`), place };

  // Une prière précise.
  if (prayer && place && !(prayer.key === 'asr' && quranic)) {
    const howLong = starts(n, ['combien', 'reste']) || has(n, ['how long', 'time until', 'time left', 'dans combien']);
    // « Combien de temps il me reste pour Asr ? » pendant Asr : c'est la fin de la prière en cours qui compte.
    const live = !date && stateAt(place, now, madhab), until = has(n, ['jusqu a quand', 'jusqu a quelle heure', 'until when', 'too late', 'trop tard', 'encore prier', 'still pray', 'fin de']);
    if (live?.current?.key === prayer.key && now < live.end && (howLong || until)) return { kind: 'prayer', title: L(`${prayerName(prayer.key, 'fr')}, il te reste`, `${prayerName(prayer.key, 'en')}, you have`), big: fmtLeft(live.end - now, lang), sub: L(`jusqu’à ${fmtTime(live.end, place.tz, 'fr')}`, `until ${fmtTime(live.end, place.tz, 'en')}`), place, day };
    let at = dayTimes(place, day, madhab)[PRAYER_KEYS.indexOf(prayer.key)], d = day;
    if (!date && at < now) { d = addDays(day, 1); at = dayTimes(place, d, madhab)[PRAYER_KEYS.indexOf(prayer.key)]; }
    const title = `${prayerName(prayer.key, lang)}${other ? ` ${L('à', 'in')} ${place[lang]}` : ''}${dayName ? `, ${dayName}` : !date && d !== day ? L(', demain', ', tomorrow') : ''}`;
    const left = at > now && (howLong || at - now < 20 * 3600000) ? L(`dans ${fmtLeft(at - now, lang)}`, `in ${fmtLeft(at - now, lang)}`) : '';
    const mine = other && diff(place.tz, here.tz, at) ? `${fmtTime(at, here.tz, lang)} ${L('chez toi', 'for you')}` : '';
    return howLong && left ? { kind: 'prayer', title, big: fmtLeft(at - now, lang), sub: [L(`à ${fmtTime(at, place.tz, lang)}`, `at ${fmtTime(at, place.tz, lang)}`), mine].filter(Boolean).join(' · '), place, day: d }
      : { kind: 'prayer', title, big: fmtTime(at, place.tz, lang), sub: [mine, left].filter(Boolean).join(' · '), place, day: d };
  }

  // Dates du calendrier.
  const toDate = (x, label, source) => ({ kind: 'date', title: label, big: fmtCivil(x.date, lang, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), sub: `${x.inDays === 0 ? L('aujourd’hui', 'today') : L(`dans ${x.inDays} jour${x.inDays > 1 ? 's' : ''}`, `in ${x.inDays} day${x.inDays > 1 ? 's' : ''}`)}`, note: L('Date calculée. Elle peut bouger d’un jour selon la lune.', 'Calculated date. It may shift by a day with the moon.'), source });
  if (has(n, WHITE)) { const w = whiteDays(today, adjust); return { kind: 'date', title: L('Prochains jours blancs', 'Next white days'), big: w.map((x) => fmtCivil(x.date, lang, { day: 'numeric' })).join(' · '), sub: fmtCivil(w[0].date, lang, { month: 'long', year: 'numeric' }), source: 't761', go: 'calendar' }; }
  if (has(n, MAWLID)) return toDate(nextHijri(3, 12, today, adjust), L('12 Rabi al-Awwal, Mawlid', '12 Rabi al-Awwal, Mawlid'));
  const hj = findHijri(n, today, adjust);
  if (hj) return toDate(hj, `${hj.d} ${MONTHS[lang][hj.m - 1]} ${hj.year}`);
  const ev = EVENT_WORDS.find(([, w]) => has(n, w));
  if (ev && !starts(n, ['verset', 'verse'])) { const e = EVENTS.find((x) => x.id === ev[0]), x = nextHijri(e.m, e.d, today, adjust); return { ...toDate(x, `${e[lang]} ${x.year}`, e.ref), go: 'calendar' }; }
  if (starts(n, ['hegir', 'hijri', 'islami']) || (date && starts(n, ['hegir', 'hijri'])) || has(n, ['date musulmane', 'quel jour sommes nous', 'on est quel jour', 'muslim date'])) {
    const h = date ? hijriOf(day, adjust) : here ? hijriNow(here, now, { adjust, sunset: ctx.sunset, madhab }) : hijriOf(today, adjust);
    return { kind: 'date', title: date ? fmtCivil(day, lang, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : L('Date hégirienne', 'Hijri date'), big: hijriLabel(h, lang), sub: h.after ? L('Depuis le Maghrib, un nouveau jour a commencé.', 'Since Maghrib, a new day has begun.') : L('Calendrier Umm al-Qura', 'Umm al-Qura calendar'), go: 'calendar' };
  }

  // Quelle heure est-il là-bas ? Et sinon, la prochaine prière.
  const asksTime = starts(n, ['heure', 'time', 'clock', 'decal']);
  const rest = found ? ` ${n} `.replace(` ${found.word} `, ' ').trim().split(' ').filter((w) => w && !STOP.has(w)) : [];
  const feels = found?.label && rest.length && !asksTime ? matchTopics(rest.join(' ')) : [];
  if (feels.length) return { kind: 'topic', topic: feels[0], more: feels.slice(1, 4), title: feels[0][lang], refs: feels[0].refs };
  if (place && (found || has(n, ['prochaine priere', 'next prayer', 'priere suivante', 'quelle priere', 'heure de la priere', 'heure de priere', 'heures de priere', 'horaires de priere', 'horaire de priere', 'heures des prieres', 'prayer times', 'prayer time', 'prochaine salat', 'next salah']))) {
    const words = n.split(' ').filter((w) => !STOP.has(w) && !(found?.word || '').split(' ').includes(w));
    if (found || !words.some((w) => w.length > 8)) {
      const s = stateAt(place, now, madhab), nextLine = `${prayerName(s.next.key, lang)} ${L('à', 'at')} ${fmtTime(s.next.at, place.tz, lang)}`;
      if (other && !starts(n, ['priere', 'prayer', 'salat', 'salah'])) return { kind: 'clock', title: atPlace(place, lang), big: fmtTime(now, place.tz, lang), sub: `${diffLabel(diff(place.tz, here.tz, now), lang)}${diff(place.tz, here.tz, now) ? L(' par rapport à toi', ' from you') : L(' que toi', ' as you')} · ${fmtDate(now, place.tz, lang, { weekday: 'long' })}`, note: L(`Prochaine prière : ${nextLine}`, `Next prayer: ${nextLine}`), place };
      if (!asksTime || prayer || starts(n, ['priere', 'prayer', 'salat', 'salah']) || found) return { kind: 'prayer', title: `${prayerName(s.next.key, lang)}${other ? ` ${L('à', 'in')} ${place[lang]}` : ''}`, big: fmtTime(s.next.at, place.tz, lang), sub: [L(`dans ${fmtLeft(s.left, lang)}`, `in ${fmtLeft(s.left, lang)}`), other && diff(place.tz, here.tz, now) ? `${fmtTime(s.next.at, here.tz, lang)} ${L('chez toi', 'for you')}` : ''].filter(Boolean).join(' · '), place, day: s.civil };
    }
  }
  if (here && has(n, ['quel jour'])) { const h = hijriNow(here, now, { adjust, sunset: ctx.sunset, madhab }); return { kind: 'date', title: fmtDate(now, here.tz, lang), big: hijriLabel(h, lang), sub: '', go: 'calendar' }; }

  // Le reste : un ressenti, un thème, ou des mots à chercher dans le texte.
  const topics = matchTopics(n);
  if (topics.length) return { kind: 'topic', topic: topics[0], more: topics.slice(1, 4), title: topics[0][lang], refs: topics[0].refs };
  return { kind: 'text', words: n };
}

// Recherche plein texte dans le Coran (français, anglais, arabe), classée par mots rares.
let lines = null, loading = null;
const flat = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’']/g, ' ');
const bare = (t) => t.normalize('NFD').replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '').replace(/[\u0671\u0622\u0623\u0625\u0627]/g, '').replace(/\u0649/g, '\u064A').replace(/\u0629/g, '\u0647');
export async function loadSearch(read = () => fetch('./search.txt').then((r) => r.text())) {
  if (lines) return; loading ||= read().then((t) => { lines = t.split('\n').map((l) => { const [r, fr, en, ar] = l.split('|'); return { r, fr: flat(fr), en: flat(en), ar: bare(ar) }; }); }); return loading;
}
export function searchText(query, lang, limit = 20) {
  if (!lines) return [];
  const arabic = /[\u0621-\u064a]/.test(query);
  if (arabic) { const q = bare(query).trim(); return q.length < 2 ? [] : lines.filter((l) => l.ar.includes(q)).slice(0, limit).map((l) => l.r); }
  const words = flat(query).replace(/[^a-z0-9 ]+/g, ' ').split(' ').filter((w) => w.length > 2 && !STOP.has(w)).map((w) => (w.length > 5 ? w.replace(/(es|s|e|ent|er)$/, '') : w.replace(/s$/, '')));
  if (!words.length) return [];
  const df = words.map((w) => Math.max(1, lines.filter((l) => l[lang].includes(w)).length)), rows = [];
  for (const l of lines) {
    let s = 0, hits = 0;
    words.forEach((w, i) => { const at = l[lang].indexOf(w); if (at >= 0) { hits++; s += Math.log(6236 / df[i]) * (at === 0 || /[^a-z]/.test(l[lang][at - 1]) ? 1 : 0.4); } });
    if (hits) rows.push([s * (hits / words.length) - l[lang].length / 4000, l.r, hits]);
  }
  const best = Math.max(0, ...rows.map((r) => r[2]));
  return rows.filter((r) => r[2] === best || r[2] >= Math.ceil(words.length * 0.6)).sort((a, b) => b[0] - a[0]).slice(0, limit).map((r) => r[1]);
}
