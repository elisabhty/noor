import { useMemo, useState } from 'react';
import { House, SlidersHorizontal, Trash2 } from 'lucide-react';
import { useStore, addPlace, editPlace, hereOf, removePlace, setHere } from '../lib/store.js';
import { country } from '../lib/cities.js';
import { callWindows } from '../lib/call.js';
import { FIVE, METHODS, PRAYER_KEYS, dayTimes, methodId, stateAt } from '../lib/prayer.js';
import { prayerName } from '../lib/moments.js';
import { civil, diff, diffLabel, fmtDate, fmtLeft, fmtTime } from '../lib/tz.js';
import { FREE, plus } from '../lib/paywall.js';
import useNow from '../lib/useNow.js';
import PlaceSearch from '../components/PlaceSearch.jsx';
import Sky, { Night, skyOf } from '../components/Sky.jsx';
import { X } from 'lucide-react';
import { Btn, Group, IconBtn, Option, Row, Sheet, Toggle, useL } from '../components/ui.jsx';

const NAMES = { fr: ['Maman', 'Papa', 'La famille', 'Travail'], en: ['Mum', 'Dad', 'Family', 'Work'] };

// Ajouter un lieu : une ville, puis à qui elle appartient.
export function AddPlace({ onClose, main, title, open }) {
  const s = useStore(), { lang } = s, L = useL(), [city, setCity] = useState(null), [label, setLabel] = useState('');
  const first = !s.places.length || main;
  const pick = (c) => { if (first) { addPlace(c, {}, true); onClose(); } else if (open && !plus(s) && s.places.length >= FREE.places) { onClose(); open('plus'); } else setCity(c); };
  return (
    <Sheet tall title={city ? city[lang] : title || (first ? L('Où es-tu ?', 'Where are you?') : L('Ajouter un lieu', 'Add a place'))} sub={city ? L('Qui est là-bas ?', 'Who is there?') : first ? undefined : L('La ville d’un proche, un voyage, un deuxième chez-toi.', 'A loved one’s city, a trip, a second home.')} onClose={onClose}>
      {!city ? <PlaceSearch onPick={pick} focus={!first} hint={first} /> : (
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-3">{NAMES[lang].map((n) => <Option key={n} on={label === n} onClick={() => setLabel(label === n ? '' : n)}>{n}</Option>)}</div>
          <input value={label} onChange={(e) => setLabel(e.target.value.slice(0, 20))} placeholder={L('Ou un prénom', 'Or a first name')} aria-label={L('Petit nom du lieu', 'Name for this place')} autoComplete="off"
            className="min-h-14 rounded-[1.4rem] bg-night/70 px-5 text-[1.0625rem] outline-none placeholder:text-mute focus:ring-2 focus:ring-gold" />
          <Btn className="mt-2" onClick={() => { addPlace(city, label.trim() ? { label: label.trim() } : {}); onClose(); }}>{L('Ajouter', 'Add')}</Btn>
        </div>
      )}
    </Sheet>
  );
}

export function MethodPicker({ place, onClose, onPick }) {
  const { lang } = useStore(), L = useL(), now = useNow(), c = civil(now, place.tz), auto = methodId({ ...place, method: undefined });
  const cur = place.custom ? '' : place.method || 'auto';
  const line = (id) => { const t = dayTimes({ ...place, method: id, custom: undefined }, c); return `${METHODS[id][lang === 'fr' ? 'noteFr' : 'noteEn']} · ${prayerName('fajr', lang)} ${fmtTime(t[0], place.tz, lang)}, ${prayerName('isha', lang)} ${fmtTime(t[5], place.tz, lang)}`; };
  const Item = ({ id, title, sub }) => <Row title={title} sub={sub} onClick={() => { onPick(id); onClose(); }} right={cur === id ? <span className="font-bold text-gold">✓</span> : <span />} />;
  return (
    <Sheet tall title={L('Méthode de calcul', 'Calculation method')} sub={place[lang]} onClose={onClose}>
      <Group><Item id="auto" title={L('Automatique', 'Automatic')} sub={`${METHODS[auto][lang]}. ${line(auto)}`} /></Group>
      <div className="h-5" />
      <Group title={L('Choisir soi-même', 'Choose yourself')}>{Object.keys(METHODS).map((id) => <Item key={id} id={id} title={METHODS[id][lang]} sub={line(id)} />)}</Group>
      <div className="h-6" />
    </Sheet>
  );
}

