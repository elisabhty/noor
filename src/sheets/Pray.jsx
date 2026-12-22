// « Prier avec Noor » : une prière entière, un geste et une phrase à la fois. L'aide s'efface à mesure qu'on apprend.
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, Pause, Play, X } from 'lucide-react';
import { useStore, set, currentWord, doneStep, hearWord, hereOf, toggleMark } from '../lib/store.js';
import { FIVE, stateAt } from '../lib/prayer.js';
import { LEX, PHRASES, RAKAT, SHORT, buildPrayer, joinTr, lineAr, timesOf } from '../lib/salah.js';
import { playVoice, stopVoice, useVoices } from '../lib/voices.js';
import { keepAwake, watchSujud } from '../lib/native.js';
import { prayerName } from '../lib/moments.js';
import { civil, keyOf } from '../lib/tz.js';
import { now as clock } from '../lib/clock.js';
import { Pose } from '../components/Pose.jsx';
import Noor from '../components/Noor.jsx';
import { Ar, Listen, iOf } from '../components/Learning.jsx';
import { Btn, Group, IconBtn, Pick, Row, Seg, Sheet, Toggle, success, tick, useL } from '../components/ui.jsx';

const MODES = [['line', 'Ligne par ligne', 'Line by line', 'Arabe, prononciation et sens', 'Arabic, pronunciation and meaning'], ['phrase', 'Phrase entière', 'Whole phrase', 'Arabe et prononciation', 'Arabic and pronunciation'], ['moves', 'Gestes seuls', 'Movements only', 'Tu récites de tête', 'You recite from memory'], ['count', 'Juste compter', 'Just count', 'Pour ne plus perdre le fil', 'So you never lose track']];
const SCHOOL = [['', 'Je ne sais pas', 'I’m not sure'], ['maliki', 'Malikite', 'Maliki'], ['hanafi', 'Hanafite', 'Hanafi'], ['shafii', 'Chaféite', 'Shafi’i'], ['hanbali', 'Hanbalite', 'Hanbali']];

