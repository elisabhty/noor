// L'onglet « Apprendre » : prier, comprendre ce qu'on dit, et ne plus rester bloqué par un doute.
import { Check, ChevronRight, CircleHelp, Droplets, MessageCircleQuestion, Mic } from 'lucide-react';
import { useStore, doneStep, set } from '../lib/store.js';
import { ORDER, PATH, PHRASES, isLearning, knownCount, nextLesson, share } from '../lib/salah.js';
import { useVoices } from '../lib/voices.js';
import { Pose } from '../components/Pose.jsx';
import { LessonCard, Ring, WordCard, iOf } from '../components/Learning.jsx';
import { Btn, Group, Row, tick, useL } from '../components/ui.jsx';

const ALL = ['takbir', 'opening', 'fatiha', 'ikhlas', 'kawthar', 'asr', 'bow', 'rise', 'praise', 'prostrate', 'between', 'tashahhud', 'ibrahim', 'salam'];
export default function Learn({ open }) {
  const s = useStore(), { lang } = s, L = useL(), i = iOf(lang), v = share(s.words), n = knownCount(s.words), voices = useVoices(), who = [...new Set(Object.values(voices).map((x) => x.by).filter(Boolean))], path = isLearning(s) || (s.path.length > 0 && s.path.length < PATH.length);
  return (
    <div className="safe-top mx-auto flex max-w-[40rem] flex-col gap-5 pb-4">
      <h1 className="pt-3 text-[1.9rem] font-bold leading-tight">{L('Apprendre', 'Learn')}</h1>
      {path && nextLesson(s) && <LessonCard open={open} />}

      <button type="button" onClick={() => { tick(); open('pray'); }} className="press flex items-center gap-3 overflow-hidden rounded-[1.6rem] bg-card/80 pl-5 text-left">
        <span className="min-w-0 flex-1 py-5"><span className="block text-[1.25rem] font-bold leading-snug">{L('Prier avec Noor', 'Pray with Noor')}</span><span className="mt-1 block leading-snug text-mute">{L('Un geste et une phrase à la fois, les mains libres.', 'One movement and one phrase at a time, hands free.')}</span></span>
        <span className="deco -mb-2 mr-1 shrink-0 self-end"><Pose name="prostrate" size={148} /></span>
      </button>

      <section className="flex flex-col gap-3">
        <button type="button" onClick={() => { tick(); open('words'); }} className="press flex items-center gap-4 text-left">
          <Ring value={v} size={78}><span className="text-[1.2rem] font-bold tabular-nums">{Math.round(v * 100)}%</span></Ring>
          <span className="flex-1"><span className="block text-[1.25rem] font-bold leading-snug">{L('Comprendre ce que tu dis', 'Understand what you say')}</span><span className="block leading-snug text-mute">{n > 4 ? L(`${n} mots compris sur ${ORDER.length}`, `${n} of ${ORDER.length} words understood`) : L('Avec dix mots, tu dépasses la moitié.', 'Ten words take you past half.')}</span></span><ChevronRight size={20} className="shrink-0 text-mute" aria-hidden />
        </button>
        <WordCard open={open} big />
      </section>

      <Group level="h2">
        <Row icon={Droplets} title={L('Les ablutions', 'Wudu')} sub={L('Au lavabo, étape par étape', 'At the sink, step by step')} onClick={() => open('wudu')} />
        <Row icon={CircleHelp} title={L('J’ai un doute', 'I have a doubt')} sub={L('Rak’at oubliées, pas d’eau, voyage…', 'Lost count, no water, travelling…')} onClick={() => open('doubts')} />
        <Row icon={Mic} title={L('La voix des miens', 'The voices I love')} sub={who.length ? who.join(', ') : L('Un proche te récite la prière, même de loin', 'A loved one recites the prayer for you, even from afar')} onClick={() => open('voices')} />
        <Row icon={MessageCircleQuestion} title={L('Questions pour mon imam', 'Questions for my imam')} value={s.imam.filter((x) => !x.a).length || undefined} onClick={() => open('imam')} />
      </Group>

      <Group level="h2" title={L('Les phrases de la prière', 'The phrases of the prayer')}>{ALL.map((id) => <Row key={id} title={PHRASES[id].name[i]} sub={PHRASES[id].when[i]} onClick={() => open('phrase', { id })} />)}</Group>

      {path ? <Group level="h2" title={L('Ma première prière', 'My first prayer')}>{PATH.map((x, k) => <Row key={x.id} title={`${k + 1}. ${x[lang]}`} right={s.path.includes(x.id) ? <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-leaf text-night"><Check size={14} strokeWidth={3.5} aria-label={L('Fait', 'Done')} /></span> : undefined} onClick={() => open(x.go[0], { ...x.go[1], lesson: x.id })} />)}</Group>
        : <Btn kind="soft" onClick={() => set({ pray: 'learning' })}>{s.path.length >= PATH.length ? L('Revoir « Ma première prière »', 'Go over “My first prayer”') : L('J’apprends à prier : commencer du début', 'I’m learning to pray: start from the beginning')}</Btn>}
      {path && <button type="button" onClick={() => { tick(); if (s.path.length < PATH.length) PATH.forEach((x) => doneStep(x.id)); set({ pray: 'some' }); }} className="min-h-11 font-semibold text-mute">{L('Je sais déjà prier', 'I already know how to pray')}</button>}
    </div>
  );
}
