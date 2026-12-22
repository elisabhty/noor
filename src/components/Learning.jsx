// Les morceaux de l'espace « Apprendre », partagés entre l'accueil, l'onglet et les feuilles.
import { useEffect, useRef, useState } from 'react';
import { BookOpen, Check, Mic, MessageCircleQuestion, Square, Volume2 } from 'lucide-react';
import { useStore, askImam, currentWord, hearWord, hereOf, paused, togglePause, wordLimit } from '../lib/store.js';
import { LEX, ORDER, PATH, PHRASES, isKnown, joinTr, lineAr, nextLesson, share } from '../lib/salah.js';
import { canRecord, canSpeak, playVoice, record, saveVoice, speak, stopVoice, usePlaying, useVoices } from '../lib/voices.js';
import { prayerName } from '../lib/moments.js';
import { stateAt } from '../lib/prayer.js';
import { fmtTime } from '../lib/tz.js';
import useNow from '../lib/useNow.js';
import { Passage } from './Verse.jsx';
import { Btn, Card, Label, success, tick, useL } from './ui.jsx';

export const iOf = (lang) => (lang === 'fr' ? 0 : 1);
export const Ar = ({ children, className = '' }) => <span className={`ar ${className}`} lang="ar" dir="rtl">{children}</span>;

// La part de tes prières que tu comprends.
export function Ring({ value, size = 92, children }) {
  const r = 42, c = 2 * Math.PI * r;
  return (
    <span className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden><circle cx="50" cy="50" r={r} fill="none" stroke="#24504c" strokeWidth="9" />{value > 0 && <circle cx="50" cy="50" r={r} fill="none" stroke="#f4bd50" strokeWidth="9" strokeLinecap="round" strokeDasharray={`${Math.max(1, c * value)} ${c}`} style={{ transition: 'stroke-dasharray .6s ease' }} />}</svg>
      <span className="relative text-center">{children}</span>
    </span>
  );
}

// Le mot à écouter dans la prochaine prière. Une fois la prière faite, une seule question : l'as-tu entendu ?
export function WordCard({ open, big }) {
  const s = useStore(), { lang } = s, L = useL(), i = iOf(lang), now = useNow(15000), w = currentWord(s, now), full = wordLimit(s) < Infinity && ORDER.slice(0, wordLimit(s)).every((id) => isKnown(s.words, id)); if (!w) return null;
  // Les dix premiers mots sont acquis : c'est là, et seulement là, qu'on propose la suite.
  if (full) return <Card className="rise"><Label>{L('Dix mots compris', 'Ten words understood')}</Label><p className="mt-1 text-[1.25rem] font-bold leading-snug">{L(`Tu comprends ${Math.round(share(s.words) * 100)} % de tes prières.`, `You understand ${Math.round(share(s.words) * 100)}% of your prayers.`)}</p><Btn className="mt-3 w-full" onClick={() => open('plus')}>{L('Continuer jusqu’à 100 %', 'Keep going to 100%')}</Btn></Card>;
  const x = LEX[w.id], name = prayerName(w.key, lang), known = s.words[w.id]?.n || 0, before = share(s.words);
  const yes = () => { success(); hearWord(w, true); };
  return (
    <Card className="rise" key={`${w.id}${w.p}`}>
      <button type="button" onClick={() => { tick(); open('word', { id: w.id }); }} className="press flex w-full items-center gap-4 text-left">
        <span className="min-w-0 flex-1"><Label>{L(`Le mot de ${name}`, `Your word for ${name}`)}</Label>
          <span className="mt-1 block text-[1.35rem] font-bold leading-tight">{x.tr[i]}</span><span className="block text-[1.0625rem] leading-snug">{x.g[i]}</span>
          <span className="mt-1.5 block text-[.9375rem] leading-snug text-mute">{L(`Tu le dis ${w.times} fois dans ${name}.`, `You say it ${w.times} times in ${name}.`)}{known > 0 && known < 3 ? L(` Entendu ${known} fois sur 3.`, ` Heard ${known} of 3 times.`) : ''}</span></span>
        <Ar className={`shrink-0 text-gold ${big ? 'text-[3.1rem]' : 'text-[2.7rem]'} !leading-[1.7]`}>{x.ar}</Ar>
      </button>
      {w.ask && !w.open && <div className="mt-3"><p className="mb-2 font-semibold">{L('L’as-tu entendu ?', 'Did you hear it?')}</p><div className="flex gap-2"><Btn className="flex-1" onClick={yes}>{L('Oui', 'Yes')}</Btn><Btn kind="soft" className="flex-1" onClick={() => hearWord(w, false)}>{L('Pas cette fois', 'Not this time')}</Btn></div></div>}
      {before > 0 && !big && <p className="mt-3 border-t border-line/40 pt-3 text-[.9375rem] text-mute">{L(`Tu comprends ${Math.round(before * 100)} % de tes prières.`, `You understand ${Math.round(before * 100)}% of your prayers.`)}</p>}
    </Card>
  );
}

