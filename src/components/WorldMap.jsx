import { useEffect, useMemo, useRef, useState } from 'react';
import land from '../data/land.json';
import { useStore, hereOf } from '../lib/store.js';
import { citiesReady, loadCities, searchCities } from '../lib/cities.js';
import { subsolar } from '../lib/sun.js';
import { FIVE, fiveOf } from '../lib/prayer.js';
import { civil, keyOf } from '../lib/tz.js';
import { useL } from './ui.jsx';

const TOP = 76, BOTTOM = -56, STRETCH = 1.28; // carte équirectangulaire, latitudes étirées pour garder des formes naturelles
export const RATIO = ((TOP - BOTTOM) * STRETCH) / 360;
export const project = (lat, lng) => [((lng + 180) / 360) * 100, ((TOP - lat) / (TOP - BOTTOM)) * 100];

let path = null;
function landPath() { if (!path) { path = new Path2D(); for (const r of land) { for (let i = 0; i < r.length; i += 2) path[i ? 'lineTo' : 'moveTo'](r[i], r[i + 1]); path.closePath(); } } return path; }

// La nuit, le crépuscule et le jour, calculés point par point.
function shade(ctx, W, H, date) {
  const w = 160, h = Math.round(w * RATIO), off = shade.c || (shade.c = document.createElement('canvas')); off.width = w; off.height = h;
  const o = off.getContext('2d'), img = o.createImageData(w, h), s = subsolar(date), R = Math.PI / 180, sd = Math.sin(s.lat * R), cd = Math.cos(s.lat * R);
  for (let y = 0; y < h; y++) {
    const lat = (TOP - ((y + 0.5) / h) * (TOP - BOTTOM)) * R, a = Math.sin(lat) * sd, b = Math.cos(lat) * cd;
    for (let x = 0; x < w; x++) {
      const lng = ((x + 0.5) / w) * 360 - 180, H0 = ((lng - s.lng + 540) % 360) - 180, alt = Math.asin(a + b * Math.cos(H0 * R)) / R, i = (y * w + x) * 4;
      const night = Math.max(0, Math.min(1, (2 - alt) / 20)), glow = Math.exp(-(((alt + 1) / 5) ** 2)) * (H0 > 0 ? 0.55 : 0.32);
      // nuit bleu profond, plus une lueur chaude au bord : couchant à l'est du soleil, aube à l'ouest
      img.data[i] = 5 + 235 * glow; img.data[i + 1] = 14 + 140 * glow; img.data[i + 2] = 22 + 50 * glow; img.data[i + 3] = 255 * Math.min(0.86, night * 0.78 + glow * 0.5);
    }
  }
  o.putImageData(img, 0, 0); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(off, 0, 0, W, H);
}

