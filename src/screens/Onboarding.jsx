import { useEffect, useMemo, useState } from 'react';
import { Bell, Check, ChevronLeft, Moon, Plus, Sun, Sunset } from 'lucide-react';
import { useStore, set, addPlace, hereOf, nameOf, others, removePlace, today } from '../lib/store.js';
import { isNative, planReminders } from '../lib/native.js';
import { REASONS, journey } from '../lib/journey.js';
import { fiveOf, stateAt } from '../lib/prayer.js';
import { PATH, isLearning } from '../lib/salah.js';
import { prayerName } from '../lib/moments.js';
import { civil, diff, diffLabel, fmtLeft, fmtTime } from '../lib/tz.js';
import useNow from '../lib/useNow.js';
import Noor from '../components/Noor.jsx';
import Sky, { Night, skyOf } from '../components/Sky.jsx';
import PlaceSearch from '../components/PlaceSearch.jsx';
import JourneyPath from '../components/JourneyPath.jsx';
import { usePassage } from '../components/Verse.jsx';
import { REASON_ICONS } from '../sheets/Journey.jsx';
import { AddPlace } from '../sheets/Place.jsx';
import { Btn, IconBtn, Option, Seg, useL } from '../components/ui.jsx';
import Paywall from './Paywall.jsx';

const QUESTIONS = 10; // étapes 1 à 10 : la barre de progression
const PRAY = [['new', 'Je ne sais pas encore prier', 'I don’t know how to pray yet'], ['learning', 'J’apprends', 'I’m learning'], ['some', 'Je prie de temps en temps', 'I pray now and then'], ['five', 'Je prie mes cinq prières', 'I pray all five prayers']];
const LEVEL = [['Je lis l’arabe', 'I read Arabic'], ['Je déchiffre lentement', 'I read slowly'], ['Je lis la traduction', 'I read the translation']];
const WANTS = [['Un verset sur mon écran d’accueil', 'A verse on my Home Screen'], ['Mes heures de prière', 'My prayer times'], ['Un parcours de 7 jours', 'A 7-day journey'], ['Compter mon dhikr', 'Counting my dhikr'], ['Lire le Coran', 'Reading the Quran'], ['La date hégirienne', 'The Hijri date'], ['Comprendre ce que je dis en priant', 'Understanding what I say when I pray']];

