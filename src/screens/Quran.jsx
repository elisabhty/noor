import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, ChevronLeft, Search, X } from 'lucide-react';
import surahs from '../data/surahs.json';
import meta from '../data/meta.json';
import { useStore, set, didAct, finish, hereOf } from '../lib/store.js';
import { kahfKey } from '../lib/cards.js';
import { loadSearch, searchText } from '../lib/ask.js';
import { norm } from '../lib/cities.js';
import { matchTopics } from '../lib/topics.js';
import { dowOf } from '../lib/tz.js';
import { now } from '../lib/clock.js';
import { loadSurah, Passage, passage, VerseActions } from '../components/Verse.jsx';
import { Btn, IconBtn, Label, tick, useL } from '../components/ui.jsx';

export default function Quran({ open, setOpen }) {
  const s = useStore(), { lang } = s, L = useL(), [q, setQ] = useState(''), [ready, setReady] = useState(false), [favs, setFavs] = useState(false), here = hereOf(s);
  const words = q.trim(), n = norm(words), list = surahs.filter((x) => !n || norm(x.name).includes(n) || norm(x[lang]).includes(n) || String(x.id) === words);
  useEffect(() => { if (words.length > 2) loadSearch().then(() => setReady(true)).catch(() => {}); }, [words.length > 2]); // eslint-disable-line
  const hits = useMemo(() => { if (words.length < 3) return []; const t = matchTopics(n)[0]; return [...new Set([...(ready ? searchText(words, lang, 8) : []), ...(t ? t.refs : [])])].slice(0, 8); }, [words, ready, lang]); // eslint-disable-line
  if (open) return <Reader id={open.id} verse={open.verse} onBack={() => setOpen(null)} />;
  const r = s.reading, key = here && kahfKey(s, now()), friday = key && s.done.kahf !== key && dowOf({ y: +key.slice(0, 4), m: +key.slice(5, 7), d: +key.slice(8) }) === 5;
  return (
    <div className="safe-top">
      <div className="flex items-end justify-between pt-3"><h1 className="text-[1.9rem] font-bold leading-tight">{L('Coran', 'Quran')}</h1>{s.favs.length > 0 && <button type="button" onClick={() => { tick(); setFavs(!favs); }} className="min-h-11 font-semibold text-gold">{favs ? L('Les sourates', 'All surahs') : L(`Mes versets (${s.favs.length})`, `My verses (${s.favs.length})`)}</button>}</div>
      {favs ? <div className="divide-y divide-line/40">{s.favs.map((f) => <Passage key={f} refId={f} onRead={(id, verse) => setOpen({ id, verse })} />)}</div> : (<>
        <div className="mt-3 flex items-center gap-2 rounded-full bg-card/80 pl-4 pr-1 focus-within:ring-2 focus-within:ring-gold"><Search size={18} className="text-mute" aria-hidden /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={L('Une sourate, un mot, un thème', 'A surah, a word, a theme')} aria-label={L('Chercher dans le Coran', 'Search the Quran')} enterKeyHint="search" className="min-h-12 w-full bg-transparent outline-none placeholder:text-mute" />{q && <IconBtn icon={X} size={16} className="!h-9 !w-9 !bg-transparent" label={L('Effacer', 'Clear')} onClick={() => setQ('')} />}</div>
        {!q && (r || friday) && <div className="mt-4 flex flex-col gap-2">
          {friday && <Quick title="Al-Kahf" sub={L('La sourate du vendredi', 'Friday’s surah')} onClick={() => setOpen({ id: 18, verse: s.kahf?.key === key ? s.kahf.a : undefined })} />}
          {r && !(friday && r.s === 18) && <Quick title={L('Reprendre', 'Continue')} sub={`${surahs[r.s - 1].name}, ${L('verset', 'verse')} ${r.a}`} onClick={() => setOpen({ id: r.s, verse: r.a })} />}
        </div>}
        <div className="mt-3 flex flex-col">
          {list.map((x) => (
            <button key={x.id} type="button" onClick={() => { tick(); setOpen({ id: x.id }); }} className="flex min-h-[4.2rem] items-center gap-4 border-b border-line/40 py-2 text-left">
              <span className="w-8 shrink-0 text-center font-bold tabular-nums text-gold">{x.id}</span><span className="min-w-0 flex-1"><span className="block font-semibold">{x.name}</span><span className="block text-[.9375rem] leading-snug text-mute">{x[lang]}, {x.n} {L('versets', 'verses')}</span></span><span className="ar text-[1.3rem]" style={{ lineHeight: 1.6 }} lang="ar">{x.ar}</span></button>
          ))}
        </div>
        {hits.length > 0 && <section className="mt-6"><h2 className="text-[1.25rem] font-bold">{L('Dans les versets', 'In the verses')}</h2><div className="divide-y divide-line/40">{hits.map((f) => <Passage key={f} refId={f} onRead={(id, verse) => setOpen({ id, verse })} />)}</div></section>}
        {q && !list.length && !hits.length && <p className="mt-6 text-mute">{L('Rien trouvé. Essaie un autre mot, ou demande à Noor depuis l’accueil.', 'Nothing found. Try another word, or ask Noor from the home screen.')}</p>}
      </>)}
    </div>
  );
}
const Quick = ({ title, sub, onClick }) => <button type="button" onClick={() => { tick(); onClick(); }} className="press flex items-center gap-3 rounded-[1.4rem] bg-gold/12 px-4 py-3 text-left"><span className="flex-1"><span className="block font-bold">{title}</span><span className="block text-[.9375rem] text-cream/85">{sub}</span></span><ArrowRight size={20} className="text-gold" aria-hidden /></button>;

