// Les ablutions, au lavabo. Mains mouillées : les étapes avancent toutes seules.
import { useEffect, useState } from 'react';
import { BookOpen, ChevronLeft } from 'lucide-react';
import { useStore, doneStep } from '../lib/store.js';
import { DOUBTS, WUDU } from '../lib/salah.js';
import { keepAwake } from '../lib/native.js';
import { Wash } from '../components/Pose.jsx';
import { iOf } from '../components/Learning.jsx';
import { Btn, Group, IconBtn, Row, Sheet, Toggle, success, tick, useL } from '../components/ui.jsx';

const SECONDS = 14;
export default function Wudu({ onClose, open, lesson }) {
  const s = useStore(), L = useL(), i = iOf(s.lang), [at, setAt] = useState(0), [auto, setAuto] = useState(false), x = WUDU[at], end = at >= WUDU.length;
  const go = (d) => { const n = at + d; if (n < 0) return; if (n >= WUDU.length) { success(); if (lesson) doneStep(lesson); setAuto(false); } else tick(); setAt(n); };
  useEffect(() => { keepAwake(true); return () => keepAwake(false); }, []);
  useEffect(() => { if (!auto || end) return undefined; const id = setTimeout(() => go(1), SECONDS * 1000); return () => clearTimeout(id); }, [auto, at]); // eslint-disable-line
  if (end) return (
    <Sheet tall title={L('Tu es prêt(e) à prier', 'You are ready to pray')} onClose={onClose}>
      <div className="flex flex-col gap-4 pb-8">
        <p className="leading-snug text-cream/90">{L('Beaucoup terminent par l’attestation de foi : « Ach-hadou al lâ ilâha illa-llâh, wa ach-hadou anna Mouhammadan ʿabdouhou wa rasoûlouh ».', 'Many finish with the testimony of faith: “Ash-hadu al laa ilaaha illa-llaah, wa ash-hadu anna Muhammadan ʿabduhu wa rasooluh”.')}</p>
        <Group title={L('Bon à savoir', 'Good to know')}>
          <Row title={L('Une fois suffit', 'Once is enough')} sub={L('Trois fois, c’est la tradition. Boukhari 157 à 159', 'Three times is the tradition. Bukhari 157 to 159')} />
          <Row title={L('Elles durent d’une prière à l’autre', 'It lasts from one prayer to the next')} sub={L('Tant que rien ne les annule', 'As long as nothing breaks it')} onClick={() => open('doubts', { id: 'broken' })} />
          <Row title={L('Pas d’eau ?', 'No water?')} sub={DOUBTS.find((d) => d.id === 'water').a[i]} onClick={() => open('doubts', { id: 'water' })} />
        </Group>
        <Btn onClick={() => { onClose(); if (!lesson) open('pray'); }}>{lesson ? L('Étape terminée', 'Step done') : L('Prier avec Noor', 'Pray with Noor')}</Btn>
        <button type="button" onClick={() => { tick(); setAt(0); }} className="min-h-11 font-semibold text-mute">{L('Revoir depuis le début', 'Go over it again')}</button>
      </div>
    </Sheet>
  );
  return (
    <Sheet tall title={L('Les ablutions', 'Wudu')} sub={L(`Étape ${at + 1} sur ${WUDU.length}`, `Step ${at + 1} of ${WUDU.length}`)} onClose={onClose}>
      <div className="flex min-h-full flex-col pb-2">
        <span className="flex gap-1.5" aria-hidden>{WUDU.map((w, k) => <span key={w.zone} className={`relative h-1.5 flex-1 overflow-hidden rounded-full ${k < at ? 'bg-[#7fd3ea]' : 'bg-line'}`}>{k === at && <span key={`${at}${auto}`} className="absolute inset-y-0 left-0 bg-[#7fd3ea]" style={auto ? { animation: `fill ${SECONDS}s linear both` } : { width: '35%' }} />}</span>)}</span>
        <button type="button" onClick={() => go(1)} tabIndex={-1} aria-label={L('Suivant', 'Next')} className="flex flex-1 flex-col items-center justify-center py-4 text-center">
          <Wash zone={x.zone} size={230} /><span className="mt-4 block text-[2rem] font-bold leading-tight">{x.t[i]}</span>
          {x.n && <span className="mt-2 block rounded-full bg-[#7fd3ea]/15 px-4 py-1.5 text-[1.0625rem] font-semibold text-[#7fd3ea]">{x.n === 1 ? L('Une fois', 'Once') : L(`${x.n} fois`, `${x.n} times`)}</span>}
          <span className="mt-3 block max-w-[20rem] text-[1.125rem] leading-snug text-cream/90">{x.d[i]}</span>
          {x.must && <span className="mt-3 flex items-center gap-2 text-[.875rem] text-mute"><BookOpen size={15} aria-hidden />{L('Cité dans le Coran, 5:6', 'Named in the Quran, 5:6')}</span>}
        </button>
        <div className="flex items-center justify-between gap-4 rounded-[1.4rem] bg-card/80 px-4 py-3"><span className="leading-snug"><span className="block font-medium">{L('Mains mouillées ?', 'Wet hands?')}</span><span className="block text-[.875rem] text-mute">{L('Les étapes avancent toutes seules', 'Steps move on by themselves')}</span></span><Toggle on={auto} label={L('Avancer toute seule', 'Move on by itself')} onChange={setAuto} /></div>
        <div className="mt-3 flex items-center gap-3"><IconBtn icon={ChevronLeft} label={L('Revenir', 'Back')} onClick={() => go(-1)} /><Btn className="min-h-14 flex-1" onClick={() => go(1)}>{L('Suivant', 'Next')}</Btn></div>
      </div>
    </Sheet>
  );
}
