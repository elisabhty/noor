import { Check, Pause, Play } from 'lucide-react';
import { useStore, set, hereOf, inPause, lightOf, paused, pauseDays, today, toggleMark, togglePause } from '../lib/store.js';
import { insights, streakOf } from '../lib/tracker.js';
import { FIVE, fiveOf } from '../lib/prayer.js';
import { prayerName } from '../lib/moments.js';
import { addDays, fmtCivil, fromKey, keyOf } from '../lib/tz.js';
import useNow from '../lib/useNow.js';
import Noor from '../components/Noor.jsx';
import { Btn, Card, Sheet, success, tick, useL } from '../components/ui.jsx';

export function insightText(x, lang) {
  const P = (k) => prayerName(k, lang), fr = lang === 'fr', n = (v) => v.toFixed(1).replace('.', fr ? ',' : '.').replace(/[,.]0$/, '');
  switch (x.id) {
    case 'weekendFajr': return fr ? ['Fajr t’échappe surtout le week-end.', 'Me prévenir avant la fin de Fajr'] : ['Fajr mostly slips on weekends.', 'Alert me before Fajr ends'];
    case 'weak': return fr ? [`${P(x.prayer)} est la plus difficile à tenir en ce moment : ${x.pct} % des jours.`, `Me prévenir avant la fin ${x.prayer === 'asr' ? 'd’' : 'de '}${P(x.prayer)}`] : [`${P(x.prayer)} is the hardest to keep right now: ${x.pct}% of days.`, `Alert me before ${P(x.prayer)} ends`];
    case 'late': return fr ? [`Tu pries souvent ${P(x.prayer)} en toute fin de temps.`, 'Me prévenir dès l’heure venue'] : [`You often pray ${P(x.prayer)} right at the end.`, 'Alert me as soon as it starts'];
    case 'up': return fr ? [`Belle semaine : ${n(x.to)} prières par jour, contre ${n(x.from)} la semaine d’avant.`] : [`A good week: ${n(x.to)} prayers a day, up from ${n(x.from)}.`];
    case 'steady': return fr ? ['Tu tiens tes prières presque chaque jour. Continue comme ça.'] : ['You keep your prayers almost every day. Keep going.'];
    case 'start': return fr ? [`Commence par une seule prière. ${P(x.prayer)} est la plus facile pour toi en ce moment.`] : [`Start with one prayer. ${P(x.prayer)} is the easiest for you right now.`];
    default: return fr ? [`${P(x.prayer)} est ton point fort : ${x.pct} % des jours.`] : [`${P(x.prayer)} is your strong point: ${x.pct}% of days.`];
  }
}

