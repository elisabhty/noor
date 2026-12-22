import { useId, useMemo } from 'react';
import { addDays, civil, instant } from '../lib/tz.js';
import { dayTimes } from '../lib/prayer.js';
import { moonAt, skyCss, sunAt } from '../lib/sun.js';

// Des étoiles bien réparties, sans alignement ; plus discrètes en haut à gauche, derrière le texte.
const STARS = Array.from({ length: 38 }, (_, i) => { const x = (0.5 + i * 0.7548776662) % 1, y = (0.5 + i * 0.569840291) % 1, calm = x < 0.6 && y > 0.04; return { x: x * 390, y: 8 + y * 150, r: (0.6 + ((i * 7) % 5) / 6) * (calm ? 0.55 : 1), o: (0.35 + (i % 4) / 7) * (calm ? 0.6 : 1), d: (i % 7) * 0.5 }; });

export const skyOf = (place, date) => skyCss(sunAt(date, place.lat, place.lng).alt);

// La lune du soir, avec sa vraie phase. Elle n'apparaît que si elle est levée.
function Moon({ place, date, dark, x, y }) {
  const m = moonAt(date, place.lat, place.lng); if (m.alt < 2 || dark < 0.25 || m.lit < 0.03) return null;
  const r = 13, k = 1 - 2 * m.lit, side = m.waxing === place.lat >= 0 ? 1 : 0; // côté éclairé, inversé dans l'hémisphère sud
  const d = `M0 ${-r}A${r} ${r} 0 0 ${side} 0 ${r}A${Math.abs(k) * r} ${r} 0 0 ${(k > 0) === (side === 1) ? 0 : 1} 0 ${-r}`;
  return <g transform={`translate(${x} ${y - Math.min(60, m.alt) * 0.95})`} opacity={Math.min(1, dark * 1.2)}><circle r={r + 9} fill="#f7f0e0" opacity=".07" /><circle r={r} fill="#f7f0e0" opacity=".10" /><path d={d} fill="#f7f0e0" /></g>;
}

// Le ciel tel qu'il est maintenant au-dessus du lieu, et la course du soleil de minuit à minuit.
export default function Sky({ place, date, madhab, height = 132, className = '' }) {
  const W = 390, H = height, id = useId();
  const day = civil(date, place.tz), key = `${place.id}${place.lat}${day.y}-${day.m}-${day.d}${madhab}`;
  const arc = useMemo(() => {
    const t0 = +instant({ y: day.y, m: day.m, d: day.d }, place.tz), t1 = +instant(addDays(day, 1), place.tz), pts = [];
    for (let i = 0; i <= 96; i++) { const t = t0 + ((t1 - t0) * i) / 96; pts.push([(i / 96) * W, sunAt(new Date(t), place.lat, place.lng).alt]); }
    const top = Math.max(34, ...pts.map((p) => p[1])), k = (H * 0.62) / top, horizon = H * 0.72;
    const y = (alt) => (alt >= 0 ? horizon - alt * k : horizon + Math.min(H * 0.24, -alt * k * 0.42));
    const line = pts.map(([x, a], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y(a).toFixed(1)}`).join('');
    const marks = dayTimes(place, day, madhab).map((t, i) => ({ i, x: ((t - t0) / (t1 - t0)) * W, y: y(sunAt(t, place.lat, place.lng).alt) })).filter((m) => m.i !== 1);
    return { t0, t1, horizon, line, marks, y };
  }, [key, H]); // eslint-disable-line
  const alt = sunAt(date, place.lat, place.lng).alt, x = ((date - arc.t0) / (arc.t1 - arc.t0)) * W, sy = arc.y(alt), up = alt > -0.8;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={`block w-full ${className}`} aria-hidden>
      <defs>
        <radialGradient id={`sun${id}`}><stop offset="0" stopColor="#fff3cf" /><stop offset=".35" stopColor="#ffd778" stopOpacity=".95" /><stop offset="1" stopColor="#f4bd50" stopOpacity="0" /></radialGradient>
        <clipPath id={`above${id}`}><rect x="0" y="-50" width={W} height={arc.horizon + 50} /></clipPath>
        <clipPath id={`below${id}`}><rect x="0" y={arc.horizon} width={W} height={H} /></clipPath>
        <clipPath id={`past${id}`}><rect x="0" y="-50" width={x} height={H + 100} /></clipPath>
      </defs>
      <line x1="0" x2={W} y1={arc.horizon} y2={arc.horizon} stroke="#f7f0e0" strokeOpacity=".22" />
      <path d={arc.line} fill="none" stroke="#f7f0e0" strokeOpacity=".4" strokeWidth="2" clipPath={`url(#above${id})`} />
      <path d={arc.line} fill="none" stroke="#f7f0e0" strokeOpacity=".22" strokeWidth="2" strokeDasharray="2 6" strokeLinecap="round" clipPath={`url(#below${id})`} />
      <g clipPath={`url(#past${id})`}><path d={arc.line} fill="none" stroke="#f4bd50" strokeWidth="2.5" clipPath={`url(#above${id})`} /></g>
      {arc.marks.map((m) => <circle key={m.i} cx={m.x} cy={m.y} r="3.6" fill={m.x <= x ? '#f4bd50' : '#f7f0e0'} stroke="#0b1f1e" strokeOpacity=".35" />)}
      {up ? <><circle cx={x} cy={sy} r="30" fill={`url(#sun${id})`} /><circle cx={x} cy={sy} r="7.5" fill="#fff0c2" /></> : <><circle cx={x} cy={sy} r="10" fill="#f7f0e0" opacity=".12" /><circle cx={x} cy={sy} r="4.5" fill="#cfe0dc" /></>}
    </svg>
  );
}

// `inset` : sur les écrans qui commencent sous l'heure de l'iPhone, la lune descend d'autant pour ne rien recouvrir.
export function Night({ place, date, moon = [350, 150], inset }) {
  const alt = sunAt(date, place.lat, place.lng).alt, dark = Math.max(0, Math.min(1, (-alt - 3) / 9));
  if (!dark) return null;
  return (<>
    <svg viewBox="0 0 390 220" className="pointer-events-none absolute inset-x-0 top-0 w-full" aria-hidden style={{ opacity: dark }}>
      {STARS.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#f7f0e0" className={i % 3 ? '' : 'star'} style={{ animationDelay: `${s.d}s` }} opacity={s.o} />)}
    </svg>
    <svg viewBox="0 0 390 220" className="pointer-events-none absolute inset-x-0 w-full" aria-hidden style={{ opacity: dark, top: inset ? 'calc(max(env(safe-area-inset-top), 16px) - 16px)' : 0 }}><Moon place={place} date={date} dark={dark} x={moon[0]} y={moon[1]} /></svg>
  </>);
}
