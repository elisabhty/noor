// Aperçus vivants des widgets natifs (ios/App/NoorWidgets) : mêmes calculs, mêmes textes, même dessin.
import { Check } from 'lucide-react';
import { useStore, currentWord, cityOf, contextOf, hereOf, nameOf, others, paused } from '../lib/store.js';
import { ramadanNow } from '../lib/cards.js';
import { FIVE, fiveOf, hijriNow, stateAt } from '../lib/prayer.js';
import { momentsAt, momentText, prayerName } from '../lib/moments.js';
import { pickVerse } from '../lib/verses.js';
import { hijriMonth, untilRamadan, upcoming } from '../lib/hijri.js';
import { LEX, share } from '../lib/salah.js';
import { DHIKR } from '../lib/dhikr.js';
import { skyAt, sunAt } from '../lib/sun.js';
import { addDays, civil, diff, diffLabel, fmtLeft, fmtTime, keyOf } from '../lib/tz.js';
import Noor from './Noor.jsx';
import Sky, { skyOf } from './Sky.jsx';
import WorldMap, { mapPlaces } from './WorldMap.jsx';
import { MomentIcon } from './icons.jsx';
import { useL } from './ui.jsx';

export const PARIS = { id: 'paris', fr: 'Paris', en: 'Paris', cc: 'FR', lat: 48.8534, lng: 2.3488, tz: 'Europe/Paris' };
const short = (t) => t.replace(/ [AP]M/, '');

export const Frame = ({ size = 's', bg, label, children, className = '' }) => (
  <div role="img" aria-label={label} className={`relative overflow-hidden rounded-[24px] text-[13px] leading-tight text-cream shadow-lg shadow-black/30 ${size === 's' ? 'aspect-square' : size === 'm' ? 'col-span-2 aspect-[2.13]' : 'col-span-2 aspect-[.96]'} ${className}`} style={{ background: bg }}>{children}</div>
);
// Le bas du ciel est très clair au coucher : ce voile garde le texte lisible à toute heure.
const VEIL = 'linear-gradient(180deg, rgba(6,20,22,0) 30%, rgba(6,20,22,.62) 100%)';

export function usePreview(now) {
  const s = useStore(), { lang } = s, here = hereOf(s) || PARIS, ctx = contextOf(s), st = stateAt(here, now, s.madhab), list = momentsAt(here, now, ctx), m = list[0];
  const night = civil(now, here.tz).h >= 22 || civil(now, here.tz).h < 5;
  return { s, lang, here, st, fast: ramadanNow(here, st, s) && !paused(s), sky: `${VEIL}, ${skyOf(here, now)}`, moment: m && { m, ...momentText(m, here, now, lang, ctx) }, mood: night ? 'sleepy' : 'happy', now,
    verse: pickVerse({ place: here, date: now, every: s.every, reason: s.reason, madhab: s.madhab, adjust: s.adjust, lang, max: 150 }).verse };
}

const Next = ({ x }) => (<>
  <p className="truncate text-[12px] font-semibold text-cream/85">{cityOf(x.here, x.lang)}</p>
  <div className="mt-auto"><p className="text-[23px] font-bold leading-none">{prayerName(x.st.next.key, x.lang)}</p><p className="mt-1 text-[17px] font-bold leading-tight">{fmtLeft(x.st.left, x.lang)}</p><p className="text-[12px] text-cream/85">{x.fast && x.st.next.key === 'maghrib' ? 'iftar ' : ''}{x.lang === 'fr' ? 'à' : 'at'} {fmtTime(x.st.next.at, x.here.tz, x.lang)}</p></div>
</>);

