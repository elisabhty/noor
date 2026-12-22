import { useMemo, useRef } from 'react';
import { ImpactStyle } from '@capacitor/haptics';
import { useStore } from '../lib/store.js';
import { fiveOf } from '../lib/prayer.js';
import { skyAt, sunAt } from '../lib/sun.js';
import { addDays, civil, daysBetween, diff, diffLabel, fmtDate, fmtTime } from '../lib/tz.js';
import { tick, useL } from './ui.jsx';

const HOUR = 3600000, SPAN = 25 * HOUR, SNAP = 5 * 60000;

// Une bande de 25 heures par lieu, aux couleurs réelles de son ciel. On fait glisser le doigt, toutes les heures suivent.
export default function Ruler({ places, base, value, onChange, windows = {} }) {
  const s = useStore(), { lang } = s, L = useL(), box = useRef(null), last = useRef(0), start = Math.floor(base / HOUR) * HOUR - HOUR;
  const rows = useMemo(() => places.map((p) => {
    const stops = Array.from({ length: 26 }, (_, i) => skyAt(sunAt(new Date(start + i * HOUR), p.lat, p.lng).alt)[1]);
    const c = civil(start, p.tz), marks = [-1, 0, 1].flatMap((i) => fiveOf(p, addDays(c, i), s.madhab)).filter((x) => x.at > start && x.at < start + SPAN);
    return { p, bg: `linear-gradient(90deg, ${stops.map((x, i) => `${x} ${(i / 25) * 100}%`).join(', ')})`, marks: marks.map((m) => ((m.at - start) / SPAN) * 100) };
  }), [places, start, s.madhab]);
  const set = (x) => {
    const r = box.current.getBoundingClientRect(), t = start + Math.max(0, Math.min(1, (x - r.left) / r.width)) * SPAN, v = Math.abs(t - base) < 8 * 60000 ? +base : Math.round(t / SNAP) * SNAP;
    if (Math.floor(v / HOUR) !== last.current) { last.current = Math.floor(v / HOUR); tick(ImpactStyle.Light); }
    onChange(v);
  };
  const at = ((value - start) / SPAN) * 100, me = places[0];
  return (
    <div className="flex flex-col gap-3">
      {rows.map(({ p, bg, marks }, i) => {
        const w = windows[p.id], move = daysBetween(civil(value, me.tz), civil(value, p.tz));
        return (
          <div key={p.id}>
            <div className="mb-1 flex items-baseline justify-between gap-3">
              <span className="min-w-0 font-semibold leading-snug">{p.label || p[lang]}{p.label && <span className="font-normal text-mute"> · {p[lang]}</span>}{i > 0 && <span className="font-normal text-mute"> · {diffLabel(diff(p.tz, me.tz, new Date(value)), lang)}</span>}</span>
              <span className="shrink-0 text-[1.25rem] font-bold tabular-nums">{fmtTime(value, p.tz, lang)}{move !== 0 && <span className="ml-1 text-[.75rem] font-semibold text-mute">{move > 0 ? L('demain', 'tomorrow') : L('hier', 'yesterday')}</span>}</span>
            </div>
            <div ref={i === 0 ? box : undefined} className="relative h-9 touch-none overflow-hidden rounded-xl" style={{ background: bg }}
              onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); set(e.clientX); }} onPointerMove={(e) => { if (e.buttons || e.pointerType === 'touch') set(e.clientX); }}>
              {marks.map((x) => <span key={x} className="absolute bottom-1.5 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-cream/90" style={{ left: `${x}%` }} />)}
              {w?.map((r) => { const l = Math.max(0, r.start - start), e = Math.min(SPAN, r.end - start); return e > l && <span key={r.start} className="absolute top-0 h-[5px] rounded-b-full bg-leaf" style={{ left: `${(l / SPAN) * 100}%`, width: `${((e - l) / SPAN) * 100}%` }} />; })}
              <span className="absolute inset-y-0 w-[3px] -translate-x-1/2 rounded-full bg-gold shadow-[0_0_10px_rgba(244,189,80,.8)]" style={{ left: `${at}%` }} />
            </div>
          </div>
        );
      })}
      <input type="range" className="sr-only" min={start} max={start + SPAN} step={SNAP} value={value} onChange={(e) => onChange(+e.target.value)} aria-label={L('Choisir une heure', 'Choose a time')}
        aria-valuetext={places.map((p) => `${p.label || p[lang]} ${fmtTime(value, p.tz, lang)}`).join(', ')} />
      <div className="flex justify-between px-0.5 text-[.75rem] text-mute" aria-hidden>{[0, 6, 12, 18, 24].map((h) => <span key={h}>{fmtTime(start + h * HOUR, me.tz, lang)}</span>)}</div>
    </div>
  );
}
export const when = (v, base, tz, lang) => (Math.abs(v - base) < 60000 ? (lang === 'fr' ? 'Maintenant' : 'Now') : `${fmtDate(v, tz, lang, { weekday: 'long' })} ${fmtTime(v, tz, lang)}`);
