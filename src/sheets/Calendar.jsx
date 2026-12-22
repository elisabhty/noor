import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Minus, Plus } from 'lucide-react';
import { useStore, set, hereOf, civilToday, today } from '../lib/store.js';
import { EVENTS, hijriMonth, hijriOf, untilRamadan, upcoming } from '../lib/hijri.js';
import { hijriNow } from '../lib/prayer.js';
import { fastSeason, planQada } from '../lib/fasting.js';
import { refText } from '../lib/moments.js';
import { addDays, dowOf, fmtCivil, fmtLeft, fromKey, keyOf } from '../lib/tz.js';
import { now } from '../lib/clock.js';
import { Btn, Card, Group, IconBtn, Row, Seg, Sheet, success, useL } from '../components/ui.jsx';

export default function Calendar({ onClose, tab: first = 'month' }) {
  const s = useStore(), { lang } = s, L = useL(), here = hereOf(s), [tab, setTab] = useState(first), c0 = civilToday(s), h0 = here ? hijriNow(here, now(), { adjust: s.adjust, sunset: s.sunset, madhab: s.madhab }) : hijriOf(c0, s.adjust);
  const days0 = (n) => L(`${n} jour${n > 1 ? 's' : ''}`, `${n} day${n > 1 ? 's' : ''}`);
  return (
    <Sheet tall title={`${h0.day} ${hijriMonth(h0.month, lang)} ${h0.year}`} sub={h0.after ? L('Le jour a changé au Maghrib.', 'The day changed at Maghrib.') : fmtCivil(c0, lang, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} onClose={onClose}>
      <Seg label={L('Vue', 'View')} value={tab} onChange={setTab} options={[['month', L('Calendrier', 'Calendar')], ['fasting', L('Rattraper', 'Make up')]]} />
      <div className="h-5" />{tab === 'month' ? <Month c0={c0} days0={days0} /> : <Fasting c0={c0} days0={days0} />}<div className="h-8" />
    </Sheet>
  );
}

function Month({ c0, days0 }) {
  const s = useStore(), { lang } = s, L = useL(), [shift, setShift] = useState(0);
  const month = useMemo(() => {
    let c = addDays(c0, -(hijriOf(c0, s.adjust).day - 1));
    for (let i = 0; i < Math.abs(shift); i++) { c = addDays(c, shift > 0 ? 31 : -1); c = addDays(c, -(hijriOf(c, s.adjust).day - 1)); }
    const h = hijriOf(c, s.adjust), list = []; for (let i = 0; i < 31; i++) { const d = addDays(c, i), x = hijriOf(d, s.adjust); if (x.month !== h.month) break; list.push({ d, x }); }
    return { h, list };
  }, [shift, s.adjust, keyOf(c0)]); // eslint-disable-line
  const mondayFirst = lang === 'fr', lead = (dowOf(month.list[0].d) + (mondayFirst ? 6 : 0)) % 7, heads = Array.from({ length: 7 }, (_, i) => addDays({ y: 2026, m: 11, d: mondayFirst ? 2 : 1 }, i));
  const next = upcoming(c0, s.adjust).filter((x) => x.e.id !== 'tasua').slice(0, 5);
  return (<>
    <div className="flex items-center justify-between"><IconBtn icon={ChevronLeft} label={L('Mois précédent', 'Previous month')} onClick={() => setShift(shift - 1)} /><p className="text-center font-bold">{hijriMonth(month.h.month, lang)} {month.h.year}<span className="block text-[.8125rem] font-normal text-mute">{fmtCivil(month.list[0].d, lang, { day: 'numeric', month: 'short' })} – {fmtCivil(month.list[month.list.length - 1].d, lang, { day: 'numeric', month: 'short', year: 'numeric' })}</span></p><IconBtn icon={ChevronRight} label={L('Mois suivant', 'Next month')} onClick={() => setShift(shift + 1)} /></div>
    <div className="mt-3 grid grid-cols-7 gap-y-1 text-center">
      {heads.map((h, i) => <span key={i} className="pb-1 text-[.75rem] font-semibold text-mute">{fmtCivil(h, lang, { weekday: 'narrow' })}</span>)}
      {Array.from({ length: lead }, (_, i) => <span key={`x${i}`} />)}
      {month.list.map(({ d, x }) => { const on = keyOf(d) === keyOf(c0), white = x.day >= 13 && x.day <= 15 && x.month !== 9, ev = EVENTS.some((e) => e.m === x.month && e.d === x.day);
        return <span key={x.day} className={`mx-auto flex h-11 w-11 flex-col items-center justify-center rounded-full leading-none ${on ? 'bg-gold text-night' : ev ? 'bg-leaf/25' : white ? 'ring-1 ring-cream/40' : ''}`}><span className="text-[min(1rem,4.5vw)] font-bold tabular-nums">{x.day}</span><span className={`mt-0.5 text-[min(.6875rem,2.9vw)] tabular-nums ${on ? '' : 'text-mute'}`}>{d.d}</span></span>; })}
    </div>
    <p className="mt-3 text-[.8125rem] text-mute">{L('Entourés : les jours blancs. En vert : les repères de l’année.', 'Circled: the white days. In green: key dates.')}</p>
    <div className="h-6" />
    <Group title={L('À venir', 'Coming up')} foot={L('Dates calculées (Umm al-Qura). Elles peuvent bouger d’un jour selon la lune.', 'Calculated dates (Umm al-Qura). They may shift by a day with the moon.')}>
      {next.map((x) => <Row key={x.e.id} title={x.e[lang]} sub={fmtCivil(x.date, lang, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} value={x.inDays ? days0(x.inDays) : L('aujourd’hui', 'today')} />)}
    </Group>
    <div className="h-6" />
    <p className="mb-2 px-1 text-[.875rem] font-semibold text-mute">{L('Ma mosquée annonce un autre jour', 'My mosque announces another day')}</p>
    <Seg label={L('Ajustement', 'Adjustment')} value={s.adjust} onChange={(v) => set({ adjust: v })} options={[-2, -1, 0, 1, 2].map((n) => [n, n > 0 ? `+${n}` : String(n).replace('-', '−')])} />
  </>);
}

function Fasting({ c0, days0 }) {
  const s = useStore(), { lang, qada } = s, L = useL(), here = hereOf(s), k = today(s), until = untilRamadan(c0, s.adjust), did = qada.days.includes(k);
  const plan = useMemo(() => here && planQada({ left: qada.left, from: did ? addDays(c0, 1) : c0, place: here, madhab: s.madhab, adjust: s.adjust }), [qada.left, did, here, s.madhab, s.adjust, k]); // eslint-disable-line
  const season = here && fastSeason(here, c0, s.madhab), step = (n) => set({ qada: { ...qada, left: Math.max(0, Math.min(60, qada.left + n)) } });
  return (<>
    <Card className="flex items-center gap-3"><div className="flex-1"><p className="font-semibold">{L('Jours à rattraper', 'Days to make up')}</p><p className="text-[.9375rem] leading-snug text-mute">{until ? L(`Ramadan dans ${days0(until)}`, `Ramadan in ${days0(until)}`) : L('C’est Ramadan', 'It’s Ramadan')}</p></div>
      <IconBtn icon={Minus} label={L('Un de moins', 'One less')} onClick={() => step(-1)} /><span className="w-10 text-center text-[1.6rem] font-bold tabular-nums" aria-live="polite">{qada.left}</span><IconBtn icon={Plus} label={L('Un de plus', 'One more')} onClick={() => step(1)} /></Card>
    {qada.left > 0 && plan && until > 0 && (<>
      {season?.short && <p className="mt-4 leading-snug text-gold">{L(`C’est le bon moment : à ${here.fr}, un jeûne dure ${fmtLeft(season.len, 'fr')} aujourd’hui, contre ${fmtLeft(season.max, 'fr')} en été.`, `Now is a good time: in ${here.en}, a fast lasts ${fmtLeft(season.len, 'en')} today, versus ${fmtLeft(season.max, 'en')} in summer.`)}</p>}
      <div className="h-5" />
      <Group title={L('Le rythme que propose Noor', 'The pace Noor suggests')} foot={plan.late ? L('Il reste moins de jours que de jeûnes. Ce qui dépasse pourra se rattraper après le Ramadan ; demande conseil si besoin.', 'There are fewer days left than fasts. The rest can be made up after Ramadan; ask for advice if needed.') : L(`Lundis, jeudis et jours blancs d’abord. Tu finirais ${days0(plan.spare)} avant le Ramadan. ${refText('b1950', 'fr')}.`, `Mondays, Thursdays and white days first. You’d finish ${days0(plan.spare)} before Ramadan. ${refText('b1950', 'en')}.`)}>
        {plan.list.slice(0, 10).map((d) => <Row key={d.k} title={fmtCivil(d.c, lang)} sub={d.white ? L('Jour blanc', 'White day') : undefined} value={fmtLeft(d.len, lang)} />)}
        {plan.list.length > 10 && <p className="px-4 py-3 text-mute">{L(`Et ${plan.list.length - 10} autres`, `And ${plan.list.length - 10} more`)}</p>}
      </Group>
      <Btn className="mt-5 w-full" disabled={did} onClick={() => { set({ qada: { left: qada.left - 1, days: [...qada.days, k] } }); success(); }}>{did ? L('Jeûne d’aujourd’hui noté', 'Today’s fast noted') : L('J’ai jeûné aujourd’hui', 'I fasted today')}</Btn>
    </>)}
    {!qada.left && <p className="mt-4 leading-snug text-mute">{qada.days.length ? L('Tout est rattrapé. Qu’Allah accepte.', 'All made up. May Allah accept.') : L('Indique combien de jours il te reste. Noor répartit l’effort et choisit les journées les plus courtes.', 'Enter how many days you have left. Noor spreads the effort and picks the shortest days.')}</p>}
  </>);
}
export { fromKey };
