// Un mot de la prière : ce qu'il veut dire, où tu le dis, et le reste de tes mots.
import { Check, Lock } from 'lucide-react';
import { useStore, currentWord, forgetWord, hearWord, knowWord, wordLimit } from '../lib/store.js';
import { KNOWN, LEX, ORDER, PHRASES, SURE, isKnown, knownCount, perDay, share, timesIn, whereIs } from '../lib/salah.js';
import { FIVE } from '../lib/prayer.js';
import { prayerName } from '../lib/moments.js';
import { now as clock } from '../lib/clock.js';
import { Ar, Ring, Words, iOf } from '../components/Learning.jsx';
import { Btn, Card, Group, Sheet, success, tick, useL } from '../components/ui.jsx';

export default function Word({ id, onClose, open }) {
  const s = useStore(), { lang } = s, L = useL(), i = iOf(lang), w = currentWord(s, clock()), me = id || w?.id || 'allah', x = LEX[me], n = s.words[me]?.n || 0, here = w?.id === me, key = here ? w.key : FIVE.find((k) => timesIn(me, k)) || 'fajr';
  const lines = whereIs(me, key).flatMap((p) => PHRASES[p].lines.filter((l) => l.w.some((y) => y.id === me)).slice(0, 1).map((l) => ({ p, l }))).slice(0, 5);
  return (
    <Sheet tall title={x.tr[i]} sub={x.g[i]} onClose={onClose}>
      <div className="flex flex-col gap-4 pb-8">
        <Card className="!bg-gold/12 !text-center"><Ar className="block text-[4.4rem] !leading-[1.6] text-gold">{x.ar}</Ar><p className="mt-4 leading-snug">{x.hint[i]}</p></Card>
        <div className="grid grid-cols-5 text-center" aria-label={L('Combien de fois par prière', 'How many times per prayer')}>{FIVE.map((k) => <span key={k}><span className={`block text-[min(.8125rem,3.8vw)] ${here && k === key ? 'font-semibold text-gold' : 'text-mute'}`}>{prayerName(k, lang)}</span><span className={`block text-[1.35rem] font-bold tabular-nums ${here && k === key ? 'text-gold' : ''}`}>{timesIn(me, k)}</span></span>)}</div>
        <p className="-mt-2 text-center text-[.9375rem] text-mute">{L(`Tu le dis au moins ${perDay(me)} fois par jour.`, `You say it at least ${perDay(me)} times a day.`)}</p>
        <section><h3 className="mb-2 px-1 text-[1.0625rem] font-bold">{L('Tu l’entends ici', 'You hear it here')}</h3><div className="flex flex-col divide-y divide-line/30 rounded-[1.6rem] bg-card/80 px-5">{lines.map(({ p, l }) => <div key={p} className="py-4"><p className="mb-1 text-[.8125rem] font-semibold text-mute">{PHRASES[p].name[i]}</p><Words line={l} mark={me} className="text-[1.6rem]" /></div>)}</div></section>
        {here && w.ask ? <Btn onClick={() => { success(); hearWord(w, true); onClose(); }}>{L(`Je l’ai entendu dans ${prayerName(w.key, 'fr')}`, `I heard it in ${prayerName(w.key, 'en')}`)}</Btn> : here && <p className="px-1 text-center font-semibold">{L(`Guette-le dans ${prayerName(w.key, 'fr')}.`, `Listen for it in ${prayerName(w.key, 'en')}.`)}</p>}
        {n < SURE ? <Btn kind="soft" onClick={() => { success(); knowWord(me, w?.p || 0); onClose(); }}>{L('Je le connais déjà', 'I already know it')}</Btn> : <Btn kind="soft" onClick={() => forgetWord(me)}>{L('Le revoir depuis le début', 'Learn it again')}</Btn>}
        <button type="button" onClick={() => { tick(); onClose(); open('words'); }} className="min-h-11 font-semibold text-gold">{L('Tous mes mots', 'All my words')}</button>
      </div>
    </Sheet>
  );
}

export function AllWords({ onClose, open }) {
  const s = useStore(), { lang } = s, L = useL(), i = iOf(lang), v = share(s.words), n = knownCount(s.words), limit = wordLimit(s);
  return (
    <Sheet tall title={L('Mes mots', 'My words')} onClose={onClose}>
      <div className="flex flex-col gap-5 pb-8">
        <div className="flex items-center gap-5"><Ring value={v}><span className="text-[1.5rem] font-bold tabular-nums">{Math.round(v * 100)}%</span></Ring><p className="flex-1 leading-snug">{L(`${n} mot${n > 1 ? 's' : ''} sur ${ORDER.length}. C’est la part de tes cinq prières que tu comprends.`, `${n} of ${ORDER.length} words. This is how much of your five prayers you understand.`)}</p></div>
        <Group foot={L('Du plus fréquent au plus rare. Compté sur les cinq prières, avec Al-Ikhlas.', 'From most to least frequent. Counted over the five prayers, with Al-Ikhlas.')}>
          {ORDER.map((w, k) => { const c = s.words[w]?.n || 0, shut = k >= limit; return (
            <button key={w} type="button" onClick={() => { tick(); if (shut) open('plus'); else open('word', { id: w }); }} className="flex min-h-[3.4rem] w-full items-center gap-3 px-4 py-2 text-left active:bg-line/40">
              <span className="min-w-0 flex-1"><span className="block font-semibold">{LEX[w].tr[i]}</span><span className="block text-[.9375rem] text-mute">{LEX[w].g[i]}</span></span>
              <Ar className="text-[1.5rem] !leading-[1.8]">{LEX[w].ar}</Ar>
              <span className="flex w-9 justify-end">{shut ? <Lock size={16} className="text-mute" aria-label={L('Avec Noor+', 'With Noor+')} /> : isKnown(s.words, w) ? <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gold text-night"><Check size={14} strokeWidth={3.5} aria-label={L('Compris', 'Understood')} /></span> : <span className="flex gap-1" role="img" aria-label={L(`Entendu ${c} fois sur ${KNOWN}`, `Heard ${c} of ${KNOWN} times`)}>{[0, 1, 2].map((d) => <span key={d} className={`h-1.5 w-1.5 rounded-full ${d < c ? 'bg-gold' : 'bg-line'}`} />)}</span>}</span>
            </button>); })}
        </Group>
      </div>
    </Sheet>
  );
}
