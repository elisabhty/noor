import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Phone, Search, X } from 'lucide-react';
import { useStore, set, addPlace, askImam, hereOf, nameOf, others } from '../lib/store.js';
import { ask, loadSearch, searchText } from '../lib/ask.js';
import { loadCities, norm } from '../lib/cities.js';
import { TOPICS } from '../lib/topics.js';
import { refText } from '../lib/moments.js';
import { untilRamadan } from '../lib/hijri.js';
import { civil } from '../lib/tz.js';
import { LEX, PHRASES, perDay } from '../lib/salah.js';
import { capabilities, understand } from '../lib/native.js';
import useNow from '../lib/useNow.js';
import { Ar, DoubtBody, Words, iOf } from '../components/Learning.jsx';
import { Passage } from '../components/Verse.jsx';
import Noor from '../components/Noor.jsx';
import { Btn, Card, IconBtn, Sheet, tick, useL } from '../components/ui.jsx';

function suggestions(s, now, lang) {
  const fr = lang === 'fr', here = hereOf(s), rest = others(s), h = here ? civil(now, here.tz).h : 12, out = [];
  if (rest[0]) out.push(fr ? `Quand appeler ${nameOf(rest[0], lang)} ?` : `When to call ${nameOf(rest[0], lang)}?`, fr ? `Maghrib à ${rest[0].fr} demain` : `Maghrib in ${rest[0].en} tomorrow`);
  else out.push(fr ? 'Quelle heure est-il à Casablanca ?' : 'What time is it in Istanbul?', fr ? 'Fajr demain' : 'Fajr tomorrow');
  if (here && untilRamadan(civil(now, here.tz), s.adjust) < 150) out.push(fr ? 'C’est quand le Ramadan ?' : 'When is Ramadan?');
  out.push(h >= 21 || h < 5 ? (fr ? 'Je n’arrive pas à dormir' : 'I can’t sleep') : fr ? 'J’ai peur de l’avenir' : 'I’m worried about the future', fr ? 'Combien d’heures de jeûne aujourd’hui ?' : 'How long is the fast today?', s.pray === 'new' || s.pray === 'learning' ? (fr ? 'Comment prier ?' : 'How do I pray?') : fr ? 'J’ai un doute sur le nombre de rak’at' : 'I lost count of my rak’ahs', fr ? 'Que veut dire « Rabb » ?' : 'What does “Rabb” mean?', fr ? 'Un verset sur la patience' : 'A verse about patience', fr ? 'Prières en vol Paris Djeddah' : 'Flight prayers London Jeddah');
  return out.slice(0, 8);
}

