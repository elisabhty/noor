import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { Check, ChevronRight, X } from 'lucide-react';
import { useStore } from '../lib/store.js';

export const tick = (style = ImpactStyle.Light) => Haptics.impact({ style }).catch(() => {});
export const success = () => Haptics.notification({ type: NotificationType.Success }).catch(() => {});

// Textes dans les deux langues, côte à côte : L('Bonjour', 'Hello').
// En français, l'espace avant ? ! : ; et dans les guillemets est insécable.
const nb = (s) => (typeof s === 'string' ? s.replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0') : s);
const say = { fr: (fr) => nb(fr), en: (_, en) => en };
export const useL = () => say[useStore().lang] || say.fr;

export const Card = ({ as: As = 'div', className = '', children, ...p }) => (
  <As className={`rounded-[1.6rem] bg-card/80 p-5 text-left ${As === 'button' ? 'press block w-full' : ''} ${className}`} {...p}>{children}</As>
);

const KIND = { gold: 'bg-gold text-night', soft: 'bg-line/70 text-cream', leaf: 'bg-leaf text-night', ghost: 'text-mute', line: 'border border-line text-cream' };
export const Btn = ({ kind = 'gold', small, className = '', children, onClick, ...p }) => (
  <button type="button" onClick={(e) => { tick(); onClick?.(e); }}
    className={`press inline-flex min-h-11 items-center justify-center gap-2 rounded-full font-semibold disabled:opacity-40 ${small ? 'px-4 text-[.9rem]' : 'px-5 py-3 text-[1rem]'} ${KIND[kind]} ${className}`} {...p}>{children}</button>
);
export const IconBtn = ({ label, icon: I, on, size = 20, className = '', onClick, ...p }) => (
  <button type="button" aria-label={label} onClick={(e) => { tick(); onClick?.(e); }}
    className={`press flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${on ? 'bg-gold text-night' : 'bg-line/50 text-cream'} ${className}`} {...p}><I size={size} strokeWidth={2} fill={on === true ? 'currentColor' : 'none'} aria-hidden /></button>
);

export const Seg = ({ value, onChange, options, label }) => (
  <div role="radiogroup" aria-label={label} className="flex rounded-full bg-night/60 p-1">
    {options.map(([v, text]) => (
      <button key={v} type="button" role="radio" aria-checked={value === v} onClick={() => { tick(); onChange(v); }}
        className={`min-h-9 min-w-0 flex-1 rounded-full px-2 text-[min(.875rem,4.4vw)] font-semibold transition-colors ${value === v ? 'bg-gold text-night' : 'text-mute'}`}>{text}</button>
    ))}
  </div>
);
export const Toggle = ({ on, onChange, label }) => (
  <button type="button" onClick={() => { tick(); onChange(!on); }} role="switch" aria-checked={!!on} aria-label={label}
    className={`h-8 w-[52px] shrink-0 rounded-full p-1 transition-colors ${on ? 'bg-leaf' : 'bg-line'}`}>
    <span className={`block h-6 w-6 rounded-full bg-cream transition-transform ${on ? 'translate-x-[20px]' : ''}`} />
  </button>
);

// Listes groupées, comme dans Réglages.
export const Group = ({ title, foot, children, level: H = 'h3' }) => (
  <section>
    {title && <H className="mb-2 px-1 text-[.875rem] font-semibold text-mute">{title}</H>}
    <div className="divide-y divide-line/40 overflow-hidden rounded-[1.4rem] bg-card/80">{children}</div>
    {foot && <p className="mt-2 px-1 text-[.8125rem] leading-snug text-mute">{foot}</p>}
  </section>
);
export const Row = ({ icon: I, title, sub, value, onClick, right, danger, tint = 'text-gold' }) => {
  const body = (<>
    {I && <I size={20} className={`shrink-0 ${danger ? 'text-ember' : tint}`} aria-hidden />}
    <span className="min-w-0 flex-1"><span className={`block font-medium ${danger ? 'text-ember' : ''}`}>{title}</span>{sub && <span className="block text-[.875rem] leading-snug text-mute">{sub}</span>}</span>
    {value !== undefined && <span className="shrink-0 text-mute">{value}</span>}
    {right}{onClick && !right && <ChevronRight size={18} className="shrink-0 text-mute" aria-hidden />}
  </>);
  const cls = 'flex min-h-[3.4rem] w-full items-center gap-3 px-4 py-3 text-left';
  return onClick ? <button type="button" onClick={() => { tick(); onClick(); }} className={`${cls} active:bg-line/40`}>{body}</button> : <div className={cls}>{body}</div>;
};
export const Pick = ({ on, title, sub, onClick, icon: I }) => (
  <button type="button" role="radio" aria-checked={on} onClick={() => { tick(); onClick(); }} className="flex min-h-[3.4rem] w-full items-center gap-3 px-4 py-3 text-left active:bg-line/40">
    {I && <I size={20} className={on ? 'text-gold' : 'text-mute'} aria-hidden />}
    <span className="flex-1"><span className={`block font-medium ${on ? 'text-gold' : ''}`}>{title}</span>{sub && <span className="block text-[.875rem] leading-snug text-mute">{sub}</span>}</span>
    {on && <Check size={20} className="text-gold" aria-hidden />}
  </button>
);

// Ligne de choix des questionnaires (simple ou multiple).
export const Option = ({ on, icon: I, children, onClick }) => (
  <button type="button" aria-pressed={on} onClick={() => { tick(); onClick(); }}
    className={`press flex w-full items-center gap-3 rounded-[1.6rem] border px-5 py-4 text-left text-[1rem] font-medium ${on ? 'border-gold bg-gold/15' : 'border-line/60 bg-card/70'}`}>
    {I && <I size={22} className={on ? 'text-gold' : 'text-mute'} aria-hidden />}
    <span className="flex-1">{children}</span>
    <span className={`flex h-6 w-6 items-center justify-center rounded-full border-2 ${on ? 'border-gold bg-gold text-night' : 'border-line'}`}>{on && <Check size={14} strokeWidth={3.5} aria-hidden />}</span>
  </button>
);

// Feuille qui monte du bas : une tâche, une sortie. On ferme par la croix, en tirant vers le bas, ou à côté.
export function Sheet({ title, sub, onClose, children, tall, plain, header }) {
  const L = useL(), head = useRef(null), box = useRef(null), before = useRef(document.activeElement), [dy, setDy] = useState(0), start = useRef(null);
  // Tout ce qui est derrière la feuille sort du parcours de VoiceOver et du clavier tant qu'elle est ouverte.
  useLayoutEffect(() => {
    const behind = [...document.body.children].filter((x) => x !== box.current && !x.inert && x.tagName !== 'SCRIPT');
    behind.forEach((x) => { x.inert = true; });
    return () => behind.forEach((x) => { x.inert = false; });
  }, []);
  useEffect(() => {
    const el = before.current; head.current?.focus({ preventScroll: true });
    const key = (e) => { if (e.key === 'Escape') onClose(); };
    addEventListener('keydown', key);
    return () => { removeEventListener('keydown', key); el?.focus?.({ preventScroll: true }); };
  }, []); // eslint-disable-line
  const down = (e) => { if (e.target.closest('button,a,input')) return; start.current = e.clientY; e.currentTarget.setPointerCapture(e.pointerId); };
  const move = (e) => { if (start.current !== null) setDy(Math.max(0, e.clientY - start.current)); };
  const end = () => { if (start.current === null) return; start.current = null; if (dy > 90) onClose(); else setDy(0); };
  return createPortal(
    <div ref={box} className="fixed inset-0 z-30 flex items-end justify-center" role="dialog" aria-modal="true" aria-label={title}>
      <div className="fade absolute inset-0 bg-black/55" onClick={onClose} aria-hidden />
      <div className={`sheet relative flex w-full max-w-[34rem] flex-col overflow-hidden rounded-t-[2rem] bg-deep shadow-2xl ${tall ? 'h-[94%]' : 'max-h-[92%]'}`} style={dy ? { transform: `translateY(${dy}px)`, animation: 'none' } : undefined}>
        <div onPointerDown={down} onPointerMove={move} onPointerUp={end} onPointerCancel={end} className={`relative shrink-0 touch-none ${header ? '' : 'px-5 pt-2'}`}>
          {header || <div className="mx-auto mb-2 h-1.5 w-10 rounded-full bg-line" />}
          {!header && <div className="flex items-start justify-between gap-3 pb-3">
            <div className="min-w-0 pt-1"><h2 ref={head} tabIndex={-1} className="text-[1.45rem] font-bold leading-tight">{title}</h2>{sub && <p className="mt-0.5 text-[.9375rem] leading-snug text-mute">{sub}</p>}</div>
            <IconBtn icon={X} label={L('Fermer', 'Close')} onClick={onClose} />
          </div>}
          {header && <h2 ref={head} tabIndex={-1} className="sr-only">{title}</h2>}
        </div>
        <div className={`scroll safe-bottom flex-1 ${plain ? '' : 'px-5 pt-1'}`}>{children}</div>
      </div>
    </div>, document.body);
}
export const Label = ({ children, className = 'text-gold' }) => <p className={`text-[.8125rem] font-semibold ${className}`}>{children}</p>;