export function SmartSmall({ x }) {
  return <Frame bg={x.sky} label="Noor"><span className="absolute right-3 top-0"><Noor size={46} cord={14} still mood={x.mood} light={0.8} /></span><div className="flex h-full flex-col p-4"><Next x={x} /></div></Frame>;
}
export function SmartMedium({ x }) {
  const L = useL();
  return (
    <Frame size="m" bg={x.sky} label={L('Noor, le moment', 'Noor, the moment')}>
      <div className="flex h-full"><div className="flex w-[43%] flex-col p-4 pr-2"><Next x={x} /></div>
        <div className="glass relative my-2.5 mr-2.5 flex flex-1 flex-col justify-end rounded-[17px] p-3"><span className="absolute right-2.5 top-2.5"><Noor size={30} still mood={x.mood} light={0.8} /></span>
          {x.moment ? <><MomentIcon name={x.moment.m.icon} size={19} className="mb-auto text-gold" /><p className="pr-1 text-[14.5px] font-bold leading-snug">{x.moment.title}</p><p className="mt-0.5 line-clamp-2 text-[11.5px] leading-snug text-cream/85">{x.moment.sub}</p></>
            : <><p className="line-clamp-5 pr-6 text-[12.5px] font-medium leading-snug">{x.verse[x.lang]}</p><p className="mt-1.5 text-[11px] font-semibold text-gold">{x.verse.name} {x.verse.r}</p></>}</div></div>
    </Frame>
  );
}
export function PrayersMedium({ x }) {
  const day = civil(x.now, x.here.tz), k = keyOf(day), h = hijriNow(x.here, x.now, { adjust: x.s.adjust, sunset: x.s.sunset, madhab: x.s.madhab });
  return (
    <Frame size="m" bg={x.sky} label={x.lang === 'fr' ? 'Les cinq prières' : 'The five prayers'}>
      <div className="flex items-baseline justify-between px-4 pt-3.5"><span className="text-[13px] font-bold">{cityOf(x.here, x.lang)}</span><span className="text-[11.5px] text-cream/85">{h.day} {hijriMonth(h.month, x.lang)}</span></div>
      <Sky place={x.here} date={x.now} madhab={x.s.madhab} height={78} className="absolute inset-x-0 top-[17%]" />
      <div className="glass absolute inset-x-2 bottom-2 grid grid-cols-5 rounded-[17px] py-2 text-center">
        {fiveOf(x.here, day, x.s.madhab).map((p) => { const on = +x.st.next.at === +p.at, done = x.s.marks[k]?.[p.key]; return <span key={p.key} className={on ? 'text-gold' : ''}><span className="block text-[11px] font-semibold">{prayerName(p.key, x.lang)}</span><span className="block text-[13.5px] font-bold tabular-nums">{short(fmtTime(p.at, x.here.tz, x.lang))}</span><span className="mt-1 flex h-3.5 justify-center">{done ? <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-gold text-night"><Check size={9} strokeWidth={4} /></span> : p.at <= x.now ? <span className="h-3.5 w-3.5 rounded-full border-[1.5px] border-cream/60" /> : <span className="mt-1.5 h-1 w-1 rounded-full bg-cream/50" />}</span></span>; })}
      </div>
    </Frame>
  );
}
const SAMPLE = [{ id: 'a', fr: 'Casablanca', en: 'Casablanca', cc: 'MA', lat: 33.5883, lng: -7.6114, tz: 'Africa/Casablanca' }, { id: 'b', fr: 'La Mecque', en: 'Mecca', cc: 'SA', lat: 21.4267, lng: 39.8261, tz: 'Asia/Riyadh' }];
export const rowsOf = (s) => { const h = hereOf(s) || PARIS, r = others(s); return [h, ...(r.length ? r : SAMPLE)]; };
export function PlacesMedium({ x }) {
  const rows = rowsOf(x.s).slice(0, 3);
  return (
    <Frame size="m" bg="#0b1f1e" label={x.lang === 'fr' ? 'Tes lieux' : 'Your places'}>
      <div className="flex h-full flex-col gap-1 p-1.5">{rows.map((p, i) => { const c = skyAt(sunAt(x.now, p.lat, p.lng).alt), st = stateAt(p, x.now, x.s.madhab); return (
        <div key={p.id} className="flex flex-1 items-center gap-2 rounded-[17px] px-3" style={{ background: `linear-gradient(100deg, ${c[0]}, ${c[1]} 70%, ${c[2]} 260%)` }}>
          <span className="min-w-0 flex-1"><span className="block truncate text-[13.5px] font-bold">{i ? nameOf(p, x.lang) : cityOf(p, x.lang)}</span><span className="block truncate text-[11px] text-cream/85">{i ? diffLabel(diff(p.tz, rows[0].tz, x.now), x.lang) : x.lang === 'fr' ? 'toi' : 'you'}</span></span>
          <span className="text-right text-[11px]"><span className="block">{prayerName(st.next.key, x.lang)}</span><span className="block tabular-nums">{fmtTime(st.next.at, p.tz, x.lang)}</span></span><span className={`min-w-[58px] text-right font-bold tabular-nums ${x.lang === 'fr' ? 'text-[21px]' : 'text-[17px]'}`}>{fmtTime(x.now, p.tz, x.lang)}</span></div>); })}</div>
    </Frame>
  );
}
export function WorldMedium({ x }) {
  const s = x.s, rows = rowsOf(s), pts = s.places.length > 1 ? mapPlaces(s) : rows.map((p, i) => ({ ...p, main: !i }));
  return <Frame size="m" bg="#12464f" label={x.lang === 'fr' ? 'Le monde' : 'The world'}><div className="absolute inset-0 flex items-center"><WorldMap date={x.now} places={pts} className="w-full" /></div></Frame>;
}
export function VerseMedium({ x }) {
  return <Frame size="m" bg={x.sky} label={x.lang === 'fr' ? 'Verset' : 'Verse'}><div className="glass absolute inset-0" /><div className="relative flex h-full flex-col justify-between p-4"><p className="ar line-clamp-2 text-[17px]" style={{ lineHeight: 1.9 }} lang="ar">{x.verse.ar}</p><p className="line-clamp-3 text-[12.5px] leading-snug text-cream/90">{x.verse[x.lang]}</p><p className="text-[11px] font-semibold text-gold">{x.verse.name} {x.verse.r}</p></div></Frame>;
}
export function WordMedium({ x }) {
  const { lang } = x, i = lang === 'fr' ? 0 : 1, w = currentWord(x.s, x.now) || { id: 'rabb', key: x.st.next.key, times: 26 }, e = LEX[w.id], v = Math.round(share(x.s.words) * 100), name = prayerName(w.key, lang);
  return <Frame size="m" bg="linear-gradient(160deg,#163b38,#0b1f1e)" label={lang === 'fr' ? `Le mot de ${name} : ${e.tr[0]}, ${e.g[0]}` : `Your word for ${name}: ${e.tr[1]}, ${e.g[1]}`}>
    <div className="flex h-full items-center gap-3 p-4"><div className="flex h-full min-w-0 flex-1 flex-col"><p className="text-[12px] font-semibold text-gold">{lang === 'fr' ? `Le mot de ${name}` : `Your word for ${name}`}</p><p className="mt-1 text-[21px] font-bold leading-tight">{e.tr[i]}</p><p className="truncate text-[15px]">{e.g[i]}</p>
      <div className="mt-auto flex items-center gap-2"><span className="rounded-full bg-gold px-3 py-1.5 text-[13px] font-bold text-night">{lang === 'fr' ? 'Entendu' : 'Heard it'}</span><span className="text-[12px] text-cream/85">{v ? (lang === 'fr' ? `${v} % compris` : `${v}% understood`) : lang === 'fr' ? `${w.times} fois` : `${w.times} times`}</span></div></div>
      <span className="ar shrink-0 text-[52px] !leading-[1.7] text-gold" lang="ar">{e.ar}</span></div></Frame>;
}
export function DhikrSmall({ x }) {
  const d = x.s.dhikr, it = DHIKR[d.idx], p = Math.min(1, d.count / it.target), C = 2 * Math.PI * 33;
  return <Frame bg="linear-gradient(160deg,#17403c,#0d2624)" label="Dhikr"><div className="flex h-full flex-col items-center justify-between p-3"><p className="ar text-[15px]" style={{ lineHeight: 1.6 }} lang="ar">{it.ar}</p><span className="relative flex items-center justify-center"><svg width="78" height="78" className="-rotate-90"><circle cx="39" cy="39" r="33" fill="none" stroke="#24504c" strokeWidth="7" /><circle cx="39" cy="39" r="33" fill="none" stroke="#f4bd50" strokeWidth="7" strokeLinecap="round" strokeDasharray={`${Math.max(0.01, C * p)} ${C}`} /></svg><span className="absolute text-[24px] font-bold tabular-nums">{d.count}</span></span><p className="text-[11px] text-cream/80">{x.lang === 'fr' ? `Touche, ${it.target}` : `Tap, ${it.target}`}</p></div></Frame>;
}
export function CalendarSmall({ x }) {
  const h = hijriNow(x.here, x.now, { adjust: x.s.adjust, sunset: x.s.sunset, madhab: x.s.madhab }), day = civil(x.now, x.here.tz), u = untilRamadan(day, x.s.adjust), e = upcoming(addDays(day, 1), x.s.adjust)[0], fr = x.lang === 'fr';
  return <Frame bg={x.sky} label={fr ? 'Date hégirienne' : 'Hijri date'}><div className="flex h-full flex-col p-4"><p className="text-[44px] font-bold leading-none text-gold">{h.day}</p><p className="mt-1 text-[15px] font-bold">{hijriMonth(h.month, x.lang)}</p><p className="text-[12px] text-cream/85">{h.year}</p><p className="mt-auto text-[12px] font-semibold leading-snug">{u > 0 && u <= 120 ? (fr ? `Ramadan dans ${u} jours` : `Ramadan in ${u} days`) : e ? `${e.e[x.lang]}, ${fr ? 'dans' : 'in'} ${e.inDays + 1} ${fr ? 'j' : 'd'}` : ''}</p></div></Frame>;
}
export function LockPreview({ x }) {
  const L = useL(), C = 2 * Math.PI * 24;
  return (
    <Frame size="m" bg="linear-gradient(150deg,#2b3f5c,#5a4a6b 60%,#a06a6a)" label={L('Écran verrouillé', 'Lock Screen')}>
      <div className="flex h-full flex-col items-center justify-center gap-2.5 px-4"><p className="text-[12.5px] font-semibold text-white/90">{prayerName(x.st.next.key, x.lang)} {fmtTime(x.st.next.at, x.here.tz, x.lang)}</p><p className="text-[40px] font-bold leading-none text-white/95 tabular-nums">{short(fmtTime(x.now, x.here.tz, x.lang))}</p>
        <div className="flex w-full max-w-[320px] items-center gap-3 text-white"><span className="relative flex h-[56px] w-[56px] shrink-0 items-center justify-center"><svg width="56" height="56" className="absolute -rotate-90"><circle cx="28" cy="28" r="24" fill="rgba(255,255,255,.12)" stroke="rgba(255,255,255,.28)" strokeWidth="5" /><circle cx="28" cy="28" r="24" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeDasharray={`${C * x.st.progress} ${C}`} /></svg><span className="text-center text-[10px] font-bold leading-tight">{prayerName(x.st.next.key, x.lang).slice(0, 7)}<br />{fmtLeft(x.st.left, x.lang).replace(/\s/g, '').replace('min', '′')}</span></span>
          <span className="min-w-0 flex-1 text-[12px] leading-snug">{x.moment ? <><span className="block truncate font-bold">{x.moment.title}</span><span className="line-clamp-2 text-white/80">{x.moment.sub}</span></> : <span className="line-clamp-3">{x.verse[x.lang]}</span>}</span></div></div>
    </Frame>
  );
}
export function IslandPreview({ x }) {
  const L = useL();
  return (
    <div role="img" aria-label="Dynamic Island" className="w-full rounded-[34px] bg-black px-5 pb-4 pt-3.5 text-cream">
      <div className="flex items-center gap-3"><Noor size={38} still light={0.8} mood={x.mood} /><span className="min-w-0 flex-1"><span className="block text-[17px] font-bold leading-tight">{prayerName(x.st.next.key, x.lang)}</span><span className="block truncate text-[12.5px] text-cream/75">{cityOf(x.here, x.lang)}, {fmtTime(x.st.next.at, x.here.tz, x.lang)}</span></span><span className="text-[24px] font-bold tabular-nums text-gold">{fmtLeft(x.st.left, x.lang)}</span></div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full bg-gold" style={{ width: `${Math.round(x.st.progress * 100)}%` }} /></div>
      <p className="mt-2 text-[11.5px] text-cream/75">{L('À l’heure de la prière, un bouton « J’ai prié » apparaît ici.', 'At prayer time, an “I prayed” button appears here.')}</p>
    </div>
  );
}
export { FIVE };
