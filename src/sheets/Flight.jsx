import { useMemo, useState } from 'react';
import { ArrowRight, Sun } from 'lucide-react';
import { useStore, hereOf } from '../lib/store.js';
import { flightPrayers, guessMinutes } from '../lib/flight.js';
import { prayerName } from '../lib/moments.js';
import { refText } from '../lib/moments.js';
import { addDays, civil, fmtTime, fromKey, instant, keyOf } from '../lib/tz.js';
import { now } from '../lib/clock.js';
import PlaceSearch from '../components/PlaceSearch.jsx';
import WorldMap from '../components/WorldMap.jsx';
import { Passage } from '../components/Verse.jsx';
import { Btn, Card, Seg, Sheet, tick, useL } from '../components/ui.jsx';

const pad = (n) => String(n).padStart(2, '0');

export default function Flight({ onClose, preset = {} }) {
  const s = useStore(), { lang } = s, L = useL(), here = hereOf(s), [from, setFrom] = useState(preset.from || here), [to, setTo] = useState(preset.to || null), [pick, setPick] = useState(null);
  const start = preset.day || addDays(civil(now(), from?.tz || 'UTC'), 1), [day, setDay] = useState(keyOf(start)), [time, setTime] = useState(preset.clock ? `${pad(preset.clock.h)}:${pad(preset.clock.mi)}` : '14:00'), [mins, setMins] = useState(null), [clock, setClock] = useState('from');
  const auto = from && to ? guessMinutes(from, to) : 0, minutes = mins ?? auto;
  const plan = useMemo(() => { if (!from || !to || !day || !time) return null; const [h, mi] = time.split(':').map(Number); const dep = instant({ ...fromKey(day), h, mi }, from.tz); return { dep, ...flightPrayers({ from, to, dep, minutes, madhab: s.madhab }) }; }, [from, to, day, time, minutes, s.madhab]);
  const tz = clock === 'from' ? from?.tz : to?.tz, dur = (m) => `${Math.floor(m / 60)} h ${pad(m % 60)}`;
  const CityBtn = ({ p, side, label }) => <button type="button" onClick={() => { tick(); setPick(side); }} className="min-w-0 flex-1 rounded-[1.4rem] bg-card/80 px-4 py-3 text-left"><span className="block text-[.8125rem] text-mute">{label}</span><span className={`block truncate text-[1.125rem] font-bold ${p ? '' : 'text-gold'}`}>{p ? p[lang] : L('Choisir', 'Choose')}</span></button>;
  return (
    <Sheet tall title={L('Prières en vol', 'In-flight prayers')} sub={L('Noor suit la route et la hauteur réelle du soleil au hublot.', 'Noor follows the route and the sun’s real height at the window.')} onClose={onClose}>
      <div className="flex items-center gap-2"><CityBtn p={from} side="from" label={L('Départ', 'From')} /><ArrowRight size={20} className="shrink-0 text-mute" aria-hidden /><CityBtn p={to} side="to" label={L('Arrivée', 'To')} /></div>
      {pick && <div className="mt-3"><PlaceSearch focus onPick={(c) => { (pick === 'from' ? setFrom : setTo)(c); setPick(null); setMins(null); }} /></div>}
      <div className="mt-3 flex gap-2">
        <label className="flex-1 rounded-[1.4rem] bg-card/80 px-4 py-2"><span className="block text-[.8125rem] text-mute">{L('Jour', 'Day')}</span><input type="date" value={day} onChange={(e) => setDay(e.target.value)} className="min-h-9 w-full bg-transparent font-semibold outline-none" /></label>
        <label className="rounded-[1.4rem] bg-card/80 px-4 py-2"><span className="block text-[.8125rem] text-mute">{L('Heure locale', 'Local time')}</span><input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="min-h-9 bg-transparent font-semibold outline-none" /></label>
      </div>
      {plan && (<>
        <label className="mt-4 block px-1"><span className="flex justify-between font-medium"><span>{L('Durée du vol', 'Flight time')}</span><span className="tabular-nums">{dur(minutes)}</span></span><input type="range" min={40} max={1080} step={5} value={minutes} onChange={(e) => setMins(+e.target.value)} className="w-full" /></label>
        <div className="-mx-5 mt-2"><WorldMap date={new Date(+plan.dep + minutes * 30000)} places={[{ ...from, main: true, label: undefined }, { ...to, label: undefined }]} route={plan.track} /></div>
        <div className="mt-4"><Seg label={L('Heures affichées', 'Times shown in')} value={clock} onChange={setClock} options={[['from', L(`Heure de ${from.fr}`, `${from.en} time`)], ['to', L(`Heure de ${to.fr}`, `${to.en} time`)]]} /></div>
        <ol className="mt-4 flex flex-col gap-1">
          <Line at={fmtTime(plan.dep, tz, lang)} title={L('Décollage', 'Take-off')} />
          {plan.events.map((e) => <Line key={e.key} at={fmtTime(e.at, tz, lang)} title={prayerName(e.key, lang)} sub={L(`${dur(e.after)} après le décollage`, `${dur(e.after)} after take-off`)} on={e.key !== 'sunrise'} />)}
          <Line at={fmtTime(plan.arr, tz, lang)} title={L('Atterrissage', 'Landing')} last />
        </ol>
        {!plan.events.some((e) => e.key !== 'sunrise') && <Card className="mt-3 flex gap-3"><Sun size={20} className="shrink-0 text-gold" aria-hidden /><p className="leading-snug">{L('Aucune nouvelle prière ne commence pendant ce vol.', 'No new prayer begins during this flight.')}</p></Card>}
        {plan.sunUpAgain && <Card className="mt-3 flex gap-3"><Sun size={20} className="shrink-0 text-gold" aria-hidden /><p className="leading-snug">{L('Vers l’ouest, le soleil peut remonter après s’être couché. Fie-toi au hublot.', 'Heading west, the sun may rise again after setting. Trust the window.')}</p></Card>}
        <p className="mt-4 text-[.875rem] leading-snug text-mute">{L('Heures indicatives : la route et le retard comptent. Pour raccourcir ou regrouper en voyage, demande à quelqu’un de savant.', 'Indicative times: the route and delays matter. To shorten or combine prayers while travelling, ask someone knowledgeable.')}</p>
        <h3 className="mt-6 text-[1.125rem] font-bold">{L('L’invocation du voyage', 'The traveller’s supplication')} <span className="text-[.875rem] font-normal text-mute">{refText('t3446', lang)}</span></h3>
        <Passage refId="43:13-14" />
      </>)}
      {!to && !pick && <Btn className="mt-6 w-full" onClick={() => setPick('to')}>{L('Choisir la ville d’arrivée', 'Choose the arrival city')}</Btn>}
      <div className="h-8" />
    </Sheet>
  );
}
const Line = ({ at, title, sub, on, last }) => (
  <li className="flex gap-4"><span className="w-[4.6rem] shrink-0 pt-0.5 text-right font-bold tabular-nums">{at}</span>
    <span className="flex flex-col items-center"><span className={`mt-1.5 h-3 w-3 shrink-0 rounded-full ${on ? 'bg-gold' : 'bg-line'}`} />{!last && <span className="w-0.5 flex-1 bg-line/70" />}</span>
    <span className="pb-5"><span className="block font-semibold">{title}</span>{sub && <span className="block text-[.9375rem] text-mute">{sub}</span>}</span></li>
);