export default function Onboarding() {
  const s = useStore(), { lang } = s, L = useL(), n = s.name.trim(), [step, setStep] = useState(0), [add, setAdd] = useState(false), [refused, setRefused] = useState(false), now = useNow(15000), here = hereOf(s), rest = others(s), i = lang === 'fr' ? 0 : 1;
  const next = () => setStep((x) => x + 1), finish = () => set({ onboarded: true, journeyStart: today(), journeyDone: [] }), verse = usePassage('20:2');
  useEffect(() => { if (step === 11) { const id = setTimeout(next, 2400); return () => clearTimeout(id); } }, [step]);
  const plan = useMemo(() => journey(s.reason), [s.reason]);
  if (step === 13) return <Paywall onDone={finish} />;
  const Head = ({ title, sub }) => <div className="rise pb-5 text-center"><h1 className="text-[1.7rem] font-bold leading-tight">{title}</h1>{sub && <p className="mt-2 leading-snug text-mute">{sub}</p>}</div>;
  const Hero = ({ size, mood, title, sub, children }) => <div className="rise flex flex-1 flex-col items-center justify-center text-center"><Noor size={size} mood={mood} light={0.9} />{children}<h1 className="mt-6 text-[1.8rem] font-bold leading-tight">{title}</h1><p className="mt-3 max-w-xs leading-snug text-mute">{sub}</p></div>;

  let body, cta, canGo = true, ghost;
  switch (step) {
    case 0:
      body = <div className="flex flex-1 flex-col items-center justify-center"><Hero size={168} mood="happy" title={L('Je suis Noor, ta petite lanterne.', 'I’m Noor, your little lantern.')} sub={L('Un verset, tes prières et ceux que tu aimes, à la bonne heure où que tu sois.', 'A verse, your prayers and the people you love, at the right time wherever you are.')} /><div className="mb-8 w-56"><Seg label={L('Langue', 'Language')} value={lang} onChange={(v) => set({ lang: v })} options={[['fr', 'Français'], ['en', 'English']]} /></div></div>;
      cta = L('Commencer', 'Get started'); break;
    case 1:
      body = <><Head title={L('Comment t’appelles-tu ?', 'What is your name?')} sub={L('Ton prénom reste sur ton téléphone.', 'Your name stays on your phone.')} /><input value={s.name} onChange={(e) => set({ name: e.target.value.slice(0, 24) })} placeholder={L('Ton prénom', 'Your first name')} aria-label={L('Ton prénom', 'Your first name')} autoCapitalize="words" autoComplete="given-name" enterKeyHint="next" onKeyDown={(e) => { if (e.key === 'Enter') next(); }} className="w-full rounded-[1.6rem] bg-card/80 px-5 py-4 text-center text-[1.25rem] outline-none placeholder:text-mute focus:ring-2 focus:ring-gold" /></>;
      canGo = !!n; break;
    case 2:
      body = <><Head title={L('Qu’est-ce qui t’amène ici ?', 'What brought you here?')} />{verse && <p className="copy -mt-2 mb-5 text-center font-medium leading-relaxed text-cream/85">{verse[lang]}<span className="mt-1 block text-[.875rem] font-normal text-mute">{verse.name} 20:2</span></p>}<div className="flex flex-col gap-3">{Object.entries(REASONS).map(([k, r]) => <Option key={k} icon={REASON_ICONS[r.icon]} on={s.reason === k} onClick={() => set({ reason: k })}>{r[lang]}</Option>)}</div></>;
      canGo = !!s.reason; break;
    case 3:
      body = <><Head title={L('Où en es-tu avec la prière ?', 'Where are you with prayer?')} sub={L('Pas de bonne ou de mauvaise réponse. Noor part de là.', 'No right or wrong answer. Noor starts from there.')} /><div className="flex flex-col gap-3">{PRAY.map((t) => <Option key={t[0]} on={s.pray === t[0]} onClick={() => set({ pray: t[0] })}>{t[i + 1]}</Option>)}</div></>;
      canGo = !!s.pray; break;
    case 4:
      body = <><Head title={L('Comment lis-tu le Coran ?', 'How do you read the Quran?')} sub={L('Noor adapte ce qu’elle te montre.', 'Noor adapts what she shows you.')} /><div className="flex flex-col gap-3">{LEVEL.map((t, k) => <Option key={k} on={s.level === `level${k + 1}`} onClick={() => set({ level: `level${k + 1}` })}>{t[i]}</Option>)}</div></>;
      canGo = !!s.level; break;
    case 5:
      body = <Hero size={138} mood="calm" title={isLearning(s) ? (n ? L(`${n}, personne ne naît en sachant prier.`, `${n}, no one is born knowing how to pray.`) : L('Personne ne naît en sachant prier.', 'No one is born knowing how to pray.')) : n ? L(`${n}, chaque verset lu compte.`, `${n}, every verse you read counts.`) : L('Chaque verset lu compte.', 'Every verse you read counts.')} sub={isLearning(s) ? L('Noor te montre un geste et une phrase à la fois, à ton rythme.', 'Noor shows you one movement and one phrase at a time, at your pace.') : L('Peu, mais chaque jour : c’est ce qui dure.', 'A little, every day: that is what lasts.')} />; break;
    case 6: {
      const toggle = (k) => set({ wants: s.wants.includes(k) ? s.wants.filter((x) => x !== k) : s.wants.length < 3 ? [...s.wants, k] : s.wants });
      body = <><Head title={L('Que veux-tu en premier ?', 'What do you want first?')} sub={L(`Choisis jusqu’à trois choses (${s.wants.length}/3).`, `Pick up to three (${s.wants.length}/3).`)} /><div className="flex flex-col gap-3">{WANTS.map((t, k) => <Option key={k} on={s.wants.includes(`want${k + 1}`)} onClick={() => toggle(`want${k + 1}`)}>{t[i]}</Option>)}</div></>;
      canGo = s.wants.length > 0; break;
    }
    case 7: {
      const st = here && stateAt(here, now, s.madhab);
      body = here ? (
        <div className="rise"><Head title={L(`Le ciel de ${here.fr}, maintenant`, `The sky over ${here.en}, now`)} />
          <div className="relative overflow-hidden rounded-[1.8rem]" style={{ background: skyOf(here, now) }}><Night place={here} date={now} /><div className="relative px-6 pt-7"><p className="text-[2.6rem] font-bold leading-none">{prayerName(st.next.key, lang)}</p><p className="mt-2 text-[1.125rem] font-semibold">{L('dans', 'in')} {fmtLeft(st.left, lang)}<span className="font-normal text-cream/85">{L(', à ', ', at ')}{fmtTime(st.next.at, here.tz, lang)}</span></p></div><Sky place={here} date={now} madhab={s.madhab} />
            <div className="glass grid grid-cols-5 px-2 py-3 text-center">{fiveOf(here, civil(now, here.tz), s.madhab).map((p) => <span key={p.key}><span className="block text-[.8125rem] font-semibold text-cream/85">{prayerName(p.key, lang)}</span><span className="block font-bold tabular-nums">{fmtTime(p.at, here.tz, lang).replace(/ [AP]M/, '')}</span></span>)}</div></div>
          <Btn kind="ghost" className="mt-3 w-full" onClick={() => removePlace(here.id)}>{L('Changer de ville', 'Change city')}</Btn></div>
      ) : <><Head title={L('Où es-tu ?', 'Where are you?')} sub={L('Noor calcule tes heures de prière et suit tes voyages.', 'Noor works out your prayer times and follows your travels.')} /><PlaceSearch hint onPick={(c) => addPlace(c, {}, true)} /></>;
      if (!here) { cta = null; ghost = L('Plus tard', 'Later'); } break;
    }
    case 8:
      body = <><Head title={L('Quelqu’un que tu aimes vit ailleurs ?', 'Does someone you love live elsewhere?')} sub={L('Noor garde son heure, ses prières, et trouve le bon moment pour appeler.', 'Noor keeps their time, their prayers, and finds a good time to call.')} />
        <div className="flex flex-col gap-3">{rest.map((p) => <div key={p.id} className="flex items-center justify-between rounded-[1.6rem] px-5 py-4" style={{ background: skyOf(p, now) }}><span><span className="block font-bold">{nameOf(p, lang)}</span><span className="block text-[.9375rem] text-cream/85">{here ? diffLabel(diff(p.tz, here.tz, now), lang) : p[lang]}</span></span><span className="text-[1.5rem] font-bold tabular-nums">{fmtTime(now, p.tz, lang)}</span></div>)}
          <button type="button" onClick={() => setAdd(true)} className="press flex min-h-16 items-center gap-3 rounded-[1.6rem] border border-dashed border-line px-5 text-left font-medium"><Plus size={20} className="text-gold" aria-hidden />{rest.length ? L('Ajouter une autre ville', 'Add another city') : L('Ajouter sa ville', 'Add their city')}</button></div></>;
      if (!rest.length) { cta = null; ghost = L('Pas pour le moment', 'Not right now'); } break;
    case 9: {
      const v = s.remind.verse, pick = (prayer) => set({ remind: { ...s.remind, verse: { ...v, prayer, after: 10 } } }), cur = v.prayer || 'fajr';
      const when = (k) => (here ? `${L('vers', 'around')} ${fmtTime(+fiveOf(here, civil(now, here.tz), s.madhab).find((x) => x.key === k).at + 600000, here.tz, lang)}` : '');
      body = <><Head title={L('Quel est ton moment avec le Coran ?', 'When is your moment with the Quran?')} sub={L('L’heure suit le soleil, toute l’année et en voyage.', 'The time follows the sun, all year and when you travel.')} />
        <div className="flex flex-col gap-3">{[['fajr', Sun, L('Le matin, après Fajr', 'In the morning, after Fajr')], ['maghrib', Sunset, L('Au coucher, après Maghrib', 'At sunset, after Maghrib')], ['isha', Moon, L('Le soir, après Icha', 'In the evening, after Isha')]].map(([k, I, t]) => <Option key={k} icon={I} on={cur === k} onClick={() => pick(k)}><span className="block">{t}</span><span className="block text-[.9375rem] font-normal text-mute">{when(k)}</span></Option>)}</div>
        <div className="mt-6 flex items-center gap-4 rounded-[1.6rem] bg-card/80 p-5"><Bell size={26} className="shrink-0 text-gold" aria-hidden /><p className="flex-1 leading-snug"><span className="block font-bold">{L('Un rappel par jour', 'One reminder a day')}</span><span className="block text-[.9375rem] text-mute">{L('Rien d’autre sans ton accord.', 'Nothing else without your say.')}</span></p>
          <Btn small kind={v.on ? 'leaf' : 'gold'} onClick={async () => {
            const on = { ...v, on: true, prayer: cur, after: 10 }; setRefused(false); set({ remind: { ...s.remind, verse: on } }); if (!isNative) return;
            await new Promise((r) => setTimeout(r, 260)); const r = await planReminders(true); if (r?.ok === false) { set({ remind: { ...s.remind, verse: { ...on, on: false } } }); setRefused(true); }
          }}>{v.on ? <><Check size={16} aria-hidden />{L('Activé', 'On')}</> : L('Activer', 'Turn on')}</Btn></div>
        {refused && <p role="status" className="mt-3 px-2 text-center text-[.9375rem] leading-snug text-mute">{L('Pas de souci. Tu pourras changer d’avis dans Rappels et réveil.', 'No problem. You can change your mind in Reminders and alarm.')}</p>}</>; break;
    }
    case 10:
      body = <><Head title={n ? L(`${n}, quelle est ton intention ?`, `${n}, what is your intention?`) : L('Quelle est ton intention ?', 'What is your intention?')} sub={L('Tu la retrouveras en haut de ton parcours. Personne d’autre ne la voit.', 'You will find it at the top of your journey. No one else sees it.')} /><textarea value={s.intention} onChange={(e) => set({ intention: e.target.value.slice(0, 200) })} rows={4} aria-label={L('Ton intention', 'Your intention')} placeholder={L('Lire un peu chaque jour, sans pression', 'Read a little every day, no pressure')} className="w-full resize-none rounded-[1.6rem] bg-card/80 px-5 py-4 text-[1.0625rem] outline-none placeholder:text-mute focus:ring-2 focus:ring-gold" /></>;
      cta = L('Créer mon parcours', 'Create my journey'); break;
    case 11:
      body = <div className="flex flex-1 flex-col items-center justify-center text-center"><Noor size={128} mood="wow" light={1} /><h1 className="mt-6 text-[1.6rem] font-bold">{L('Noor prépare ton parcours', 'Noor is preparing your journey')}</h1><div className="mt-6 flex flex-col gap-3 text-left">{[here ? L(`Les heures de ${here.fr}`, `Times for ${here.en}`) : L('Tes réponses', 'Your answers'), isLearning(s) ? L('Tes sept étapes', 'Your seven steps') : L('Tes sept versets', 'Your seven verses'), L('Ton rythme', 'Your rhythm')].map((t, k) => <div key={t} className="rise flex items-center gap-3" style={{ animationDelay: `${k * 600}ms` }}><span className="flex h-6 w-6 items-center justify-center rounded-full bg-leaf text-night"><Check size={14} strokeWidth={3.5} aria-hidden /></span>{t}</div>)}</div></div>;
      cta = null; break;
    default:
      if (isLearning(s)) {
        body = <><div className="flex flex-col items-center text-center"><Noor size={78} /><h1 className="mt-2 text-[1.7rem] font-bold leading-tight">{L('Ta première prière', 'Your first prayer')}</h1><p className="mt-2 text-mute">{L(`Sept petites étapes, ${PATH.reduce((a, x) => a + x.min, 0)} minutes en tout.`, `Seven small steps, ${PATH.reduce((a, x) => a + x.min, 0)} minutes in all.`)}</p></div>
          <ol className="mt-6 flex flex-col gap-2.5 pb-4">{PATH.map((x, k) => <li key={x.id} className="flex items-center gap-4 rounded-[1.4rem] bg-card/80 px-4 py-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-leaf/20 font-bold text-leaf">{k + 1}</span><span className="flex-1 font-medium leading-snug">{x[lang]}</span><span className="text-[.875rem] text-mute">{x.min} min</span></li>)}</ol></>;
        cta = L('Commencer', 'Start'); break;
      }
      body = <><div className="flex flex-col items-center text-center"><Noor size={78} /><h1 className="mt-2 text-[1.7rem] font-bold leading-tight">{plan.title[lang]}</h1><p className="mt-2 text-mute">{L('Sept jours, moins de cinq minutes par jour.', 'Seven days, under five minutes a day.')}</p></div><div className="mt-5 pb-4"><JourneyPath plan={plan} lang={lang} /></div></>;
      cta = L('Commencer mon parcours', 'Start my journey');
  }
  return (
    <div className="night-bg safe-top safe-bottom flex h-full flex-col px-6">
      {step >= 1 && step <= QUESTIONS && <div className="flex items-center gap-2 pb-5"><IconBtn icon={ChevronLeft} className="-ml-3 !bg-transparent text-mute" label={L('Retour', 'Back')} onClick={() => setStep((x) => Math.max(0, x - 1))} /><div role="progressbar" aria-label={L('Avancement', 'Progress')} aria-valuemin={0} aria-valuemax={QUESTIONS} aria-valuenow={step} className="h-2 flex-1 overflow-hidden rounded-full bg-line/60"><div className="h-full rounded-full bg-gold transition-all duration-300" style={{ width: `${(step / QUESTIONS) * 100}%` }} /></div><button type="button" onClick={() => setStep(step < 7 && !here ? 7 : 13)} className="-mr-2 min-h-11 px-2 text-[.9375rem] font-semibold text-mute">{L('Passer', 'Skip')}</button></div>}
      <div key={`${step}${here?.id || ''}`} className="scroll -mx-1 flex flex-1 flex-col px-1">{body}</div>
      <div className="flex flex-col gap-1 pb-2 pt-3">{cta !== null && <Btn disabled={!canGo} onClick={next}>{cta || L('Continuer', 'Continue')}</Btn>}{ghost && <Btn kind="ghost" onClick={next}>{ghost}</Btn>}</div>
      {add && <AddPlace onClose={() => setAdd(false)} />}
    </div>
  );
}
