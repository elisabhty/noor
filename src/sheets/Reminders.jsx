import { useEffect, useState } from 'react';
import { useStore, set, hereOf, today } from '../lib/store.js';
import { capabilities, isNative, openSettings, planReminders } from '../lib/native.js';
import { favouriteMoment } from '../lib/habits.js';
import { FIVE, dayTimes } from '../lib/prayer.js';
import { prayerName } from '../lib/moments.js';
import { addDays, civil, fmtTime, fromKey } from '../lib/tz.js';
import useNow from '../lib/useNow.js';
import { Btn, Card, Group, Pick, Row, Seg, Sheet, Toggle, useL } from '../components/ui.jsx';

const hm = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

export default function Reminders({ onClose }) {
  const s = useStore(), { lang, remind: r } = s, L = useL(), now = useNow(), here = hereOf(s), [cap, setCap] = useState({ alarm: false }), [denied, setDenied] = useState(false), fav = here && favouriteMoment(s.opens, here, now, s.madhab);
  // Au retour des Réglages d'iOS, l'état des notifications a pu changer.
  useEffect(() => { const look = () => capabilities().then((c) => { setCap(c); setDenied(!!c.denied); }), back = () => { if (!document.hidden) look(); }; look(); document.addEventListener('visibilitychange', back); return () => document.removeEventListener('visibilitychange', back); }, []);
  const save = async (patch, ask) => { set({ remind: { ...r, ...patch } }); if (ask && isNative) { await new Promise((x) => setTimeout(x, 260)); const x = await planReminders(true); setDenied(x?.ok === false); } };
  const prayer = (k, patch) => save({ prayers: { ...r.prayers, [k]: { ...r.prayers[k], ...patch } } }, patch.on);
  const all = FIVE.every((k) => r.prayers[k]?.on), before = r.prayers.fajr?.before ?? r.prayers.dhuhr?.before ?? 0;
  const tomorrow = here && dayTimes(here, addDays(civil(now, here.tz), 1), s.madhab), a = r.alarm;
  const rings = tomorrow && fmtTime(a.mode === 'fajr' ? tomorrow[0] : a.mode === 'suhoor' ? tomorrow[0] - a.minutes * 60000 : tomorrow[1] - a.minutes * 60000, here.tz, lang);
  return (
    <Sheet tall title={L('Rappels et réveil', 'Reminders and alarm')} sub={L('Noor les prépare plusieurs jours à l’avance, aux heures de ton lieu. En voyage, ouvre-la une fois à l’arrivée.', 'Noor prepares them several days ahead, at your place’s times. When travelling, open it once on arrival.')} onClose={onClose}>
      <div className="flex flex-col gap-6 pb-8">
        {!isNative && <Card className="!bg-gold/10 leading-snug">{L('Les rappels sonnent sur l’app iPhone. Tu peux déjà les régler ici.', 'Reminders ring in the iPhone app. You can already set them here.')}</Card>}
        {denied && <Card className="flex flex-col gap-3 !bg-ember/15 leading-snug"><p role="status">{L('Les notifications de Noor sont coupées : aucun rappel ne sonnera.', 'Noor’s notifications are off: no reminder will ring.')}</p><Btn kind="soft" onClick={openSettings}>{L('Ouvrir les réglages', 'Open Settings')}</Btn></Card>}
        <Group title={L('À l’heure de chaque prière', 'At each prayer time')}>
          <Row title={L('Toutes les prières', 'All prayers')} right={<Toggle on={all} label={L('Toutes les prières', 'All prayers')} onChange={(v) => save({ prayers: Object.fromEntries(FIVE.map((k) => [k, { ...r.prayers[k], on: v }])) }, v)} />} />
          {FIVE.map((k) => <Row key={k} title={prayerName(k, lang)} right={<Toggle on={r.prayers[k]?.on} label={prayerName(k, lang)} onChange={(v) => prayer(k, { on: v })} />} />)}
        </Group>
        <div><p className="mb-2 px-1 text-[.875rem] font-semibold text-mute">{L('Prévenir aussi avant', 'Also alert before')}</p>
          <Seg label={L('Prévenir avant', 'Alert before')} value={before} onChange={(v) => save({ prayers: Object.fromEntries(FIVE.map((k) => [k, { ...r.prayers[k], before: v }])) })} options={[[0, L('Non', 'No')], [5, '5 min'], [10, '10 min'], [20, '20 min']]} /></div>
        <Group title={L('Avant que le temps finisse', 'Before the time ends')} foot={L('Seulement si la prière n’est pas cochée, 30 minutes avant la fin.', 'Only if the prayer isn’t ticked, 30 minutes before the end.')}>
          {FIVE.filter((k) => k !== 'isha').map((k) => <Row key={k} title={prayerName(k, lang)} right={<Toggle on={r.prayers[k]?.last} label={L(`Fin de ${prayerName(k, 'fr')}`, `End of ${prayerName(k, 'en')}`)} onChange={(v) => { prayer(k, { last: v }); if (v && !s.track) set({ track: true, trackedSince: s.trackedSince || today(s) }); if (v && isNative) planReminders(true); }} />} />)}
        </Group>
        <Group title={L('Réveil de Fajr', 'Fajr alarm')} foot={cap.alarm || !isNative ? L('Un vrai réveil : il sonne même en silencieux. Noor suit le soleil et l’avance ou le recule de quelques minutes chaque jour.', 'A real alarm: it rings even in silent mode. Noor follows the sun and moves it by a few minutes each day.') : L('Il faut iOS 26 ou plus.', 'Requires iOS 26 or later.')}>
          <Row title={L('Me réveiller', 'Wake me up')} sub={a.on && rings ? L(`Demain à ${rings}`, `Tomorrow at ${rings}`) : undefined} right={<Toggle on={a.on} label={L('Réveil de Fajr', 'Fajr alarm')} onChange={(v) => save({ alarm: { ...a, on: v } }, v)} />} />
          {a.on && <><Pick on={a.mode === 'last'} title={L('Dormir le plus possible', 'Sleep as long as possible')} sub={L('20 minutes avant le lever du soleil', '20 minutes before sunrise')} onClick={() => save({ alarm: { on: true, mode: 'last', minutes: 20 } })} />
            <Pick on={a.mode === 'fajr'} title={L('À l’heure de Fajr', 'At Fajr time')} onClick={() => save({ alarm: { on: true, mode: 'fajr', minutes: 0 } })} />
            <Pick on={a.mode === 'suhoor'} title={L('Pour le souhour ou la prière de nuit', 'For suhoor or night prayer')} sub={L('45 minutes avant Fajr', '45 minutes before Fajr')} onClick={() => save({ alarm: { on: true, mode: 'suhoor', minutes: 45 } })} /></>}
        </Group>
        <Group title={L('Ton verset du jour', 'Your verse of the day')}>
          <Row title={L('Me l’envoyer', 'Send it to me')} right={<Toggle on={r.verse.on} label={L('Verset du jour', 'Verse of the day')} onChange={(v) => save({ verse: { ...r.verse, on: v } }, v)} />} />
          {r.verse.on && <><Pick on={!r.verse.prayer} title={L('À heure fixe', 'At a set time')} sub={!r.verse.prayer ? hm(r.verse.at) : undefined} onClick={() => save({ verse: { ...r.verse, prayer: '' } })} />
            {!r.verse.prayer && <label className="flex min-h-[3.4rem] items-center justify-between px-4"><span className="text-mute">{L('Heure', 'Time')}</span><input type="time" value={hm(r.verse.at)} onChange={(e) => { const [h, m] = e.target.value.split(':').map(Number); if (!Number.isNaN(h)) save({ verse: { ...r.verse, at: h * 60 + m } }); }} className="min-h-10 rounded-xl bg-night/70 px-3 font-semibold outline-none" /></label>}
            {FIVE.map((k) => <Pick key={k} on={r.verse.prayer === k} title={L(`Après ${prayerName(k, 'fr')}`, `After ${prayerName(k, 'en')}`)} sub={fav?.prayer === k ? L(`Tu ouvres souvent Noor à ce moment, ${fav.after} min après`, `You often open Noor then, ${fav.after} min after`) : undefined} onClick={() => save({ verse: { ...r.verse, prayer: k, after: fav?.prayer === k ? fav.after : 10 } })} />)}</>}
        </Group>
        <Group title={L('Dans la semaine', 'During the week')}>
          <Row title={L('Al-Kahf le vendredi', 'Al-Kahf on Friday')} right={<Toggle on={r.kahf} label="Al-Kahf" onChange={(v) => save({ kahf: v }, v)} />} />
          <Row title={L('Lundi et jeudi', 'Monday and Thursday')} sub={L('Noor te propose le jeûne la veille au soir', 'Noor suggests the fast the evening before')} right={<Toggle on={s.monthu} label={L('Lundi et jeudi', 'Monday and Thursday')} onChange={(v) => { set({ monthu: v }); if (v && isNative) planReminders(true); }} />} />
        </Group>
        <Btn onClick={onClose}>{L('Terminé', 'Done')}</Btn>
      </div>
    </Sheet>
  );
}
export { fromKey };
