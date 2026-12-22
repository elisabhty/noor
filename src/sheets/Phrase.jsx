// Apprendre une phrase de la prière : mot à mot, avec une voix qu'on connaît, puis de tête, en cachant peu à peu.
import { useState } from 'react';
import { BookOpen, Check } from 'lucide-react';
import { useStore, doneStep, set } from '../lib/store.js';
import { PHRASES } from '../lib/salah.js';
import { useVoices } from '../lib/voices.js';
import { Listen, RecordBtn, Words, iOf } from '../components/Learning.jsx';
import { Btn, Seg, Sheet, success, useL } from '../components/ui.jsx';

export default function Phrase({ id, list, lesson, onClose, open }) {
  const s = useStore(), { lang } = s, L = useL(), i = iOf(lang), all = list || [id], [n, setN] = useState(Math.max(0, all.indexOf(id))), [hide, setHide] = useState(0), voices = useVoices(), cur = all[n], p = PHRASES[cur], v = voices[cur], last = n === all.length - 1;
  const next = () => { if (!last) { setN(n + 1); setHide(0); return; } if (lesson) { doneStep(lesson); if (PHRASES[cur].quran && cur !== 'fatiha') set({ shortSurah: cur }); } success(); onClose(); };
  return (
    <Sheet tall title={p.name[i]} sub={p.when[i]} onClose={onClose}>
      <div className="flex flex-col gap-4 pb-8" key={cur}>
        {all.length > 1 && <div className="flex gap-1.5" aria-label={L(`Phrase ${n + 1} sur ${all.length}`, `Phrase ${n + 1} of ${all.length}`)}>{all.map((x, k) => <span key={x} className={`h-1.5 flex-1 rounded-full ${k <= n ? 'bg-gold' : 'bg-line'}`} />)}</div>}
        {cur === 'ikhlas' && lesson && <Seg label={L('Sourate', 'Surah')} value={cur} onChange={(k) => open('phrase', { id: k, lesson })} options={['ikhlas', 'kawthar', 'asr'].map((k) => [k, PHRASES[k].name[i]])} />}
        <Seg label={L('Ce que je vois', 'What I see')} value={hide} onChange={setHide} options={[[0, L('Tout', 'All')], [1, L('Moins', 'Less')], [2, L('Un peu', 'A little')], [3, L('Rien', 'None')]]} />
        <p className="-mt-1 px-1 text-[.875rem] text-mute">{hide === 0 ? L('Touche un mot pour son sens.', 'Tap a word for its meaning.') : L('Récite, puis touche un mot caché pour vérifier.', 'Recite, then tap a hidden word to check.')}</p>
        <div className="flex flex-col divide-y divide-line/30 rounded-[1.6rem] bg-card/80 px-5">{p.lines.map((l, k) => <div key={k} className="py-4"><Words line={l} hide={hide} /></div>)}</div>
        <div className="flex flex-wrap items-center gap-2"><Listen id={cur} small /><RecordBtn id={cur} by={s.voiceBy} small label={v ? undefined : L('Enregistrer une voix', 'Record a voice')} /></div>
        {!v && <p className="-mt-1 px-1 text-[.875rem] leading-snug text-mute">{p.quran ? L('Un parent, un ami ou ton imam peut te la réciter ici. Tu l’entendras dans ta prière guidée.', 'A parent, a friend or your imam can recite it for you here. You will hear it in your guided prayer.') : L('Demande à quelqu’un que tu aimes de la dire. Sa voix t’accompagnera.', 'Ask someone you love to say it. Their voice will be with you.')}</p>}
        <p className="flex items-center gap-2 px-1 text-[.875rem] text-mute"><BookOpen size={15} aria-hidden />{p.src[i]}{p.quran ? L('. Traduction : M. Hamidullah', '. Translation: Saheeh International') : ''}</p>
        <Btn onClick={next}>{last ? <><Check size={18} aria-hidden />{lesson ? L('Étape terminée', 'Step done') : L('Je la connais', 'I know it')}</> : L('Phrase suivante', 'Next phrase')}</Btn>
      </div>
    </Sheet>
  );
}