export default function Pray({ onClose, open, mode, travel, seated, lesson, prayer }) {
  const s = useStore(), { lang } = s, L = useL(), i = iOf(lang), here = hereOf(s), st = here && stateAt(here, clock(), s.madhab);
  const due = st?.current && !s.marks[keyOf(civil(st.current.at, here.tz))]?.[st.current.key] ? st.current.key : st?.next.key || 'fajr';
  const [key, setKey] = useState(prayer || due), [help, setHelp] = useState(mode === 'all' ? 'line' : mode || s.help), [trip, setTrip] = useState(!!travel), [seat, setSeat] = useState(!!seated || s.seated), [run, setRun] = useState(false), [tune, setTune] = useState(false);
  const n = trip && RAKAT[key] === 4 ? 2 : RAKAT[key];
  if (run) return help === 'count' ? <Counter n={n} name={prayerName(key, lang)} pkey={key} onClose={onClose} /> : <Run plan={buildPrayer(key, { school: s.school, travel: trip, surah: s.shortSurah, seated: seat })} help={help} onClose={onClose} open={open} lesson={lesson} />;
  return (
    <Sheet tall title={L('Prier avec Noor', 'Pray with Noor')} sub={L('Un geste, une phrase à la fois.', 'One movement, one phrase at a time.')} onClose={onClose}>
      <div className="flex flex-col gap-5 pb-8">
        <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label={L('Prière', 'Prayer')}>{FIVE.map((k) => <button key={k} type="button" role="radio" aria-checked={key === k} onClick={() => { tick(); setKey(k); }} className={`press flex min-h-16 flex-col items-center justify-center rounded-2xl ${key === k ? 'bg-gold text-night' : 'bg-card/80'}`}><span className="text-[min(.875rem,3.9vw)] font-semibold">{prayerName(k, lang)}</span><span className={`text-[1.125rem] font-bold ${key === k ? '' : 'text-mute'}`}>{trip && RAKAT[k] === 4 ? 2 : RAKAT[k]}</span></button>)}</div>
        <p className="-mt-2 px-1 text-[.875rem] text-mute">{L('Le chiffre, c’est le nombre de rak’at : une rak’a, c’est debout, incliné, puis deux prosternations.', 'The number is how many rak’ahs: one rak’ah is standing, bowing, then two prostrations.')}</p>
        <Group title={L('Quelle aide veux-tu ?', 'How much help do you want?')}><div role="radiogroup" aria-label={L('Aide', 'Help')} className="divide-y divide-line/40">{MODES.map(([k, f, e, sf, se]) => <Pick key={k} on={help === k} title={i ? e : f} sub={i ? se : sf} onClick={() => { setHelp(k); if (!mode) set({ help: k }); }} />)}</div></Group>
        <Group>
          <Row title={L('Avancer toute seule', 'Move on by itself')} sub={L('Pose l’iPhone, garde les mains libres', 'Put your iPhone down, keep your hands free')} right={<Toggle on={s.auto} label={L('Avancer toute seule', 'Move on by itself')} onChange={(v) => set({ auto: v })} />} />
          <Row title={L('Prier assis', 'Pray seated')} sub={L('Dos, genou, grossesse, fauteuil', 'Back, knee, pregnancy, wheelchair')} right={<Toggle on={seat} label={L('Prier assis', 'Pray seated')} onChange={(v) => { setSeat(v); set({ seated: v }); }} />} />
          <Row title={L('Mon école, ma sourate, le voyage', 'My school, my surah, travel')} sub={`${SCHOOL.find(([k]) => k === s.school)[i + 1]} · ${PHRASES[s.shortSurah].name[i]}`} onClick={() => setTune(true)} />
        </Group>
        <Btn onClick={() => { success(); setRun(true); }}>{L(`Commencer ${prayerName(key, 'fr')}`, `Start ${prayerName(key, 'en')}`)}</Btn>
        <p className="px-1 text-[.8125rem] leading-snug text-mute">{L('Entraîne-toi d’abord en dehors de la prière. Pour t’en servir pendant, demande son avis à ton imam.', 'Practise outside of prayer first. To use it while praying, ask your imam what he thinks.')}</p>
      </div>
      {tune && <Sheet title={L('Mes réglages de prière', 'My prayer settings')} onClose={() => setTune(false)}><div className="flex flex-col gap-5 pb-8">
        <Group title={L('École', 'School')} foot={s.school === 'maliki' ? L('Bras le long du corps, sans formule d’ouverture ni « Bismillah », un seul salut. Le tachahhoud malikite a quelques mots différents : demande-les à ton imam.', 'Arms at your sides, no opening formula or “Bismillah”, one salam. The Maliki tashahhud has a few different words: ask your imam for them.') : L('Elle change les bras, les mains, l’ouverture et le salut final.', 'It changes the arms, the hands, the opening and the final salam.')}>{SCHOOL.map(([k, f, e]) => <Pick key={k} on={s.school === k} title={i ? e : f} onClick={() => set({ school: k })} />)}</Group>
        <div><p className="mb-2 px-1 text-[.875rem] font-semibold text-mute">{L('Sourate après Al-Fatiha', 'Surah after Al-Fatiha')}</p><Seg label={L('Sourate', 'Surah')} value={s.shortSurah} onChange={(v) => set({ shortSurah: v })} options={SHORT.map((k) => [k, PHRASES[k].name[i]])} /></div>
        <div><p className="mb-2 px-1 text-[.875rem] font-semibold text-mute">{L('Rythme quand Noor avance seule', 'Pace when Noor moves on by itself')}</p><Seg label={L('Rythme', 'Pace')} value={s.pace} onChange={(v) => set({ pace: v })} options={[['slow', L('Posé', 'Calm')], ['normal', L('Normal', 'Normal')]]} /></div>
        <Group><Row title={L('Je suis en voyage', 'I am travelling')} sub={L('Quatre rak’at deviennent deux', 'Four rak’ahs become two')} right={<Toggle on={trip} label={L('Je suis en voyage', 'I am travelling')} onChange={setTrip} />} /></Group>
      </div></Sheet>}
    </Sheet>
  );
}