// La prochaine étape de « Ma première prière ».
export function LessonCard({ open }) {
  const s = useStore(), { lang } = s, L = useL(), x = nextLesson(s); if (!x) return null;
  const n = PATH.indexOf(x);
  return (
    <section className="rise rounded-[1.6rem] bg-leaf/15 p-5" aria-label={L('Ma première prière', 'My first prayer')}>
      <Label className="text-leaf">{L(`Ma première prière · étape ${n + 1} sur ${PATH.length}`, `My first prayer · step ${n + 1} of ${PATH.length}`)}</Label>
      <p className="mt-1 text-[1.25rem] font-bold leading-snug">{x[lang]}</p>
      <span className="mt-3 flex gap-1.5" aria-hidden>{PATH.map((p) => <span key={p.id} className={`h-1.5 flex-1 rounded-full ${s.path.includes(p.id) ? 'bg-leaf' : 'bg-line'}`} />)}</span>
      <Btn kind="leaf" className="mt-4 w-full" onClick={() => open(x.go[0], { ...x.go[1], lesson: x.id })}>{L(`Commencer, ${x.min} min`, `Start, ${x.min} min`)}</Btn>
    </section>
  );
}

// Écouter une phrase : la voix d'un proche si elle existe, sinon celle du téléphone pour les formules.
export function Listen({ id, small }) {
  const L = useL(), voices = useVoices(), playing = usePlaying() === id, v = voices[id], text = PHRASES[id].lines.map(lineAr).join('، ');
  if (!v && !canSpeak(id)) return null;
  const go = () => { tick(); if (playing) stopVoice(); else if (v) playVoice(id); else speak(id, text); };
  return <Btn small={small} kind="soft" onClick={go} aria-label={playing ? L('Arrêter', 'Stop') : L('Écouter', 'Listen')}>{playing ? <Square size={16} fill="currentColor" aria-hidden /> : <Volume2 size={18} aria-hidden />}{playing ? L('Arrêter', 'Stop') : v?.by ? v.by : L('Écouter', 'Listen')}</Btn>;
}
export function RecordBtn({ id, by, small, label }) {
  const L = useL(), voices = useVoices(), [on, setOn] = useState(false), [err, setErr] = useState(false), rec = useRef(null);
  useEffect(() => () => rec.current?.cancel(), []);
  if (!canRecord()) return null;
  const go = async () => {
    if (on) { rec.current?.stop(); return; }
    setErr(false);
    try { rec.current = await record(async (blob, ms) => { rec.current = null; setOn(false); if (blob) { await saveVoice(id, blob, by, ms); success(); } }); setOn(true); } catch { setErr(true); }
  };
  return (<><Btn small={small} kind={on ? 'gold' : 'soft'} onClick={go}>{on ? <Square size={16} fill="currentColor" aria-hidden /> : <Mic size={18} aria-hidden />}{on ? L('Terminer', 'Finish') : label || (voices[id] ? L('Refaire', 'Record again') : L('Enregistrer', 'Record'))}</Btn>{err && <p role="alert" className="w-full text-[.875rem] text-mute">{L('Le micro est refusé. Tu peux l’autoriser dans Réglages.', 'The microphone is off. You can allow it in Settings.')}</p>}</>);
}

