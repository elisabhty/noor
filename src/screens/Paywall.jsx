import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, X } from 'lucide-react';
import { useStore, set } from '../lib/store.js';
import { PAYWALL, purchase } from '../lib/paywall.js';
import { addDays, civil, fmtCivil, phoneZone } from '../lib/tz.js';
import { now } from '../lib/clock.js';
import Noor from '../components/Noor.jsx';
import { Btn, IconBtn, tick, useL } from '../components/ui.jsx';

// La page Noor+. Elle dit d'abord ce qui reste gratuit : on paie pour ses proches et pour aller plus loin, jamais pour prier.
export default function Paywall({ onDone }) {
  const { lang } = useStore(), L = useL(), [plan, setPlan] = useState('yearly'), yearly = plan === 'yearly';
  const end = fmtCivil(addDays(civil(now(), phoneZone()), PAYWALL.trialDays - 1), lang, { day: 'numeric', month: 'long' }), year = PAYWALL.yearly[lang], life = PAYWALL.lifetime[lang];
  const buy = async () => { try { const r = await purchase(plan); if (r.ok && !r.simulated) set({ premium: true }); onDone(); } catch { /* achat annulé : on reste sur la page */ } };
  const plusList = [[L('Tous tes proches', 'All your people'), L('Leur heure, et quand les appeler', 'Their time, and when to call')], [L('Tous les mots de ta prière', 'Every word of your prayer'), L('Un par prière, jusqu’à tout comprendre', 'One per prayer, until you understand it all')], [L('Tous les parcours', 'Every journey'), L('Sept jours choisis pour ce que tu vis', 'Seven days chosen for what you live')]];
  const Plan = ({ id, title, line, price }) => (
    <button type="button" role="radio" aria-checked={plan === id} onClick={() => { tick(); setPlan(id); }} className={`press flex w-full items-center justify-between gap-3 rounded-[1.6rem] border-2 px-5 py-3.5 text-left ${plan === id ? 'border-gold bg-gold/10' : 'border-line/60 bg-card/70'}`}><span><span className="block text-[1.0625rem] font-bold">{title}</span><span className="block text-[.9375rem] text-mute">{line}</span></span><span className="shrink-0 text-right text-[1.0625rem] font-bold">{price}</span></button>
  );
  return (
    <div className="night-bg safe-top safe-bottom flex h-full flex-col px-6">
      <IconBtn icon={X} className="-ml-3 -mb-6 self-start !bg-transparent text-mute" label={L('Fermer', 'Close')} onClick={onDone} />
      <div className="scroll mx-auto flex w-full max-w-[34rem] flex-1 flex-col pb-3">
        <div className="flex flex-col items-center text-center"><Noor size={64} light={1} /><h1 className="mt-2 text-[1.55rem] font-bold leading-tight">{L('Prier reste gratuit. Toujours.', 'Praying stays free. Always.')}</h1><p className="mt-2 max-w-sm leading-snug text-mute">{L('Les heures, la qibla, le Coran, apprendre à prier : rien de tout ça ne se paie. Et pas de publicité.', 'Prayer times, qibla, the Quran, learning to pray: none of it costs anything. And no ads.')}</p></div>
        <h2 className="mt-4 text-[1.0625rem] font-bold text-gold">{L('Noor+ ajoute', 'Noor+ adds')}</h2>
        <ul className="mt-2 flex flex-col gap-3">{plusList.map(([t, d]) => <li key={t} className="flex items-start gap-3"><span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gold/20 text-gold"><Check size={15} strokeWidth={3} aria-hidden /></span><span><span className="block font-semibold leading-snug">{t}</span><span className="block text-[.9375rem] leading-snug text-mute">{d}</span></span></li>)}</ul>
        <div role="radiogroup" aria-label={L('Formule', 'Plan')} className="mt-5 flex flex-col gap-3">
          <Plan id="yearly" title={L('Un an', 'One year')} line={L(`Gratuit jusqu’au ${end}`, `Free until ${end}`)} price={year} />
          <Plan id="lifetime" title={L('Pour toujours', 'Forever')} line={L('Un seul paiement', 'One payment')} price={life} />
        </div>
      </div>
      <div className="mx-auto w-full max-w-[34rem]">
        <div className="flex shrink-0 flex-col pt-2"><Btn onClick={buy}>{yearly ? L('Essayer gratuitement', 'Try for free') : L('Continuer', 'Continue')}</Btn>
          <p className="mt-2 text-center text-[.875rem] text-mute">{yearly ? L(`Puis ${year} par an. Tu peux annuler avant.`, `Then ${year} a year. You can cancel before.`) : L(`${life}, une seule fois`, `${life}, just once`)}</p>
          <button type="button" onClick={() => { tick(); onDone(); }} className="min-h-11 font-semibold">{L('Continuer gratuitement', 'Continue for free')}</button>
          <div className="flex items-center justify-center gap-5 text-[.8125rem] text-mute"><span>{L('Conditions', 'Terms')}</span><span>{L('Confidentialité', 'Privacy')}</span><button type="button" className="min-h-11" onClick={onDone}>{L('Restaurer', 'Restore')}</button></div></div>
      </div>
    </div>
  );
}
// La même page, ouverte depuis l'app.
export const PlusSheet = ({ onClose }) => createPortal(<div role="dialog" aria-modal="true" aria-label="Noor+" className="sheet fixed inset-0 z-40"><Paywall onDone={onClose} /></div>, document.body);