// Ce qu'on fait, dit simplement.
const DO = {
  start: ['Debout. Lève les mains et dis', 'Stand. Raise your hands and say'], up: ['Relève-toi debout en disant', 'Stand back up, saying'],
  fold: ['Debout, bras croisés', 'Standing, arms folded'], stand: ['Debout', 'Standing'], rise: ['Redresse-toi', 'Straighten up'], bow: ['Incline-toi, mains sur les genoux', 'Bow, hands on your knees'],
  prostrate: ['Prosterne-toi, le front au sol', 'Prostrate, forehead to the ground'], again: ['Prosterne-toi encore une fois', 'Prostrate once more'], sit: ['Assieds-toi', 'Sit up'], stay: ['Reste assis(e)', 'Stay seated'], right: ['Tourne la tête à droite', 'Turn your head to the right'], left: ['Tourne la tête à gauche', 'Turn your head to the left'],
  sstart: ['Assis(e), lève les mains et dis', 'Seated, raise your hands and say'], sup: ['Redresse-toi en disant', 'Straighten up, saying'], sfold: ['Assis(e), le dos droit', 'Seated, back straight'], sbow: ['Penche-toi un peu', 'Lean forward a little'], sprostrate: ['Penche-toi un peu plus bas', 'Lean forward a little lower'], sagain: ['Encore une fois, un peu plus bas', 'Once more, a little lower'],
};
const doing = (x, i) => {
  const k = x.start ? 'start' : x.up ? 'up' : x.say[0] === 'rise' ? 'rise' : x.sujud === 2 ? 'again' : x.say[0] === 'ibrahim' ? 'stay' : x.was === 'stand' ? 'fold' : x.was, seated = x.pose !== x.was;
  if (seated) return (DO[`s${k}`] || (k === 'sit' ? DO.rise : DO[k]))[i];
  return (x.was === 'stand' && k === 'fold' ? DO.stand : DO[k])[i];
};

const Shell = ({ title, top, children, onClose, foot, label }) => {
  const L = useL(), box = useRef(null), h = useRef(null);
  useEffect(() => { const behind = [...document.body.children].filter((x) => x !== box.current && !x.inert && x.tagName !== 'SCRIPT'); behind.forEach((x) => { x.inert = true; }); h.current?.focus({ preventScroll: true }); keepAwake(true); return () => { behind.forEach((x) => { x.inert = false; }); keepAwake(false); stopVoice(); }; }, []);
  return createPortal(<div ref={box} role="dialog" aria-modal="true" aria-label={label} className="night-bg safe-top safe-bottom fixed inset-0 z-40 flex flex-col px-5">
    <div className="mx-auto flex w-full max-w-[34rem] items-center gap-3"><IconBtn icon={X} label={L('Arrêter', 'Stop')} onClick={onClose} /><div className="min-w-0 flex-1 text-center"><h2 ref={h} tabIndex={-1} className="font-bold leading-tight">{title}</h2>{top}</div><span className="w-11" aria-hidden /></div>
    {children}{foot}</div>, document.body);
};
const Dots = ({ n, r }) => <span className="mt-1.5 flex justify-center gap-1.5" aria-hidden>{Array.from({ length: n }, (_, k) => <span key={k} className={`h-1.5 rounded-full transition-all ${k + 1 === r ? 'w-7 bg-gold' : k + 1 < r ? 'w-3 bg-gold/60' : 'w-3 bg-line'}`} />)}</span>;

