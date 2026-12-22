import { useState } from 'react';
import { Check, X } from 'lucide-react';
import { useStore, set } from '../lib/store.js';
import { PAYWALL, purchase } from '../lib/paywall.js';
import { addDays, civil, fmtCivil, phoneZone } from '../lib/tz.js';
import { now } from '../lib/clock.js';
import Noor from '../components/Noor.jsx';
import { Btn, IconBtn, Toggle, tick, useL } from '../components/ui.jsx';

export default function Paywall({ onDone }) {
  const { lang, name } = useStore(), L = useL(), [trial, setTrial] = useState(true), [plan, setPlan] = useState('weekly'), withTrial = trial && plan === 'weekly', n = name.trim();
  const end = fmtCivil(addDays(civil(now(), phoneZone()), PAYWALL.trialDays - 1), lang, { day: 'numeric', month: 'long' }), week = PAYWALL.weekly[lang], year = PAYWALL.yearly[lang];
  const buy = async () => { try { const r = await purchase(plan); if (r.ok && !r.simulated) set({ premium: true }); onDone(); } catch { /* achat annulé : on reste sur la page */ } };
  const Plan = ({ id, title, line }) => (
    <button type="button" role="radio" aria-checked={plan === id} onClick={() => { tick(); setPlan(id); }} className={`press w-full rounded-[1.6rem] border-2 px-5 py-4 text-left ${plan === id ? 'border-gold bg-gold/10' : 'border-line/60 bg-card/70'}`}><span className="block text-[1.0625rem] font-bold">{title}</span><span className="block text-mute">{line}</span></button>
  );
  return (
    <div className="night-bg safe-top safe-bottom scroll flex h-full flex-col px-6">
      <IconBtn icon={X} className="self-start !bg-transparent text-mute" label={L('Fermer', 'Close')} onClick={onDone} />
      <div className="flex flex-col items-center text-center"><Noor size={92} light={1} /><h1 className="mt-3 text-[1.6rem] font-bold leading-tight">{n ? L(`${n}, Noor t’accompagne chaque jour`, `${n}, Noor walks with you every day`) : L('Noor t’accompagne chaque jour', 'Noor walks with you every day')}</h1></div>
      <ul className="mt-5 flex flex-col gap-3">{[L('Tous les widgets et la Dynamic Island', 'Every widget and the Dynamic Island'), L('Tes proches dans tous les fuseaux', 'Your people in every time zone'), L('Ton parcours de 7 jours et les suivants', 'Your 7-day journey and the next ones')].map((t) => <li key={t} className="flex items-center gap-3 text-[1rem]"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-leaf text-night"><Check size={16} strokeWidth={3.5} aria-hidden /></span>{t}</li>)}</ul>
      <div className="mt-5 flex items-center justify-between gap-4 rounded-[1.6rem] bg-card/70 px-5 py-4"><span className="font-medium">{L('Je veux essayer gratuitement', 'I want to try it for free')}</span><Toggle on={trial} label={L('Essai gratuit', 'Free trial')} onChange={setTrial} /></div>
      <div role="radiogroup" aria-label={L('Formule', 'Plan')} className="mt-3 flex flex-col gap-3">
        <Plan id="weekly" title={trial ? L(`Essai gratuit de ${PAYWALL.trialDays} jours`, `${PAYWALL.trialDays}-day free trial`) : L('Accès à la semaine', 'Weekly access')} line={trial ? L(`Puis ${week} par semaine. Sans engagement.`, `Then ${week} per week. Cancel anytime.`) : L(`${week} par semaine`, `${week} per week`)} />
        <Plan id="yearly" title={L('Accès annuel', 'Yearly access')} line={L(`${year} par an`, `${year} per year`)} />
      </div>
      <p className="mt-4 min-h-6 shrink-0 text-center text-[.9375rem] font-semibold text-mute">{withTrial ? L(`Annule avant le ${end} pour ne rien payer`, `Cancel before ${end} to pay nothing`) : ''}</p>
      <div className="mt-auto flex shrink-0 flex-col pt-4"><Btn onClick={buy}>{withTrial ? L('Essayer gratuitement', 'Try for free') : L('Continuer', 'Continue')}</Btn>
        <div className="flex items-center justify-center gap-5 py-3 text-[.8125rem] text-mute"><span>{L('Conditions', 'Terms')}</span><span>{L('Confidentialité', 'Privacy')}</span><button type="button" className="min-h-11" onClick={onDone}>{L('Restaurer', 'Restore')}</button></div></div>
    </div>
  );
}
