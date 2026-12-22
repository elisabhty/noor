import { useEffect, useRef, useState } from 'react';
import { ImpactStyle } from '@capacitor/haptics';
import { Compass } from 'lucide-react';
import { useStore, hereOf } from '../lib/store.js';
import { watchHeading } from '../lib/native.js';
import { compass } from '../lib/geo.js';
import { kaabaZenith, qibla, sunQibla } from '../lib/qibla.js';
import { sunAt } from '../lib/sun.js';
import { fmtDate, fmtTime } from '../lib/tz.js';
import useNow from '../lib/useNow.js';
import { Btn, Card, Sheet, tick, useL } from '../components/ui.jsx';

const turn = (a) => ((a + 540) % 360) - 180;
const pos = (deg, r) => [130 + r * Math.sin((deg * Math.PI) / 180), 130 - r * Math.cos((deg * Math.PI) / 180)];

export default function Qibla({ onClose }) {
  const s = useStore(), { lang } = s, L = useL(), now = useNow(20000), p = hereOf(s), q = qibla(p), sun = sunAt(now, p.lat, p.lng), up = sun.alt > 2;
  const [head, setHead] = useState(null), [none, setNone] = useState(false), stop = useRef(null), was = useRef(false), shown = useRef(0);
  const start = async () => { const f = await watchHeading((h) => setHead(h)); if (!f) setNone(true); stop.current = f; };
  useEffect(() => { if (!(typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission)) start(); return () => stop.current?.(); }, []); // eslint-disable-line
  const off = head ? turn(q.deg - head.deg) : null, ok = off !== null && Math.abs(off) < 4;
  useEffect(() => { if (ok && !was.current) tick(ImpactStyle.Heavy); was.current = ok; }, [ok]);
  if (head) { const d = turn(-head.deg - shown.current); shown.current += d; }
  const rot = head ? shown.current : 0, times = sunQibla(p, now).filter((x) => x.at > now), z = kaabaZenith(now, 370), rel = turn(q.deg - sun.az), side = rel > 0 ? L('la droite', 'the right') : L('la gauche', 'the left');
  const [kx, ky] = pos(q.deg, 92), [sx, sy] = pos(sun.az, 92);
  return (
    <Sheet tall title="Qibla" sub={L(`${p.fr}, à ${Math.round(q.km).toLocaleString('fr-FR')} km de la Kaaba`, `${p.en}, ${Math.round(q.km).toLocaleString('en-US')} km from the Kaaba`)} onClose={onClose}>
      <div className="flex flex-col items-center">
        <div className="relative w-full max-w-[19rem]">
          <span className={`absolute left-1/2 top-0 z-10 h-6 w-1 -translate-x-1/2 rounded-full ${ok ? 'bg-leaf' : 'bg-cream/70'}`} aria-hidden />
          <svg viewBox="0 0 260 260" className="w-full" aria-hidden style={{ transform: `rotate(${rot}deg)`, transition: head ? 'transform .18s linear' : undefined }}>
            <circle cx="130" cy="130" r="118" fill={ok ? 'rgba(88,203,170,.22)' : 'rgba(22,54,52,.9)'} />
            {Array.from({ length: 72 }, (_, i) => { const [a, b] = pos(i * 5, 116), [c, d] = pos(i * 5, i % 18 ? 109 : 104); return <line key={i} x1={a} y1={b} x2={c} y2={d} stroke="#f7f0e0" strokeOpacity={i % 18 ? 0.25 : 0.8} strokeWidth={i % 18 ? 1 : 2} />; })}
            {[[0, 'N'], [90, 'E'], [180, 'S'], [270, lang === 'fr' ? 'O' : 'W']].map(([d, t]) => { const [x, y] = pos(d, 64); return <text key={t} x={x} y={y} fill="#a5bfb9" fontSize="15" fontWeight="700" textAnchor="middle" dominantBaseline="central" transform={`rotate(${-rot} ${x} ${y})`}>{t}</text>; })}
            <line x1="130" y1="130" x2={kx} y2={ky} stroke="#f4bd50" strokeWidth="3" strokeLinecap="round" />
            {up && <g><circle cx={sx} cy={sy} r="17" fill="#f4bd50" opacity=".22" /><circle cx={sx} cy={sy} r="8" fill="#ffe3a3" /></g>}
            <g transform={`rotate(${-rot} ${kx} ${ky})`}><rect x={kx - 13} y={ky - 13} width="26" height="26" rx="5" fill="#0b1f1e" stroke="#f4bd50" strokeWidth="2" /><path d={`M${kx - 13} ${ky - 4}h26`} stroke="#f4bd50" strokeWidth="3" /></g>
            <circle cx="130" cy="130" r="5" fill="#f4bd50" />
          </svg>
        </div>
        <p className="mt-4 text-[2.2rem] font-bold tabular-nums" aria-live="polite">{ok ? L('Tu y es', 'You’re facing it') : off !== null ? `${Math.abs(Math.round(off))}° ${off > 0 ? L('à droite', 'right') : L('à gauche', 'left')}` : `${Math.round(q.deg)}°`}</p>
        <p className="text-mute">{L(`${Math.round(q.deg)}° depuis le nord, vers le ${compass(q.deg, 'fr')}`, `${Math.round(q.deg)}° from north, towards the ${compass(q.deg, 'en')}`)}</p>
        {!head && !none && <Btn className="mt-4" onClick={start}><Compass size={18} aria-hidden />{L('Activer la boussole', 'Turn on the compass')}</Btn>}
        {head?.accuracy > 20 && <p className="mt-3 text-center text-[.9375rem] text-ember">{L('Boussole imprécise : éloigne le métal et dessine un 8 avec ton iPhone.', 'Compass is off: move away from metal and draw a figure 8 with your iPhone.')}</p>}
      </div>
      <h3 className="mb-2 mt-7 text-[1.125rem] font-bold">{L('Sans boussole, avec le soleil', 'No compass, just the sun')}</h3>
      <div className="flex flex-col gap-3 pb-8">
        {up ? <Card>{L(`Tourne-toi vers le soleil, puis de ${Math.abs(Math.round(rel))}° vers ${side}. Un poing tendu fait environ 10°.`, `Face the sun, then turn ${Math.abs(Math.round(rel))}° to ${side}. A fist at arm’s length is about 10°.`)}</Card> : <Card>{L('Le soleil est couché. Reviens de jour pour vérifier avec lui.', 'The sun is down. Come back in daylight to check with it.')}</Card>}
        {times.map((x) => <Card key={+x.at}>{x.mode === 'sun' ? L(`À ${fmtTime(x.at, p.tz, lang)}, le soleil sera pile dans la direction de la qibla.`, `At ${fmtTime(x.at, p.tz, lang)}, the sun will be exactly towards the qibla.`) : L(`À ${fmtTime(x.at, p.tz, lang)}, ton ombre pointera vers la qibla.`, `At ${fmtTime(x.at, p.tz, lang)}, your shadow will point to the qibla.`)}</Card>)}
        {z && <Card className="text-mute">{L(`Le ${fmtDate(z, p.tz, lang, { day: 'numeric', month: 'long' })} à ${fmtTime(z, p.tz, lang)}, le soleil passera juste au-dessus de la Kaaba. Partout où il fait jour, le regarder c’est regarder la qibla.`, `On ${fmtDate(z, p.tz, lang, { day: 'numeric', month: 'long' })} at ${fmtTime(z, p.tz, lang)}, the sun will pass right above the Kaaba. Wherever it’s daytime, facing the sun is facing the qibla.`)}</Card>}
      </div>
    </Sheet>
  );
}