function Run({ plan, help, onClose, open, lesson }) {
  const s = useStore(), { lang } = s, L = useL(), i = iOf(lang), voices = useVoices(), skip = s.school === 'maliki', [at, setAt] = useState(0), [auto, setAuto] = useState(s.auto), [end, setEnd] = useState(false);
  // En « ligne par ligne », chaque ligne d'une phrase devient un temps ; sinon un temps par geste.
  const beats = useMemo(() => plan.steps.flatMap((x, k) => (help === 'line' ? x.say.flatMap((id) => PHRASES[id].lines.map((_, l) => ({ k, id, l })).filter((y) => !(skip && id === 'fatiha' && y.l === 0))) : [{ k, id: x.say[0] }])), [plan, help, skip]);
  const b = beats[at], x = plan.steps[b.k], first = at === 0 || beats[at - 1].k !== b.k, name = prayerName(plan.key, lang);
  // Changer de phrase coupe la voix ; passer à la ligne suivante de la même phrase la laisse continuer.
  const go = (d) => { const nb = beats[at + d]; if (d < 0 || nb?.id !== b.id) stopVoice(); if (at + d >= beats.length) { success(); setEnd(true); return; } if (at + d < 0) return; tick(); setAt(at + d); };
  const ids = help === 'line' ? [b.id] : x.say, line = help === 'line' ? PHRASES[b.id].lines[b.l] : null, count = ids.length === 1 ? timesOf(ids[0]) : 1, voice = help !== 'moves' && voices[b.id];
  // Le rythme automatique : le temps de dire chaque mot, plus celui de changer de position.
  // Si un proche a enregistré la phrase, c'est sa voix qui donne le tempo, et les lignes la suivent.
  useEffect(() => {
    if (!auto || end) return undefined;
    const size = (id) => PHRASES[id].lines.reduce((c, l) => c + l.w.length, 0), slow = s.pace === 'slow' ? 1.3 : 0.9, ids_ = [];
    let wait = ((first ? 2 : 0.6) + ids.reduce((a, id) => a + (line ? line.w.length : size(id)) * timesOf(id), 0) * 0.62) * slow * 1000;
    if (voice?.ms && line) {
      const lead = first ? 1600 : b.l === 0 ? 400 : 0;
      if (b.l === 0) for (let k = 0; k < count; k++) ids_.push(setTimeout(() => playVoice(b.id), lead + k * (voice.ms + 500)));
      wait = lead + (voice.ms * line.w.length) / size(b.id) + (count - 1) * (voice.ms + 500) + (b.l === PHRASES[b.id].lines.length - 1 ? 900 : 0);
    }
    ids_.push(setTimeout(() => go(1), wait));
    return () => ids_.forEach(clearTimeout);
  }, [at, auto, end, !!voice]); // eslint-disable-line
  const view = useRef(null); useEffect(() => { view.current?.scrollTo(0, 0); }, [at]);
  if (end) return <End plan={plan} onClose={onClose} open={open} lesson={lesson} again={() => { setEnd(false); setAt(0); }} />;
  const part = PHRASES[b.id].lines.length, shown = (id) => PHRASES[id].lines.slice(skip && id === 'fatiha' ? 1 : 0);
  return (
    <Shell label={name} title={name} top={<><p className="text-[.875rem] text-mute">{L(`Rak’a ${x.r} sur ${plan.n}`, `Rak’ah ${x.r} of ${plan.n}`)}</p><Dots n={plan.n} r={x.r} /></>} onClose={onClose}
      foot={<div className="mx-auto flex w-full max-w-[34rem] items-center gap-3 pt-3"><IconBtn icon={ChevronLeft} label={L('Revenir', 'Back')} onClick={() => go(-1)} /><Btn className="min-h-14 flex-1" onClick={() => go(1)}>{L('Suivant', 'Next')}</Btn><IconBtn icon={auto ? Pause : Play} label={auto ? L('Avancer à la main', 'Move on by hand') : L('Avancer toute seule', 'Move on by itself')} on={auto || undefined} onClick={() => setAuto(!auto)} /></div>}>
      <div ref={view} onClick={() => go(1)} aria-live="polite" className="scroll mx-auto flex w-full max-w-[34rem] flex-1 flex-col items-center text-center">
        <span className="my-auto flex w-full flex-col items-center py-3">
        <Pose name={x.pose} size={help === 'moves' ? 260 : 188} className="shrink-0" />
        <span className={`mt-3 block font-bold leading-tight ${help === 'moves' ? 'text-[1.7rem]' : 'text-[1.25rem]'}`}>{doing(x, i)}</span>
        {x.takbir && first && <span className="mt-1 block text-[.9375rem] text-gold">{L('en disant « Allâhou akbar »', 'saying “Allahu akbar”')}</span>}
        {x.loud !== undefined && first && <span className="mt-1 block text-[.9375rem] text-mute">{x.loud ? L('Récite à voix haute', 'Recite aloud') : L('Récite à voix basse', 'Recite quietly')}</span>}
        {help === 'line' && <span key={at} className="rise mt-4 block w-full"><Ar className={`block !leading-[1.9] ${line.w.length < 5 ? 'text-[2.7rem]' : line.w.length < 8 ? 'text-[2.2rem]' : 'text-[1.85rem]'}`}>{lineAr(line)}</Ar><span className={`mt-4 block font-semibold leading-snug ${line.w.length < 8 ? 'text-[1.4rem]' : 'text-[1.2rem]'}`}>{joinTr(line.w, i)}</span><span className="mt-2 block text-[1.0625rem] leading-snug text-mute">{line[lang]}</span></span>}
        {help === 'phrase' && <span key={at} className="rise mt-3 flex w-full flex-col gap-4">{x.say.map((id) => <span key={id} className="block"><Ar className="block text-[1.7rem] !leading-[1.95]">{shown(id).map(lineAr).join(PHRASES[id].quran ? ' ۝ ' : ' ')}</Ar><span className="mt-1 block leading-relaxed text-cream/90">{shown(id).map((l) => joinTr(l.w, i)).join('. ')}</span></span>)}</span>}
        {help === 'moves' && <span className="mt-3 block text-[1.0625rem] text-mute">{x.say.map((id) => PHRASES[id].name[i]).join(', ')}</span>}
        {count > 1 && <span className="mt-4 block rounded-full bg-gold/15 px-4 py-1.5 font-semibold text-gold">{L(`${count} fois`, `${count} times`)}</span>}
        {part > 1 && help === 'line' && <span className="mt-4 flex gap-1.5" aria-hidden>{Array.from({ length: part }, (_, k) => <span key={k} className={`h-1.5 w-1.5 rounded-full ${k === b.l ? 'bg-gold' : k < b.l ? 'bg-gold/50' : 'bg-line'}`} />)}</span>}
        </span>
      </div>
      {voice && <div className="flex justify-center pt-2"><Listen id={b.id} small /></div>}
    </Shell>
  );
}