export default function WorldMap({ date, places = [], route, calls = [], labels = true, className = '' }) {
  const ref = useRef(null), { lang } = useStore();
  useEffect(() => {
    const c = ref.current, dpr = Math.min(3, devicePixelRatio || 1), W = c.clientWidth || 390, H = W * RATIO; c.width = W * dpr; c.height = H * dpr;
    const ctx = c.getContext('2d'); ctx.scale(dpr, dpr);
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#15535f'); g.addColorStop(1, '#12464f'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.scale(W / 3600, H / ((TOP - BOTTOM) * 10)); ctx.translate(0, -(90 - TOP) * 10); ctx.fillStyle = '#5fae95'; ctx.fill(landPath()); ctx.restore();
    shade(ctx, W, H, date);
    if (route) { ctx.strokeStyle = '#f4bd50'; ctx.lineWidth = 2; ctx.setLineDash([1, 5]); ctx.lineCap = 'round'; ctx.beginPath(); let px = null; for (const p of route) { const [x, y] = project(p.lat, p.lng); if (px !== null && Math.abs(x - px) < 50) ctx.lineTo((x * W) / 100, (y * H) / 100); else ctx.moveTo((x * W) / 100, (y * H) / 100); px = x; } ctx.stroke(); }
  }, [date, route]);
  return (
    <div className={`relative overflow-hidden ${className}`} style={{ aspectRatio: `${1 / RATIO}` }}>
      <canvas ref={ref} className="absolute inset-0 h-full w-full" aria-hidden />
      <svg viewBox={`0 0 100 ${100 * RATIO}`} className="absolute inset-0 h-full w-full" aria-hidden>
        {calls.map((c) => { const [x, y] = project(c.lat, c.lng); return <g key={`${c.fr}${c.key}`} transform={`translate(${x} ${y * RATIO})`}><circle r="1.1" fill="none" stroke="#f4bd50" strokeWidth=".3" className="echo" style={{ animationDelay: `${(x % 7) / 4}s` }} /><circle r=".55" fill="#ffe3a3" /></g>; })}
        {places.map((p) => { const [x, y] = project(p.lat, p.lng); return <g key={p.id || p.fr} transform={`translate(${x} ${y * RATIO})`}><circle r="1.5" fill="#0b1f1e" /><circle r="1.05" fill={p.main ? '#f4bd50' : '#f7f0e0'} /></g>; })}
      </svg>
      {labels && places.map((p) => { const [x, y] = project(p.lat, p.lng); return <span key={p.id || p.fr} className="absolute -translate-x-1/2 whitespace-nowrap rounded-full bg-night/75 px-2 py-0.5 text-[.6875rem] font-semibold" style={{ left: `${Math.max(10, Math.min(90, x))}%`, top: `calc(${y}% ${y > 70 || p.up ? '- 1.6rem' : '+ .45rem'})` }}>{p.label || p[lang]}</span>; })}
    </div>
  );
}

// Les villes où une prière commence en ce moment même, parmi les plus peuplées du monde musulman et tes lieux.
const FIRST = new Set('MA DZ TN LY EG SD SA YE OM AE QA BH KW IQ IR JO PS SY LB TR AZ AF PK BD ID MY BN KZ UZ TM KG TJ SN ML MR NE NG GN CI BF GM SL TD DJ SO KM BA AL XK'.split(' '));
let big = null; const byDay = new Map();
export function useAdhanNow(date) {
  const s = useStore(), [ready, setReady] = useState(citiesReady());
  useEffect(() => { loadCities().then((l) => { big ||= [...l.filter((c, i) => i < 5200 && FIRST.has(c.cc)).slice(0, 420), ...l.filter((c, i) => i < 900 && !FIRST.has(c.cc)).slice(0, 160)]; setReady(true); }).catch(() => {}); }, []);
  return useMemo(() => {
    if (!ready || !big) return [];
    const out = [];
    for (const c of [...s.places, ...big]) {
      const d = civil(date, c.tz), k = `${c.lat}${c.lng}${keyOf(d)}`; let five = byDay.get(k);
      if (!five) { five = fiveOf(c, d, s.madhab); if (byDay.size > 3000) byDay.clear(); byDay.set(k, five); }
      const p = five.find((x) => date - x.at >= -30000 && date - x.at < 240000); if (p) out.push({ ...c, key: p.key });
    }
    return out;
  }, [date, ready, s.places, s.madhab]);
}
export function AdhanLine({ calls }) {
  const { lang } = useStore(), L = useL();
  const names = { fr: { fajr: 'Fajr', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Icha' }, en: { fajr: 'Fajr', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha' } };
  const parts = FIVE.map((k) => [k, calls.filter((c) => c.key === k).slice(0, 2)]).filter(([, l]) => l.length).slice(0, 3);
  if (!parts.length) return null;
  return <p className="text-[.9375rem] leading-snug text-cream/90"><span className="font-semibold text-gold">{L('L’adhan résonne', 'The adhan is sounding')}</span> {parts.map(([k, l], i) => `${i ? (i === parts.length - 1 ? L(' et ', ' and ') : ', ') : ''}${L('pour', 'for')} ${names[lang][k]} ${L('à', 'in')} ${l.map((c) => c.label || c[lang]).join(L(' et ', ' and '))}`).join('')}.</p>;
}
export const mapPlaces = (s) => { const h = hereOf(s); return s.places.map((p) => ({ ...p, main: p === h })); };
export { searchCities };
