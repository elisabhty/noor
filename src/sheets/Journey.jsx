import { useState } from 'react';
import { BookOpen, CloudRain, HandHeart, Moon, Repeat, Sparkles } from 'lucide-react';
import { useStore, set, today, didAct } from '../lib/store.js';
import { journey, unlockedDays, REASONS } from '../lib/journey.js';
import Noor from '../components/Noor.jsx';
import JourneyPath from '../components/JourneyPath.jsx';
import { Passage } from '../components/Verse.jsx';
import { plus } from '../lib/paywall.js';
import { Btn, Card, Label, Option, Sheet, success, tick, useL } from '../components/ui.jsx';

export const REASON_ICONS = { Moon, HandHeart, BookOpen, Repeat, CloudRain, Sparkles };

export default function Journey({ onClose, goSurah, open: show }) {
  const s = useStore(), { lang } = s, L = useL(), plan = journey(s.reason), k = today(s), open = unlockedDays(s.journeyStart, k), todo = plan.days.findIndex((_, i) => i < open && !s.journeyDone.includes(i));
  const [sel, setSel] = useState(todo === -1 ? open - 1 : todo), [choosing, setChoosing] = useState(false), finished = s.journeyDone.length >= 7, day = plan.days[sel], done = s.journeyDone.includes(sel);
  return (
    <Sheet tall title={choosing ? L('Choisir un parcours', 'Choose a journey') : plan.title[lang]} sub={choosing ? L('Sept jours, moins de cinq minutes par jour.', 'Seven days, under five minutes a day.') : undefined} onClose={() => (choosing ? setChoosing(false) : onClose())}>
      {choosing ? <div className="flex flex-col gap-3 pb-8">{Object.entries(REASONS).map(([id, r]) => <Option key={id} icon={REASON_ICONS[r.icon]} on={s.reason === id} onClick={() => { set({ reason: id, journeyStart: k, journeyDone: [] }); setSel(0); setChoosing(false); }}>{r.title[lang]}</Option>)}</div> : (
        <div className="flex flex-col gap-4 pb-8">
          {s.intention.trim() && <p className="leading-snug text-mute"><span className="font-semibold text-cream">{L('Ton intention', 'Your intention')} : </span>{s.intention}</p>}
          {finished && <Card className="flex items-center gap-4 !bg-leaf/15"><Noor size={56} mood="wow" still light={1} /><p className="font-bold">{L('Parcours terminé. Qu’Allah accepte.', 'Journey complete. May Allah accept.')}</p></Card>}
          <Card className="!py-3"><Label className="pt-2 text-gold">{L('Jour', 'Day')} {sel + 1} · {day[lang]}</Label><Passage refId={day.ref} onRead={(a, b) => { onClose(); goSurah(a, b); }} /></Card>
          <Card><Label className="text-leaf">{L('Le geste du jour', 'Today’s step')}</Label><p className="mt-1 text-[1.0625rem] leading-snug">{day.action[lang]}</p>
            <Btn kind={done ? 'leaf' : 'gold'} className="mt-4 w-full" disabled={done} onClick={() => { set({ journeyDone: [...s.journeyDone, sel] }); didAct('verse'); success(); }}>{done ? L('Journée faite', 'Day done') : L('J’ai fait ma journée', 'I did my day')}</Btn></Card>
          <JourneyPath plan={plan} lang={lang} state={(i) => (s.journeyDone.includes(i) ? 'done' : i < open ? 'open' : 'locked')} current={sel} onPick={(i) => { tick(); setSel(i); }} />
          <Btn kind="ghost" onClick={() => (plus(s) ? setChoosing(true) : show('plus'))}>{L('Changer de parcours', 'Change journey')}</Btn>
        </div>)}
    </Sheet>
  );
}