function Reader({ id, verse, onBack }) {
  const s = useStore(), { lang, level } = s, L = useL(), info = surahs[id - 1], [rows, setRows] = useState(null), [err, setErr] = useState(false), [sel, setSel] = useState(null), box = useRef(null), first = useRef(true);
  const load = () => { setErr(false); loadSurah(id).then(setRows).catch(() => setErr(true)); };
  useEffect(() => { setRows(null); first.current = true; load(); }, [id]); // eslint-disable-line
  useEffect(() => {
    if (!rows) return; const root = box.current.closest('main');
    // Les versets hors écran n'ont qu'une hauteur estimée : on se recale tant que la page bouge.
    let tries = 0, moved = false; const stop = () => { moved = true; }; root.addEventListener('touchstart', stop, { passive: true, once: true });
    const aim = () => { const el = box.current?.querySelector(`[data-a="${verse}"]`); if (!el || moved) return; const r = el.getBoundingClientRect(), m = root.getBoundingClientRect(), off = r.top - (m.top + Math.min(m.height * 0.3, 220)); if (Math.abs(off) > 2) root.scrollBy(0, off); if (++tries < 24) requestAnimationFrame(aim); };
    if (verse) aim(); else root.scrollTo(0, 0);
    // La lecture se retient toute seule : le dernier verset vu devient le point de reprise.
    let seen = verse || 1, timer;
    const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) seen = +e.target.dataset.a; clearTimeout(timer); timer = setTimeout(() => {
      if (first.current) { first.current = false; if (!verse) return; }
      set({ reading: { s: id, a: seen }, ...(id === 18 ? { kahf: { key: kahfKey(s, now()), a: seen } } : {}) }); if (seen > 5) didAct('verse');
      if (seen === info.n && id === 18) finish('kahf', kahfKey(s, now()));
    }, 700); }, { root, rootMargin: '-35% 0px -45% 0px' });
    box.current.querySelectorAll('[data-a]').forEach((x) => io.observe(x));
    return () => { stop(); root.removeEventListener('touchstart', stop); io.disconnect(); clearTimeout(timer); };
  }, [rows]); // eslint-disable-line
  return (
    <div className="safe-top" ref={box}>
      <button type="button" onClick={() => { tick(); onBack(); }} className="-ml-2 flex min-h-11 items-center gap-1 pt-2 font-semibold text-gold"><ChevronLeft size={22} aria-hidden />{L('Coran', 'Quran')}</button>
      <div className="mt-2 text-center"><p className="ar text-[2.3rem]" lang="ar">{info.ar}</p><h1 className="text-[1.6rem] font-bold">{info.name}</h1><p className="text-mute">{info[lang]}, {info.n} {L('versets', 'verses')}, {info.type === 'meccan' ? L('mecquoise', 'Meccan') : L('médinoise', 'Medinan')}</p>
        {id !== 1 && id !== 9 && <p className="ar mt-4 text-[1.5rem] text-gold" lang="ar">{meta.bismillah}</p>}</div>
      {err && <div className="mt-8 text-center"><p className="text-mute">{L('La sourate ne se charge pas.', 'The surah won’t load.')}</p><Btn kind="soft" className="mt-3" onClick={load}>{L('Réessayer', 'Try again')}</Btn></div>}
      <div className="mt-4 flex flex-col">
        {rows?.map(([ar, fr, en], i) => { const a = i + 1, on = verse === a; return (
          <div key={a} data-a={a} className={`border-b border-line/40 py-5 ${on ? '-mx-3 rounded-2xl bg-gold/10 px-3' : ''}`} style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 190px' }}>
            <button type="button" className="block w-full text-left" aria-expanded={sel === a} onClick={() => { tick(); setSel(sel === a ? null : a); }}>
              {level !== 'level3' && <span className="ar block text-[1.6rem]" lang="ar">{ar} <span className="text-gold">﴿{a.toLocaleString('ar-EG')}﴾</span></span>}
              <span className="mt-3 block leading-relaxed text-cream/90"><span className="mr-2 font-bold text-gold">{a}</span>{lang === 'fr' ? fr : en}</span>
              {level === 'level3' && <span className="ar mt-3 block text-[1.4rem] text-cream/85" lang="ar">{ar}</span>}
            </button>
            {sel === a && <Actions r={`${id}:${a}`} />}
          </div>); })}
      </div>
      {rows && id < 114 && <Label className="py-6 text-center text-mute">{L('Fin de la sourate', 'End of the surah')}</Label>}
    </div>
  );
}
function Actions({ r }) { const [v, setV] = useState(null); useEffect(() => { passage(r).then(setV); }, [r]); return v && <div className="fade mt-3"><VerseActions v={v} /></div>; }