// Une phrase, mot à mot : on touche un mot, son sens apparaît. hide : de 0 (tout) à 3 (de tête).
export function Words({ line, hide = 0, mark, className = 'text-[1.9rem]' }) {
  const s = useStore(), i = iOf(s.lang), L = useL(), [on, setOn] = useState(-1), [seen, setSeen] = useState([]);
  useEffect(() => { setSeen([]); setOn(-1); }, [hide, line]);
  const gone = (k) => !seen.includes(k) && (hide === 1 ? k % 3 === 1 : hide === 2 ? k > 0 && k % 3 !== 0 : hide === 3);
  const touch = (k) => { tick(); if (gone(k)) setSeen([...seen, k]); else setOn(on === k ? -1 : k); };
  const w = line.w[on];
  return (
    <div>
      <p className={`ar flex flex-wrap gap-x-[.32em] ${className}`} lang="ar" dir="rtl">{line.w.map((x, k) => (
        <button key={k} type="button" onClick={() => touch(k)} aria-pressed={on === k} className={`rounded-xl px-0.5 ${gone(k) ? 'text-transparent' : on === k || (mark && x.id === mark) ? 'text-gold' : ''}`} style={gone(k) ? { background: 'linear-gradient(transparent 32%, #24504c 32% 74%, transparent 74%)' } : undefined}>{gone(k) ? <><span aria-hidden>{x.ar}</span><span className="sr-only">{L('mot caché', 'hidden word')}</span></> : x.ar}</button>
      ))}</p>
      {w ? <p className="rise mt-2.5 rounded-2xl bg-night/50 px-3 py-2" aria-live="polite"><span className="font-semibold text-gold">{w.tr[i].replace(/^-/, '')}</span> {w.g[i]}</p>
        : hide < 2 && <p className="mt-2.5 leading-snug text-cream/90">{joinTr(line.w, i)}</p>}
      {hide < 3 && !w && <p className="mt-1 leading-snug text-mute">{line[s.lang]}</p>}
    </div>
  );
}

// Une réponse à une question qui bloque : court, sourcé, et ce qui revient à l'imam.
export function DoubtBody({ d, open, onDone }) {
  const s = useStore(), { lang } = s, L = useL(), i = iOf(lang), now = useNow(30000), here = hereOf(s), st = d.window && here && stateAt(here, now, s.madhab), t = st && (st.current || st.next), asked = s.imam.some((x) => x.q === d.q[i]);
  const end = t && (st.current ? st.end : stateAt(here, new Date(+st.next.at + 60000), s.madhab).end), paus = paused(s);
  return (
    <div className="flex flex-col gap-3">
      <p className="text-[1.25rem] font-bold leading-snug">{d.a[i]}</p>
      {d.more && <p className="leading-snug text-cream/90">{d.more[i]}</p>}
      {t && <p className="leading-snug text-cream/90">{L(`${prayerName(t.key, 'fr')} se prie de ${fmtTime(t.at, here.tz, 'fr')} à ${fmtTime(end, here.tz, 'fr')}.`, `${prayerName(t.key, 'en')} can be prayed from ${fmtTime(t.at, here.tz, 'en')} to ${fmtTime(end, here.tz, 'en')}.`)}</p>}
      {d.refs?.map((r) => <Card key={r} className="!bg-night/40 !py-0"><Passage refId={r} size="sm" /></Card>)}
      {d.src && <p className="flex items-center gap-2 text-[.875rem] text-mute"><BookOpen size={15} aria-hidden />{d.src[i]}</p>}
      {d.imam && <div className="rounded-[1.4rem] bg-night/40 p-4"><p className="text-[.875rem] font-semibold text-gold">{d.ask ? L('À voir avec ton imam', 'To check with your imam') : L('Selon les écoles', 'Between schools')}</p><p className="mt-1 leading-snug">{d.imam[i]}</p></div>}
      {d.act === 'pause' ? <Btn disabled={paus} onClick={() => { togglePause(); success(); onDone?.(); }}>{paus ? L('Noor est en pause', 'Noor is paused') : d.cta[i]}</Btn> : d.go && <Btn onClick={() => { onDone?.(); open(d.go[0], d.go[1]); }}>{d.cta[i]}</Btn>}
      <Btn kind="soft" disabled={asked} onClick={() => { askImam(d.q[i]); success(); }}>{asked ? <><Check size={18} aria-hidden />{L('Gardée pour ton imam', 'Saved for your imam')}</> : <><MessageCircleQuestion size={18} aria-hidden />{L('Garder pour mon imam', 'Save for my imam')}</>}</Btn>
    </div>
  );
}