// Noor ne sait pas tout : une vraie question va à une vraie personne.
function ForImam({ q }) {
  const s = useStore(), L = useL(), done = s.imam.some((x) => x.q === q);
  return <div className="mt-6 rounded-[1.6rem] bg-card/80 p-5"><p className="font-semibold leading-snug">{L('Ça, c’est pour un imam.', 'This one is for an imam.')}</p><p className="mt-1 leading-snug text-mute">{L('Noor ne donne pas d’avis religieux. Garde-la pour ton imam.', 'Noor doesn’t give rulings. Save it for your imam.')}</p><Btn kind="soft" className="mt-3 w-full" disabled={done} onClick={() => askImam(q)}>{done ? L('Gardée', 'Saved') : L('Garder pour mon imam', 'Save for my imam')}</Btn></div>;
}
export default function Ask({ onClose, first = '', open, goSurah, goTab }) {
  const s = useStore(), { lang } = s, L = useL(), now = useNow(30000), here = hereOf(s), [q, setQ] = useState(first), [text, setText] = useState(first), [ready, setReady] = useState(0), [ai, setAi] = useState(null), box = useRef(null);
  useEffect(() => { loadCities().then(() => setReady((x) => x + 1)).catch(() => {}); if (!first) setTimeout(() => box.current?.focus(), 380); }, []); // eslint-disable-line
  useEffect(() => { const id = setTimeout(() => setText(q), 260); return () => clearTimeout(id); }, [q]);
  const a = useMemo(() => (text.trim().length > 1 ? ask(text, { now, lang, here, places: s.places, madhab: s.madhab, adjust: s.adjust, sunset: s.sunset }) : null), [text, ready, lang, s.places, s.here, Math.floor(now / 60000)]); // eslint-disable-line
  const free = a?.kind === 'text';
  useEffect(() => {
    setAi(null); if (!free) return; loadSearch().then(() => setReady((x) => x + 1)).catch(() => {});
    // iPhone avec Apple Intelligence : le modèle du téléphone range la phrase dans un de nos thèmes, il n'écrit rien.
    const id = setTimeout(async () => { if (text.split(' ').length < 3 || !(await capabilities())?.understand) return; const r = await understand(text, TOPICS.map((t) => ({ id: t.id, name: t.en }))); const t = TOPICS.find((x) => x.id === r?.topic); if (t) setAi(t); }, 500);
    return () => clearTimeout(id);
  }, [free, text]);
  const found = useMemo(() => (free && !ai ? searchText(text, lang, 12) : []), [free, ai, text, ready, lang]); // eslint-disable-line
  const go = (x) => { tick(); setQ(x); setText(x); box.current?.blur(); };
  const read = (id, v) => { onClose(); goSurah(id, v); };
  return (
    <Sheet tall title={L('Demande à Noor', 'Ask Noor')} onClose={onClose} header={(
      <div className="px-4 pb-3 pt-2"><div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-line" />
        <form onSubmit={(e) => { e.preventDefault(); go(q); }} className="flex items-center gap-2">
          <div className="flex flex-1 items-center gap-2 rounded-full bg-night/70 pl-4 pr-1 focus-within:ring-2 focus-within:ring-gold"><Search size={18} className="shrink-0 text-gold" aria-hidden />
            <input ref={box} value={q} onChange={(e) => setQ(e.target.value)} placeholder={L('Écris ta question', 'Type your question')} aria-label={L('Ta question', 'Your question')} enterKeyHint="search" className="min-h-12 w-full bg-transparent text-[1.0625rem] outline-none placeholder:text-mute" />
            {q && <IconBtn icon={X} size={16} className="!h-9 !w-9 !bg-transparent" label={L('Effacer', 'Clear')} onClick={() => { setQ(''); setText(''); box.current?.focus(); }} />}</div>
          <button type="button" onClick={() => { tick(); onClose(); }} className="min-h-11 px-2 font-semibold text-gold">{L('Fermer', 'Close')}</button>
        </form></div>)}>
      {!a && (<div className="pt-2">
        <div className="flex items-center gap-4 pb-5"><Noor size={64} light={0.9} /><p className="leading-snug text-mute">{L('Écris comme tu parles : une heure, un doute sur ta prière, ou ce que tu ressens.', 'Write the way you speak: a time, a doubt about your prayer, or how you feel.')}</p></div>
        <div className="flex flex-col gap-2">{suggestions(s, now, lang).map((x) => <button key={x} type="button" onClick={() => go(x)} className="press flex min-h-12 items-center justify-between gap-3 rounded-2xl bg-card/80 px-4 py-3 text-left font-medium">{x}<ArrowRight size={18} className="shrink-0 text-gold" aria-hidden /></button>)}</div>
      </div>)}
      {a && <div aria-live="polite" className="pb-8 pt-1"><Answer key={text} a={ai ? { kind: 'topic', topic: ai, more: [], title: ai[lang], refs: ai.refs } : a} found={found} text={text} go={go} read={read} open={open} onClose={onClose} goTab={goTab} />{free && !ai && text.trim().split(' ').length > 3 && <ForImam q={text.trim()} />}</div>}
    </Sheet>
  );
}

