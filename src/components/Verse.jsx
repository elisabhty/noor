import { useEffect, useState } from 'react';
import { BookOpen, Bookmark, Share } from 'lucide-react';
import surahs from '../data/surahs.json';
import { useStore, set, didAct } from '../lib/store.js';
import { IconBtn, tick, useL } from './ui.jsx';

// Texte de n'importe quel passage du Coran (« 2:255 », « 94:5-6 »), lu dans les fichiers de l'app.
const cache = new Map();
export const loadSurah = (id) => { if (!cache.has(id)) cache.set(id, fetch(`./quran/${id}.json`).then((r) => r.json()).catch((e) => { cache.delete(id); throw e; })); return cache.get(id); };
export const parseRef = (ref) => { const [s, x] = ref.split(':'), [a, b = a] = x.split('-').map(Number); return { s: +s, a, b }; };
const digits = (n) => [...String(n)].map((d) => String.fromCharCode(0x0660 + +d)).join('');
const sup = (n) => [...String(n)].map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]).join('');
export async function passage(ref) {
  const { s, a, b } = parseRef(ref), rows = await loadSurah(s), many = b > a, part = rows.slice(a - 1, b), info = surahs[s - 1];
  const join = (i, mark) => part.map((r, k) => (many ? mark(r[i], a + k) : r[i])).join(' ');
  return { r: ref, s, a, b, ar: join(0, (t, n) => `${t} \u06DD${digits(n)}`), fr: join(1, (t, n) => `${sup(n)} ${t}`), en: join(2, (t, n) => `${sup(n)} ${t}`), name: info.name, nameFr: info.fr, nameEn: info.en };
}
export function usePassage(ref) {
  const [v, setV] = useState(null);
  useEffect(() => { let on = true; setV(null); passage(ref).then((x) => on && setV(x)).catch(() => {}); return () => { on = false; }; }, [ref]);
  return v;
}

export const refName = (v) => `${v.name} ${v.r}`;
export async function shareVerse(v, lang) {
  const text = `${v.ar}\n\n${v[lang]}\n— ${refName(v)}`;
  try { if (navigator.share) await navigator.share({ text }); else await navigator.clipboard.writeText(text); } catch { /* partage annulé */ }
}

export function VerseBody({ v, size = 'md' }) {
  const { lang, level } = useStore();
  const ar = <p className={`ar ${size === 'lg' ? 'text-[1.9rem]' : size === 'sm' ? 'text-[1.3rem]' : 'text-[1.6rem]'} text-cream`} lang="ar">{v.ar}</p>;
  const tr = <p className={`copy leading-relaxed ${size === 'sm' ? 'text-[.9375rem]' : 'text-[1.0625rem]'} text-cream/90`}>{v[lang]}</p>;
  // Celles et ceux qui lisent surtout la traduction la voient en premier.
  return level === 'level3' ? <div className="flex flex-col gap-3">{tr}{ar}</div> : <div className="flex flex-col gap-3">{ar}{tr}</div>;
}
export function VerseActions({ v, onRead }) {
  const { favs, lang } = useStore(), L = useL(), on = favs.includes(v.r);
  return (
    <div className="flex items-center gap-2">
      <p className="min-w-0 flex-1 text-[.875rem] leading-snug text-mute">{refName(v)}<span className="block">{lang === 'fr' ? v.nameFr : v.nameEn}</span></p>
      <IconBtn icon={Bookmark} on={on} label={on ? L('Retirer des versets gardés', 'Remove from saved verses') : L('Garder ce verset', 'Save this verse')} onClick={() => { set({ favs: on ? favs.filter((x) => x !== v.r) : [v.r, ...favs] }); didAct('verse'); }} />
      <IconBtn icon={Share} label={L('Partager', 'Share')} onClick={() => shareVerse(v, lang)} />
      {onRead && <IconBtn icon={BookOpen} label={L('Lire dans la sourate', 'Read in the surah')} onClick={() => { tick(); didAct('verse'); onRead(v.s, v.a); }} />}
    </div>
  );
}
export function Passage({ refId, onRead, size }) {
  const v = usePassage(refId);
  if (!v) return <div className="h-28 animate-pulse rounded-2xl bg-line/20" />;
  return <article className="flex flex-col gap-4 py-5"><VerseBody v={v} size={size} /><VerseActions v={v} onRead={onRead} /></article>;
}
