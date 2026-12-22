import { useStore, didAct, finish } from '../lib/store.js';
import { refText } from '../lib/moments.js';
import { VerseBody, usePassage } from '../components/Verse.jsx';
import Noor from '../components/Noor.jsx';
import { Btn, Sheet, success, useL } from '../components/ui.jsx';

const SETS = {
  night: { fr: 'Avant de dormir', en: 'Before you sleep', refs: ['2:255', '2:285-286', '112:1-4', '113:1-5', '114:1-6'], ref: 'b5010' },
  morning: { fr: 'Bien commencer la journée', en: 'A good start to the day', refs: ['112:1-4', '113:1-5', '114:1-6'], times: 3, ref: 'd5082' },
  evening: { fr: 'Finir la journée en paix', en: 'End the day in peace', refs: ['112:1-4', '113:1-5', '114:1-6'], times: 3, ref: 'd5082' },
};
const DONE = { night: 'sleep', morning: 'morning', evening: 'evening' };

function Part({ r }) {
  const v = usePassage(r), { lang } = useStore();
  if (!v) return <div className="h-32 animate-pulse rounded-2xl bg-line/20" />;
  return <section className="border-b border-line/40 py-6 last:border-0"><p className="mb-2 text-[.875rem] font-semibold text-gold">{v.name}{v.a !== 1 || v.s === 2 ? ` ${v.r}` : ''} <span className="font-normal text-mute">· {lang === 'fr' ? v.nameFr : v.nameEn}</span></p><VerseBody v={v} /></section>;
}
export default function Read({ id, doneKey, onClose }) {
  const { lang } = useStore(), L = useL(), x = SETS[id];
  return (
    <Sheet tall title={x[lang]} sub={x.times ? L('À lire trois fois.', 'Read three times.') : L('À lire doucement, puis éteins ton téléphone.', 'Read slowly, then put your phone away.')} onClose={onClose}>
      <div className="flex justify-center pt-4"><Noor size={72} mood={id === 'night' ? 'sleepy' : 'calm'} light={0.6} /></div>
      {x.refs.map((r) => <Part key={r} r={r} />)}
      <p className="py-3 text-center text-[.8125rem] text-mute">{refText(x.ref, lang)}</p>
      <Btn className="mb-6 w-full" onClick={() => { finish(DONE[id], doneKey); didAct('verse'); success(); onClose(); }}>{id === 'night' ? L('Bonne nuit', 'Good night') : L('C’est fait', 'Done')}</Btn>
    </Sheet>
  );
}