function Answer({ a, found, text, go, read, open, onClose, goTab }) {
  const s = useStore(), { lang } = s, L = useL(), [more, setMore] = useState(false), saved = a.place && (a.place.id || s.places.some((p) => p.fr === a.place.fr && p.cc === a.place.cc));
  if (a.kind === 'crisis') return (
    <Card className="!bg-gold/10"><p className="text-[1.25rem] font-bold">{L('Ce que tu traverses a l’air très lourd.', 'What you’re going through sounds very heavy.')}</p>
      <p className="mt-2 leading-relaxed">{L('Tu n’as pas à le porter seul(e). Parle à quelqu’un maintenant : un proche, ou une personne formée pour écouter.', 'You don’t have to carry it alone. Talk to someone now: someone close, or a person trained to listen.')}</p>
      {a.line ? <><Btn as="a" className="mt-4 w-full" onClick={() => { location.href = `tel:${a.line.n.replace(/\s/g, '')}`; }}><Phone size={18} aria-hidden />{L('Appeler le', 'Call')} {a.line.n}</Btn><p className="mt-2 text-[.9375rem] text-mute">{a.line.about}</p></>
        : <p className="mt-3 leading-relaxed">{L('Appelle les urgences de ton pays, ou trouve une ligne d’écoute sur findahelpline.com.', 'Call your country’s emergency number, or find a helpline at findahelpline.com.')}</p>}</Card>);
  const i = iOf(lang), openTo = (name, props) => { onClose(); open(name, props); };
  if (a.kind === 'salah') {
    if (a.ruling) return <><ForImam q={text.trim()} /><button type="button" onClick={() => openTo('doubts')} className="mt-3 min-h-11 w-full font-semibold text-gold">{L('Voir les réponses déjà sourcées', 'See the answers we have sources for')}</button></>;
    if (a.doubt) return <Card className="!p-6"><p className="mb-1 font-semibold text-gold">{a.doubt.q[i]}</p><DoubtBody d={a.doubt} open={open} onDone={onClose} /></Card>;
    if (a.learn) return <Card className="!p-6"><p className="text-[1.35rem] font-bold leading-snug">{a.learn === 'wudu' ? L('Les ablutions, étape par étape', 'Wudu, step by step') : L('Noor te montre, un geste à la fois', 'Noor shows you, one movement at a time')}</p><p className="mt-1 leading-snug text-mute">{a.learn === 'wudu' ? L('Huit gestes, trois minutes au lavabo.', 'Eight steps, three minutes at the sink.') : L('Sept petites étapes, des ablutions à une prière entière.', 'Seven small steps, from wudu to a full prayer.')}</p>
      <Btn className="mt-4 w-full" onClick={() => { if (a.learn === 'wudu') openTo('wudu'); else { set({ pray: s.pray === 'five' || s.pray === 'some' ? s.pray : 'learning' }); onClose(); goTab('learn'); } }}>{L('Commencer', 'Start')}</Btn>{a.learn !== 'wudu' && <Btn kind="soft" className="mt-2 w-full" onClick={() => openTo('pray')}>{L('Voir une prière entière', 'See a full prayer')}</Btn>}</Card>;
    if (a.word) return <Card className="!p-6 !text-center"><Ar className="block text-[3.6rem] !leading-[1.6] text-gold">{LEX[a.word].ar}</Ar><p className="text-[1.5rem] font-bold leading-tight">{LEX[a.word].g[i]}</p><p className="mt-1 text-mute">{LEX[a.word].tr[i]}</p><p className="mt-3 leading-snug">{LEX[a.word].hint[i]}</p>{perDay(a.word) > 0 && <Btn kind="soft" className="mt-4 w-full" onClick={() => openTo('word', { id: a.word })}>{L(`Où je le dis, ${perDay(a.word)} fois par jour`, `Where I say it, ${perDay(a.word)} times a day`)}</Btn>}</Card>;
    if (a.term) return <Card className="!p-6"><p className="text-[1.5rem] font-bold">{a.term.t}</p><p className="mt-1 text-[1.0625rem] leading-snug">{a.term[lang]}</p></Card>;
    return <><h3 className="text-[1.25rem] font-bold">{PHRASES[a.phrase].name[i]}</h3><p className="text-mute">{PHRASES[a.phrase].when[i]}</p><Card className="mt-3 flex flex-col divide-y divide-line/30 !py-1">{PHRASES[a.phrase].lines.map((l, k) => <div key={k} className="py-4"><Words line={l} /></div>)}</Card><p className="mt-2 px-1 text-[.875rem] text-mute">{PHRASES[a.phrase].src[i]}</p><Btn className="mt-3 w-full" onClick={() => openTo('phrase', { id: a.phrase })}>{L('L’apprendre', 'Learn it')}</Btn></>;
  }
  if (a.kind === 'verses') return <><h3 className="text-[1.25rem] font-bold">{a.title}</h3>{a.refs.map((r) => <Passage key={r} refId={r} onRead={read} />)}</>;
  if (a.kind === 'topic') {
    const refs = more ? a.refs : a.refs.slice(0, 3);
    return (<><h3 className="text-[1.25rem] font-bold">{a.title}</h3><div className="divide-y divide-line/40">{refs.map((r) => <Passage key={r} refId={r} onRead={read} />)}</div>
      {!more && a.refs.length > 3 && <Btn kind="soft" className="w-full" onClick={() => setMore(true)}>{L(`Voir ${a.refs.length - 3} autres passages`, `See ${a.refs.length - 3} more passages`)}</Btn>}
      {a.more.length > 0 && <div className="mt-6"><p className="mb-2 text-[.9375rem] text-mute">{L('Ou peut-être', 'Or maybe')}</p><div className="flex flex-wrap gap-2">{a.more.map((t) => <Btn key={t.id} small kind="soft" onClick={() => go(t[lang])}>{t[lang]}</Btn>)}</div></div>}</>);
  }
  if (a.kind === 'text') return found.length
    ? <><h3 className="text-[1.25rem] font-bold">{L('Dans le Coran', 'In the Quran')}</h3><div className="divide-y divide-line/40">{found.slice(0, more ? 12 : 4).map((r) => <Passage key={r} refId={r} onRead={read} />)}</div>{!more && found.length > 4 && <Btn kind="soft" className="w-full" onClick={() => setMore(true)}>{L('Voir plus', 'See more')}</Btn>}</>
    : <Card><p className="font-semibold">{L('Je n’ai pas trouvé.', 'I didn’t find it.')}</p><p className="mt-1 leading-snug text-mute">{L(`Essaie avec d’autres mots que « ${text.slice(0, 40)} » : une ville, une prière, ou ce que tu ressens.`, `Try other words than “${text.slice(0, 40)}”: a city, a prayer, or how you feel.`)}</p></Card>;
  if (a.kind === 'surah') return <Card><p className="text-[1.35rem] font-bold">{a.title}</p><p className="text-mute">{a.sub}</p><Btn className="mt-4 w-full" onClick={() => read(a.id)}>{L('Lire', 'Read')}</Btn></Card>;
  if (a.kind === 'add') return <Card><p className="text-[1.35rem] font-bold">{a.title}</p><Btn className="mt-4 w-full" onClick={() => { addPlace(a.city); onClose(); }}>{L('Ajouter à mes lieux', 'Add to my places')}</Btn></Card>;
  if (a.kind === 'flight') return <Card><p className="text-[1.35rem] font-bold">{a.from && a.to ? `${a.from[lang]} – ${a.to[lang]}` : L('Prières en vol', 'In-flight prayers')}</p><Btn className="mt-4 w-full" onClick={() => { onClose(); open('flight', { preset: a }); }}>{L('Voir les prières pendant ce vol', 'See prayers during this flight')}</Btn></Card>;
  return (
    <Card className="!p-6"><p className="font-semibold text-gold">{a.title}</p><p className={`mt-1 font-bold leading-tight tabular-nums ${a.big.length > 16 ? 'text-[1.6rem]' : 'text-[2.6rem]'}`}>{a.big}</p>{a.sub && <p className="mt-1 text-[1.0625rem] leading-snug">{a.sub}</p>}{a.note && <p className="mt-2 leading-snug text-mute">{a.note}</p>}
      {a.source && <p className="mt-2 text-[.8125rem] text-mute">{refText(a.source, lang)}</p>}
      <div className="mt-4 flex flex-wrap gap-2 empty:hidden">
        {a.place && !saved && <Btn small kind="soft" onClick={() => addPlace(a.place)}>{L(`Ajouter ${a.place.fr}`, `Add ${a.place.en}`)}</Btn>}
        {a.go === 'calendar' && <Btn small kind="soft" onClick={() => { onClose(); open('calendar'); }}>{L('Ouvrir le calendrier', 'Open the calendar')}</Btn>}
        {a.kind === 'qibla' && a.place?.id === s.here && <Btn small kind="soft" onClick={() => { onClose(); open('qibla'); }}>{L('Ouvrir la boussole', 'Open the compass')}</Btn>}
        {a.prayer && <Btn small kind="soft" onClick={() => openTo('pray', { prayer: a.prayer })}>{L('La faire avec Noor', 'Do it with Noor')}</Btn>}
        {a.kind === 'call' && <Btn small kind="soft" onClick={() => { onClose(); open('world'); }}>{L('Voir sur la carte', 'See on the map')}</Btn>}
      </div></Card>
  );
}
export { norm };