function End({ plan, onClose, open, lesson, again }) {
  const s = useStore(), { lang } = s, L = useL(), i = iOf(lang), here = hereOf(s), t = clock(), st = here && stateAt(here, t, s.madhab), cur = st?.current, day = cur && keyOf(civil(cur.at, here.tz)), can = cur?.key === plan.key && !s.marks[day]?.[cur.key], [done, setDone] = useState(false), w = currentWord(s, t);
  useEffect(() => { if (lesson) doneStep(lesson); }, []); // eslint-disable-line
  const name = prayerName(plan.key, lang);
  return (
    <Shell label={L('Terminé', 'Finished')} title={L('Terminé', 'Finished')} onClose={onClose}>
      <div className="mx-auto flex w-full max-w-[34rem] flex-1 flex-col items-center justify-center text-center">
        <Noor size={130} mood="wow" light={1} /><p className="mt-5 text-[1.6rem] font-bold leading-tight">{done ? L('Qu’Allah accepte ta prière.', 'May Allah accept your prayer.') : L(`Tu connais le chemin de ${name}.`, `You know your way through ${name}.`)}</p>
        <p className="mt-2 max-w-xs leading-snug text-mute">{done || !can ? L('Chaque répétition rend la suivante plus facile.', 'Every rehearsal makes the next one easier.') : L('C’était un entraînement, ou ta vraie prière ?', 'Was it practice, or your real prayer?')}</p>
        {done && w?.ask && <div className="rise mt-6 w-full rounded-[1.6rem] bg-card/80 p-5"><Ar className="block text-[2.4rem] text-gold">{LEX[w.id].ar}</Ar><p className="font-semibold">{L(`As-tu entendu « ${LEX[w.id].tr[i]} », ${LEX[w.id].g[i]} ?`, `Did you hear “${LEX[w.id].tr[i]}”, ${LEX[w.id].g[i]}?`)}</p><div className="mt-3 flex gap-2"><Btn className="flex-1" onClick={() => { success(); hearWord(w, true); }}>{L('Oui', 'Yes')}</Btn><Btn kind="soft" className="flex-1" onClick={() => hearWord(w, false)}>{L('Pas cette fois', 'Not this time')}</Btn></div></div>}
      </div>
      <div className="mx-auto flex w-full max-w-[34rem] flex-col gap-2 pt-3">
        {can && !done && <Btn onClick={() => { success(); toggleMark(day, cur.key); setDone(true); }}>{L(`J’ai prié ${name}`, `I prayed ${name}`)}</Btn>}
        <Btn kind={can && !done ? 'soft' : 'gold'} onClick={onClose}>{can && !done ? L('C’était un entraînement', 'It was practice') : L('Fermer', 'Close')}</Btn>
        <button type="button" onClick={() => { tick(); again(); }} className="min-h-11 font-semibold text-mute">{L('Recommencer', 'Start again')}</button>
      </div>
    </Shell>
  );
}