export default function Light({ onClose, open }) {
  const s = useStore(), { lang } = s, L = useL(), now = useNow(), here = hereOf(s), k0 = today(s), light = lightOf(s, k0), streak = streakOf(s, k0), rest = paused(s), pd = pauseDays(s);
  const ins = here && insights(s, here, now, s.madhab), week = Array.from({ length: 7 }, (_, i) => addDays(fromKey(k0), i - 6));
  const help = (h) => { const cur = s.remind.prayers[h.prayer] || {}; set({ remind: { ...s.remind, prayers: { ...s.remind.prayers, [h.prayer]: { ...cur, [h.type === 'last' ? 'last' : 'on']: true } } } }); success(); };
  const helped = (h) => s.remind.prayers[h.prayer]?.[h.type === 'last' ? 'last' : 'on'];
  return (
    <Sheet tall title={L('Ta lumière', 'Your light')} onClose={onClose}>
      <div className="flex flex-col items-center text-center">
        <Noor size={118} mood={light >= 1 ? 'wow' : rest ? 'calm' : 'happy'} light={rest ? 0.7 : light} />
        <p className="mt-2 text-[1.35rem] font-bold">{rest ? L('Noor veille pendant ta pause', 'Noor keeps watch while you rest') : light >= 1 ? L('Noor brille de tout son éclat', 'Noor is shining bright') : light > 0 ? L('Noor s’éclaire avec toi', 'Noor lights up with you') : L('Un geste, et Noor s’allume', 'One step, and Noor lights up')}</p>
        <p className="mt-1 max-w-[20rem] leading-snug text-mute">{rest ? L('Rien n’est compté, rien n’est perdu.', 'Nothing is counted, nothing is lost.') : L('Tes prières, un peu de dhikr, un verset : chaque geste nourrit sa flamme.', 'Your prayers, some dhikr, a verse: each step feeds the flame.')}</p>
        {streak > 1 && <p className="mt-3 rounded-full bg-gold/15 px-4 py-1.5 font-semibold text-gold">{L(`${streak} jours de suite`, `${streak} days in a row`)}</p>}
      </div>
      {here && <div className="mt-6 rounded-[1.6rem] bg-card/80 p-4">
        <div className="grid grid-cols-[minmax(0,4.4rem)_repeat(7,minmax(0,1fr))] items-center gap-y-2">
          <span />{week.map((c) => <span key={keyOf(c)} className={`text-center text-[min(.75rem,4vw)] font-semibold ${keyOf(c) === k0 ? 'text-gold' : 'text-mute'}`}>{fmtCivil(c, lang, { weekday: 'narrow' })}<span className="block tabular-nums">{c.d}</span></span>)}
          {FIVE.map((p) => [<span key={p} className="text-[min(.875rem,4.4vw)] font-medium">{prayerName(p, lang)}</span>, ...week.map((c) => {
            const k = keyOf(c), at = fiveOf(here, c, s.madhab).find((x) => x.key === p).at, on = s.marks[k]?.[p], off = at > now, pz = inPause(s.pauses, k);
            return <button key={p + k} type="button" disabled={off} onClick={() => { tick(); toggleMark(k, p); }} aria-pressed={!!on} aria-label={`${prayerName(p, lang)}, ${fmtCivil(c, lang)}`} className="flex h-9 items-center justify-center">
              <span className={`flex h-6 w-6 items-center justify-center rounded-full ${on ? 'bg-gold text-night' : pz ? 'bg-line/40' : off ? 'border border-line/40' : 'border-2 border-line'}`}>{on ? <Check size={14} strokeWidth={3.5} aria-hidden /> : pz ? <span className="h-0.5 w-2 rounded bg-mute" /> : null}</span></button>;
          })])}
        </div>
      </div>}
      <h3 className="mb-2 mt-7 text-[1.125rem] font-bold">{L('Ce que Noor remarque', 'What Noor notices')}</h3>
      {ins?.need > 0 ? <Card className="leading-snug text-mute">{L(`Encore ${ins.need} jour${ins.need > 1 ? 's' : ''} de suivi, et Noor pourra t’aider là où c’est difficile. Tout reste sur ton téléphone.`, `${ins.need} more day${ins.need > 1 ? 's' : ''} of tracking and Noor can help where it’s hard. Everything stays on your phone.`)}</Card>
        : ins?.list.map((x) => { const [t, b] = insightText(x, lang); return <Card key={x.id + (x.prayer || '')} className="mb-3 leading-snug"><p>{t}</p>{b && x.help && (helped(x.help) ? <p className="mt-2 flex items-center gap-2 font-semibold text-leaf"><Check size={18} aria-hidden />{L('Rappel activé', 'Reminder on')}</p> : <Btn small kind="soft" className="mt-3" onClick={() => help(x.help)}>{b}</Btn>)}</Card>; })}
      <h3 className="mb-2 mt-6 text-[1.125rem] font-bold">{L('Pause', 'Pause')}</h3>
      <Card>
        <p className="leading-snug">{rest ? L(`En pause depuis ${pd} jour${pd > 1 ? 's' : ''}. Les widgets montrent un verset et du dhikr à la place des prières.`, `Paused for ${pd} day${pd > 1 ? 's' : ''}. Widgets show a verse and dhikr instead of prayers.`) : L('Règles, maladie, voyage : mets les prières en pause. Ta série est gardée, les rappels se taisent, et tes jours de Ramadan sont notés pour plus tard.', 'Period, illness, travel: pause your prayers. Your streak is kept, reminders go quiet, and Ramadan days are noted for later.')}</p>
        <Btn kind={rest ? 'gold' : 'soft'} className="mt-4 w-full" onClick={togglePause}>{rest ? <><Play size={18} aria-hidden />{L('Reprendre', 'Resume')}</> : <><Pause size={18} aria-hidden />{L('Me mettre en pause', 'Pause')}</>}</Btn>
      </Card>
      <Btn kind="ghost" className="mb-6 mt-3 w-full" onClick={() => open('calendar', { tab: 'fasting' })}>{L('Jours de jeûne à rattraper', 'Fasting days to make up')}</Btn>
    </Sheet>
  );
}
