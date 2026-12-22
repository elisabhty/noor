import { useState } from 'react';
import { Bell, Check, ChevronLeft, ChevronRight, Compass, Moon, MoonStar, Plane, Plus, SlidersHorizontal } from 'lucide-react';
import { useStore, hereOf, nameOf, others, paused, toggleMark } from '../lib/store.js';
import { METHODS, PRAYER_KEYS, dayTimes, fastLength, methodId, night, stateAt } from '../lib/prayer.js';
import { hijriLabel, hijriOf } from '../lib/hijri.js';
import { prayerName } from '../lib/moments.js';
import { addDays, civil, daysBetween, diff, fmtCivil, fmtLeft, fmtTime, keyOf } from '../lib/tz.js';
import useNow from '../lib/useNow.js';
import Sky, { Night, skyOf } from '../components/Sky.jsx';
import { Btn, Group, IconBtn, Row, success, tick, useL } from '../components/ui.jsx';

export default function Prayers({ open }) {
  const s = useStore(), { lang } = s, L = useL(), now = useNow(15000), here = hereOf(s), [sel, setSel] = useState(null), [shift, setShift] = useState(0);
  if (!here) return <div className="safe-top"><h1 className="pt-3 text-[1.9rem] font-bold">{L('Prières', 'Prayers')}</h1><Btn className="mt-6" onClick={() => open('add')}>{L('Choisir ma ville', 'Choose my city')}</Btn></div>;
  const p = s.places.find((x) => x.id === sel) || here, main = p === here, today = civil(now, p.tz), day = addDays(today, shift), key = keyOf(day), t = dayTimes(p, day, s.madhab), st = stateAt(p, now, s.madhab), n = night(p, day, s.madhab), d = diff(p.tz, here.tz, t[2]), rest = paused(s);
  const label = shift === 0 ? L('Aujourd’hui', 'Today') : shift === 1 ? L('Demain', 'Tomorrow') : shift === -1 ? L('Hier', 'Yesterday') : fmtCivil(day, lang, { weekday: 'long' }), m = methodId(p);
  const Tile = ({ icon: I, title, onClick }) => <button type="button" onClick={() => { tick(); onClick(); }} className="press flex min-h-[5.6rem] flex-col items-start justify-between rounded-[1.4rem] bg-card/80 p-4 text-left"><I size={22} className="text-gold" aria-hidden /><span className="font-semibold leading-tight">{title}</span></button>;
  return (
    <div>
      <header className="relative -mx-5 overflow-hidden rounded-b-[2.2rem]" style={{ background: skyOf(p, now) }}>
        <Night place={p} date={now} moon={[338, 78]} inset />
        <div className="safe-top relative px-5">
          <h1 className="pt-3 text-[1.9rem] font-bold leading-tight">{L('Prières', 'Prayers')}</h1>
          <div className="scroll -mx-5 mt-2 flex gap-2 overflow-x-auto px-5 pb-1"><div role="tablist" aria-label={L('Lieux', 'Places')} className="contents">
            {[here, ...others(s)].map((x) => <button key={x.id} type="button" role="tab" aria-selected={x === p} onClick={() => { tick(); setSel(x.id); setShift(0); }} className={`min-h-10 shrink-0 rounded-full px-4 font-semibold ${x === p ? 'bg-gold text-night' : 'bg-night/35'}`}>{nameOf(x, lang)}</button>)}</div>
            <button type="button" aria-label={L('Ajouter un lieu', 'Add a place')} onClick={() => { tick(); open('add'); }} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-night/35"><Plus size={18} aria-hidden /></button>
          </div>
        </div>
        <Sky place={p} date={now} madhab={s.madhab} height={116} />
      </header>

      <div className="mx-auto max-w-[40rem]">
      <div className="mt-4 flex items-center justify-between"><IconBtn icon={ChevronLeft} label={L('Jour précédent', 'Previous day')} onClick={() => setShift(shift - 1)} />
        <button type="button" onClick={() => { tick(); setShift(0); }} className="text-center"><span className="block text-[1.125rem] font-bold first-letter:uppercase">{label}</span><span className="block text-[.875rem] text-mute">{fmtCivil(day, lang, { day: 'numeric', month: 'long' })} · {hijriLabel(hijriOf(day, s.adjust), lang)}</span></button>
        <IconBtn icon={ChevronRight} label={L('Jour suivant', 'Next day')} onClick={() => setShift(shift + 1)} /></div>

      <div className="mt-3 overflow-hidden rounded-[1.6rem] bg-card/80">
        {PRAYER_KEYS.map((k, i) => {
          const at = t[i], rise = k === 'sunrise', on = !!s.marks[key]?.[k], due = at <= now, cur = !rise && shift === 0 && st.current?.key === k && +st.current.at === +at, next = !rise && +st.next.at === +at, end = cur ? st.end : null, pct = cur ? Math.max(0, Math.min(1, (now - at) / (end - at))) : 0;
          return (
            <div key={k} className={`relative flex items-center gap-3 pl-2 pr-5 ${rise ? 'min-h-10' : 'min-h-[3.9rem]'} ${i ? 'border-t border-line/30' : ''}`}>
              {cur && <span className="absolute inset-y-0 left-0 bg-gold/12" style={{ width: `${pct * 100}%` }} aria-hidden />}
              {rise ? <span className="w-11" /> : main ? (
                <button type="button" disabled={!due} aria-pressed={on} aria-label={`${prayerName(k, lang)} ${on ? L('faite', 'done') : L('à cocher', 'not ticked')}`} onClick={() => { if (on) tick(); else success(); toggleMark(key, k); }} className="relative flex h-11 w-11 items-center justify-center">
                  <span className={`flex h-7 w-7 items-center justify-center rounded-full ${on ? 'pop bg-gold text-night' : due && !rest ? `border-2 ${cur ? 'border-gold' : 'border-cream/45'}` : ''}`}>{on ? <Check size={16} strokeWidth={3.5} aria-hidden /> : due && !rest ? null : <span className="h-1.5 w-1.5 rounded-full bg-cream/40" />}</span></button>) : <span className="w-3" />}
              <span className="relative flex-1"><span className={`block ${rise ? 'text-[.9375rem] text-mute' : `text-[1.0625rem] font-semibold ${next ? 'text-gold' : ''}`}`}>{prayerName(k, lang)}</span>
                {(cur || next) && <span className="block text-[.875rem] text-mute">{cur ? L(`jusqu’à ${fmtTime(end, p.tz, lang)}`, `until ${fmtTime(end, p.tz, lang)}`) : L(`dans ${fmtLeft(at - now, lang)}`, `in ${fmtLeft(at - now, lang)}`)}</span>}</span>
              {!main && d !== 0 && !rise && <span className="relative text-[.9375rem] tabular-nums text-mute">{fmtTime(at, here.tz, lang)}</span>}
              <span className={`relative min-w-[4rem] text-right tabular-nums ${rise ? 'text-[.9375rem] text-mute' : `text-[1.1875rem] font-bold ${next ? 'text-gold' : ''}`}`}>{fmtTime(at, p.tz, lang)}</span>
            </div>
          );
        })}
      </div>
      <button type="button" onClick={() => { tick(); open('place', { id: p.id }); }} className="mt-2 min-h-11 px-1 text-left text-[.875rem] leading-snug text-mute">{p.custom || p.adj ? L('Calé sur ta mosquée', 'Matched to your mosque') : `${METHODS[m][lang]}${p.method ? '' : L(', choisie selon le pays', ', chosen by country')}`}{!main && d !== 0 ? L('. En gris, l’heure chez toi.', '. In grey, your time.') : ''}</button>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <Tile icon={Bell} title={L('Rappels et réveil', 'Reminders and alarm')} onClick={() => open('reminders')} />
        <Tile icon={Compass} title="Qibla" onClick={() => open('qibla')} />
        <Tile icon={SlidersHorizontal} title={L('Caler sur ma mosquée', 'Match my mosque')} onClick={() => open('calibrate', { id: p.id })} />
        <Tile icon={Plane} title={L('Prières en vol', 'In-flight prayers')} onClick={() => open('flight')} />
      </div>
      <div className="mt-6">
        <Group level="h2" title={L('La nuit et le jeûne', 'Night and fasting')}>
          <Row icon={Moon} tint="text-mute" title={L('Milieu de la nuit', 'Middle of the night')} value={<span className="font-semibold tabular-nums text-cream">{fmtTime(n.midnight, p.tz, lang)}</span>} />
          <Row icon={MoonStar} tint="text-mute" title={L('Dernier tiers de la nuit', 'Last third of the night')} value={<span className="font-semibold tabular-nums text-cream">{fmtTime(n.lastThird, p.tz, lang)}</span>} />
          <Row title={L('Durée du jeûne', 'Length of the fast')} value={<span className="font-semibold tabular-nums text-cream">{fmtLeft(fastLength(p, day, s.madhab), lang)}</span>} />
          <Row title={L('Ta semaine', 'Your week')} onClick={() => open('light')} />
        </Group>
      </div>
      <div className="h-4" />
      </div>
    </div>
  );
}
export { daysBetween };