// Le compteur : deux prosternations, une rak'a. L'iPhone posé devant soi les sent avec son capteur ; sinon on touche l'écran.
function Counter({ n, name, pkey, onClose }) {
  const s = useStore(), { lang } = s, L = useL(), [c, setC] = useState(0), [near, setNear] = useState(false), here = hereOf(s), last = useRef(0);
  const plus = () => { if (Date.now() - last.current < 1200) return; last.current = Date.now(); setC((v) => Math.min(n * 2, v + 1)); success(); };
  useEffect(() => { let off, live = true; watchSujud(plus).then((f) => { if (!live) f?.(); else { off = f; setNear(!!f); } }); return () => { live = false; off?.(); }; }, []); // eslint-disable-line
  const r = Math.min(n, Math.floor(c / 2) + 1), done = c >= n * 2, half = c % 2 === 1, justTwo = c === 4 && n > 2;
  const tip = done ? L('Assieds-toi : tachahhoud, puis salut', 'Sit: tashahhud, then salam') : half ? L('Encore une prosternation', 'One more prostration') : justTwo ? L('Assieds-toi pour le tachahhoud, puis relève-toi', 'Sit for the tashahhud, then stand up') : r === n && n > 1 ? L('Dernière rak’a', 'Last rak’ah') : L('Debout', 'Standing');
  const mark = () => { const st = here && stateAt(here, clock(), s.madhab); if (st?.current?.key === pkey) { const d = keyOf(civil(st.current.at, here.tz)); if (!s.marks[d]?.[pkey]) toggleMark(d, pkey); } onClose(); };
  return (
    <Shell label={name} title={name} onClose={onClose} foot={<div className="mx-auto w-full max-w-[34rem] pt-3">{done ? <Btn className="w-full" onClick={mark}>{L('J’ai fini', 'I’m done')}</Btn> : <p className="px-3 text-center text-[.875rem] leading-snug text-mute">{near ? L('Pose l’iPhone à plat, juste devant ton front. Il sent chaque prosternation.', 'Lay your iPhone flat, right in front of your forehead. It senses each prostration.') : L('Touche l’écran à chaque prosternation.', 'Tap the screen at each prostration.')}</p>}</div>}>
      <button type="button" onClick={plus} className="mx-auto flex w-full max-w-[34rem] flex-1 flex-col items-center justify-center text-center">
        <span className="text-[1.25rem] font-semibold text-mute">{done ? L('Rak’at faites', 'Rak’ahs done') : L('Rak’a', 'Rak’ah')}</span><span key={c} className="pop block text-[11rem] font-bold leading-none tabular-nums text-gold">{done ? n : r}</span><span className="text-[1.25rem] text-mute">{L(`sur ${n}`, `of ${n}`)}</span>
        <span className="mt-7 flex gap-3" aria-hidden>{[0, 1].map((k) => <span key={k} className={`h-4 w-4 rounded-full ${done || k < c % 2 ? 'bg-gold' : 'bg-line'}`} />)}</span>
        <span className="mt-6 block min-h-16 max-w-[18rem] text-[1.5rem] font-bold leading-tight" aria-live="polite">{tip}</span>
      </button>
    </Shell>
  );
}
