import { useState } from 'react';
import { ImpactStyle } from '@capacitor/haptics';
import { RotateCcw } from 'lucide-react';
import { useStore, countDhikr, finish, hereOf, setDhikr, today } from '../lib/store.js';
import { DHIKR, fresh } from '../lib/dhikr.js';
import { stateAt } from '../lib/prayer.js';
import { refText } from '../lib/moments.js';
import { keyOf, civil } from '../lib/tz.js';
import { now } from '../lib/clock.js';
import Noor from '../components/Noor.jsx';
import { Btn, success, tick, useL } from '../components/ui.jsx';

const R = 118, C = 2 * Math.PI * R;

export default function Dhikr() {
  const s = useStore(), { lang } = s, L = useL(), st = fresh(s.dhikr, today(s)), item = DHIKR[st.idx], [bump, setBump] = useState(0), full = st.seq ? st.finished : st.count >= item.target;
  const count = () => {
    const { next, ended } = countDhikr(); setBump((b) => b + 1);
    if (ended) { success(); const h = hereOf(s); if (h) { const p = stateAt(h, now(), s.madhab).prev; finish('tasbih', `${keyOf(civil(p.at, h.tz))}:${p.key}`); } }
    else if (next.seq ? next.count === 0 : next.count === DHIKR[next.idx].target) success(); else tick(ImpactStyle.Medium);
  };
  // L'enchaînement se lit comme un anneau en trois parts : 33, 33, 34.
  const parts = st.seq ? [0, 1, 2].map((i) => (st.finished || i < st.idx ? 1 : i === st.idx ? st.count / DHIKR[i].target : 0)) : [Math.min(1, st.count / item.target)], gap = st.seq ? 0.02 : 0, len = 1 / parts.length - gap;
  const Chip = ({ on, children, onClick }) => <button type="button" aria-pressed={on} onClick={() => { tick(); onClick(); }} className={`min-h-11 shrink-0 rounded-full px-4 font-semibold ${on ? 'bg-gold text-night' : 'bg-card/80 text-mute'}`}>{children}</button>;
  return (
    <div className="safe-top flex min-h-full flex-col items-center">
      <h1 className="self-start pt-3 text-[1.9rem] font-bold leading-tight">Dhikr</h1>
      <div className="scroll -mx-5 mt-3 flex w-screen gap-2 overflow-x-auto px-5 pb-1">
        <Chip on={st.seq} onClick={() => setDhikr({ seq: true, idx: 0, count: 0, finished: false })}>{L('Après la prière', 'After prayer')}</Chip>
        {DHIKR.map((x, i) => <Chip key={x.tr} on={!st.seq && i === st.idx} onClick={() => setDhikr({ seq: false, idx: i, count: 0, finished: false })}>{x.tr}</Chip>)}
      </div>
      <p className="ar mt-5 text-center text-[2.3rem]" lang="ar">{item.ar}</p>
      <p className="mt-1 text-center text-mute">{st.seq && <span className="font-semibold text-cream">{item.tr}. </span>}{item[lang]}</p>
      <button type="button" onClick={count} aria-label={L(`${item.tr}, ${st.count} sur ${item.target}. Toucher pour compter`, `${item.tr}, ${st.count} of ${item.target}. Tap to count`)} className="press relative mt-5 flex aspect-square w-full max-w-[18.5rem] items-center justify-center rounded-full">
        <svg viewBox="0 0 270 270" className="absolute inset-0 -rotate-90" aria-hidden>
          <circle cx="135" cy="135" r={R - 7} fill="rgba(22,54,52,.8)" />
          {parts.map((p, i) => <g key={i} transform={`rotate(${(i * 360) / parts.length} 135 135)`} fill="none" strokeWidth="14" strokeLinecap={st.seq ? 'round' : 'round'}>
            <circle cx="135" cy="135" r={R} stroke="#24504c" strokeDasharray={`${C * (len - (st.seq ? 0.02 : 0))} ${C}`} />
            {p > 0 && <circle cx="135" cy="135" r={R} stroke={full ? '#58cbaa' : '#f4bd50'} strokeDasharray={`${Math.max(0.001, C * (len - (st.seq ? 0.02 : 0)) * p)} ${C}`} style={{ transition: 'stroke-dasharray .2s ease' }} />}</g>)}
        </svg>
        <span key={bump} className="pop relative flex flex-col items-center"><Noor size={62} mood={full ? 'wow' : 'calm'} light={full ? 1 : 0.4 + parts.reduce((a, b) => a + b, 0) / parts.length / 2} still />
          <span className="text-[4rem] font-bold leading-none tabular-nums">{st.finished ? 100 : st.count}</span><span className="mt-1 text-mute">{st.finished ? L('sur 100', 'of 100') : L(`sur ${item.target}`, `of ${item.target}`)}</span></span>
      </button>
      <p className={`mt-4 text-center font-semibold ${full ? 'text-leaf' : 'text-mute'}`} aria-live="polite">{full ? L('C’est fait. Qu’Allah accepte.', 'Done. May Allah accept.') : L('Touche pour compter', 'Tap to count')}</p>
      {st.seq && <p className="mt-1 text-[.8125rem] text-mute">{refText('m596', lang)}</p>}
      <div className="mt-3 flex items-center gap-4 pb-4 text-mute"><Btn small kind="soft" onClick={() => setDhikr({ count: 0, idx: st.seq ? 0 : st.idx, finished: false })}><RotateCcw size={16} aria-hidden />{L('Remettre à zéro', 'Reset')}</Btn><span className="tabular-nums">{L(`${st.total.toLocaleString('fr-FR')} au total`, `${st.total.toLocaleString('en-US')} in total`)}</span></div>
    </div>
  );
}