// La fiche d'un lieu : son ciel, son heure, ses prières face aux miennes.
export default function Place({ id, onClose, open }) {
  const s = useStore(), { lang } = s, L = useL(), now = useNow(15000), here = hereOf(s), p = s.places.find((x) => x.id === id), [method, setMethod] = useState(false), [sure, setSure] = useState(false);
  const win = useMemo(() => p && p !== here && callWindows(here, p, now, { madhab: s.madhab }).best, [p, here, s.madhab, Math.floor(now / 300000)]); // eslint-disable-line
  if (!p) return null;
  const c = civil(now, p.tz), t = dayTimes(p, c, s.madhab), st = stateAt(p, now, s.madhab), d = diff(p.tz, here.tz, now), main = p === here;
  return (
    <Sheet tall plain title={p.label || p[lang]} onClose={onClose} header={(
      <div className="relative overflow-hidden" style={{ background: skyOf(p, now) }}>
        <Night place={p} date={now} />
        <div className="relative px-5 pt-5">
          <div className="absolute inset-x-0 top-2 mx-auto h-1.5 w-10 rounded-full bg-cream/30" />
          <div className="flex items-start justify-between pt-3">
            <div><p className="text-[1.45rem] font-bold leading-tight">{p.label || p[lang]}</p><p className="text-cream/85">{[p.label && p[lang], country(p.cc, lang)].filter(Boolean).join(', ')}</p></div>
            <IconBtn icon={X} className="!bg-night/40" label={L('Fermer', 'Close')} onClick={onClose} />
          </div>
          <p className="mt-3 text-[3.2rem] font-bold leading-none tabular-nums">{fmtTime(now, p.tz, lang)}</p>
          <p className="mt-1 text-cream/90">{fmtDate(now, p.tz, lang)}{!main && `, ${d ? `${diffLabel(d, lang)} ${L('par rapport à toi', 'from you')}` : L('même heure que toi', 'same time as you')}`}</p>
        </div>
        <Sky place={p} date={now} madhab={s.madhab} height={110} className="mt-1" />
      </div>)}>
      <div className="flex flex-col gap-6 px-5 pb-8 pt-5">
        {win && <div className="rounded-[1.4rem] bg-leaf/15 px-4 py-3"><p className="font-semibold text-leaf">{L('Bon moment pour appeler', 'Good time to call')}</p><p className="leading-snug">{fmtDate(win.from, here.tz, lang, { weekday: 'long' })} {fmtTime(win.from, here.tz, lang)} – {fmtTime(win.to, here.tz, lang)}{', '}{L(`${fmtTime(win.from, p.tz, lang)} là-bas.`, `${fmtTime(win.from, p.tz, lang)} there.`)}</p></div>}
        <Group title={L('Ses prières aujourd’hui', 'Prayers there today')} foot={!main && d ? L('En gris, l’heure chez toi.', 'In grey, your time.') : undefined}>
          {FIVE.map((k) => { const at = t[PRAYER_KEYS.indexOf(k)], next = st.next.key === k && +st.next.at === +at; return (
            <div key={k} className={`flex min-h-[3.1rem] items-center gap-3 px-4 ${next ? 'bg-gold/15' : ''}`}><span className={`flex-1 font-medium ${next ? 'text-gold' : ''}`}>{prayerName(k, lang)}{next && <span className="ml-2 text-[.875rem] font-normal">{L('dans', 'in')} {fmtLeft(at - now, lang)}</span>}</span>
              {!main && d !== 0 && <span className="tabular-nums text-mute">{fmtTime(at, here.tz, lang)}</span>}<span className="min-w-[4rem] text-right font-bold tabular-nums">{fmtTime(at, p.tz, lang)}</span></div>
          ); })}
        </Group>
        <Group title={L('Réglages de ce lieu', 'Settings for this place')}>
          <label className="flex min-h-[3.4rem] items-center gap-3 px-4"><span className="shrink-0 font-medium">{L('Petit nom', 'Name')}</span><input value={p.label || ''} onChange={(e) => editPlace(p.id, { label: e.target.value.slice(0, 20) || undefined })} placeholder={p[lang]} className="min-h-11 w-full bg-transparent text-right outline-none placeholder:text-mute" /></label>
          <Row title={L('Méthode de calcul', 'Calculation method')} value={p.custom ? L('Ma mosquée', 'My mosque') : p.method ? METHODS[p.method][lang] : 'Auto'} onClick={() => setMethod(true)} />
          <Row icon={SlidersHorizontal} title={L('Caler sur la mosquée', 'Match the mosque')} sub={p.adj || p.custom ? L('Réglé sur ses horaires', 'Set to its timetable') : L('Recopie ses heures, Noor trouve la méthode', 'Copy its times, Noor finds the method')} onClick={() => open('calibrate', { id: p.id })} />
          {!main && <Row title={L('Me prévenir à son Maghrib', 'Alert me at their Maghrib')} sub={L('Pendant le Ramadan, pour souhaiter un bon iftar', 'During Ramadan, to wish them a good iftar')} right={<Toggle on={p.bell} label={L('Me prévenir à son Maghrib', 'Alert me at their Maghrib')} onChange={(v) => editPlace(p.id, { bell: v || undefined })} />} />}
          {!main && <Row icon={House} title={L('J’y suis en ce moment', 'I’m there right now')} sub={L('Noor et tes widgets passent sur ce lieu', 'Noor and your widgets switch to this place')} onClick={() => { setHere(p.id); onClose(); }} />}
        </Group>
        {s.places.length > 1 && (sure
          ? <div className="flex gap-3"><Btn kind="soft" className="flex-1" onClick={() => setSure(false)}>{L('Garder', 'Keep')}</Btn><Btn className="flex-1 !bg-ember" onClick={() => { removePlace(p.id); onClose(); }}>{L('Supprimer', 'Delete')}</Btn></div>
          : <Btn kind="ghost" onClick={() => setSure(true)}><Trash2 size={18} aria-hidden />{L('Supprimer ce lieu', 'Delete this place')}</Btn>)}
      </div>
      {method && <MethodPicker place={p} onClose={() => setMethod(false)} onPick={(m) => editPlace(p.id, { method: m === 'auto' ? undefined : m, custom: undefined, adj: undefined })} />}
    </Sheet>
  );
}
