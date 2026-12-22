import { useCallback, useEffect, useRef, useState } from 'react';
import { App as CapApp } from '@capacitor/app';
import { BookOpen, GraduationCap, House } from 'lucide-react';
import { useStore, get, onOpen, pullWidgets, setDhikr, today } from './lib/store.js';
import { onOpenLink, onWidgetChange } from './lib/native.js';
import { parseLink } from './lib/links.js';
import { Beads, Mosque } from './components/icons.jsx';
import { tick, useL } from './components/ui.jsx';
import Onboarding from './screens/Onboarding.jsx';
import Today from './screens/Today.jsx';
import Quran from './screens/Quran.jsx';
import Prayers from './screens/Prayers.jsx';
import Dhikr from './screens/Dhikr.jsx';
import Learn from './screens/Learn.jsx';
import { PlusSheet } from './screens/Paywall.jsx';
import Widgets from './screens/Widgets.jsx';
import Ask from './sheets/Ask.jsx';
import Calendar from './sheets/Calendar.jsx';
import Calibrate from './sheets/Calibrate.jsx';
import Doubts, { Imam } from './sheets/Doubts.jsx';
import Flight from './sheets/Flight.jsx';
import Journey from './sheets/Journey.jsx';
import Light from './sheets/Light.jsx';
import Phrase from './sheets/Phrase.jsx';
import Place, { AddPlace } from './sheets/Place.jsx';
import Pray from './sheets/Pray.jsx';
import Qibla from './sheets/Qibla.jsx';
import Read from './sheets/Read.jsx';
import Reminders from './sheets/Reminders.jsx';
import Settings from './sheets/Settings.jsx';
import Voices from './sheets/Voices.jsx';
import Word, { AllWords } from './sheets/Word.jsx';
import World from './sheets/World.jsx';
import Wudu from './sheets/Wudu.jsx';

const SHEETS = { ask: Ask, calendar: Calendar, calibrate: Calibrate, flight: Flight, journey: Journey, light: Light, place: Place, add: AddPlace, qibla: Qibla, read: Read, reminders: Reminders, settings: Settings, world: World,
  widgets: Widgets, pray: Pray, phrase: Phrase, wudu: Wudu, word: Word, words: AllWords, doubts: Doubts, imam: Imam, voices: Voices, plus: PlusSheet };
const TABS = [['today', House, 'Accueil', 'Home'], ['quran', BookOpen, 'Coran', 'Quran'], ['prayers', Mosque, 'Prières', 'Prayers'], ['learn', GraduationCap, 'Apprendre', 'Learn'], ['dhikr', Beads, 'Dhikr', 'Dhikr']];
const NEED = ['world', 'qibla', 'calibrate', 'place']; // sans aucun lieu, on commence par en choisir un
let count = 0;

export default function App() {
  const s = useStore(), L = useL(), [tab, setTab] = useState('today'), [surah, setSurah] = useState(null), [sheets, setSheets] = useState([]), main = useRef(null), pos = useRef({});
  const open = useCallback((name, props = {}) => setSheets((l) => [...l, NEED.includes(name) && !get().places.length ? { name: 'add', props: {}, k: ++count } : { name, props, k: ++count }]), []), close = (k) => setSheets((l) => l.filter((x) => x.k !== k));
  const goTab = useCallback((t) => { setSheets([]); setTab((old) => { pos.current[old] = main.current?.scrollTop || 0; return t; }); }, []);
  const goSurah = useCallback((id, verse) => { setSurah({ id, verse }); goTab('quran'); }, [goTab]);

  useEffect(() => {
    const go = (url) => {
      const x = parseLink(url); if (!x || !get().onboarded) return;
      setSheets([]); if (x.surah) setSurah(x.surah);
      if (x.seq) setDhikr({ seq: true, idx: 0, count: 0, finished: false }); if (x.salawat) setDhikr({ seq: false, idx: 5, count: 0, finished: false });
      if (x.tab) setTab(x.tab); if (x.sheet) open(x.sheet, x.props);
    };
    onOpen(); onWidgetChange(() => pullWidgets()); onOpenLink(go);
    if (location.hash) go(location.hash);
    const a = CapApp.addListener('appStateChange', ({ isActive }) => { if (isActive) onOpen(); }), b = CapApp.addListener('appUrlOpen', ({ url }) => go(url));
    return () => { a.then((h) => h.remove()); b.then((h) => h.remove()); };
  }, [open]);
  useEffect(() => { document.documentElement.lang = s.lang; }, [s.lang]);
  useEffect(() => { main.current?.scrollTo(0, pos.current[tab] || 0); }, [tab]);

  if (!s.onboarded) return <Onboarding />;
  const full = tab === 'today' || tab === 'prayers'; // ces écrans dessinent leur ciel jusqu'en haut
  return (
    <div className="night-bg flex h-full flex-col">
      <main ref={main} className="scroll relative flex-1 overflow-x-hidden px-5 pb-6" inert={sheets.length > 0 || undefined}>
        {!full && <div className="pointer-events-none sticky top-0 z-10 -mx-5 h-0" aria-hidden><div className="h-[max(env(safe-area-inset-top),0px)] bg-night/85" /></div>}
        {tab === 'today' && <Today key={today(s)} open={open} goTab={goTab} goSurah={goSurah} />}
        {tab === 'quran' && <div className="mx-auto max-w-[40rem]"><Quran open={surah} setOpen={setSurah} /></div>}
        {tab === 'prayers' && <Prayers open={open} />}
        {tab === 'learn' && <Learn open={open} />}
        {tab === 'dhikr' && <Dhikr />}
      </main>
      <nav className="tabs safe-bottom flex border-t border-line/50 bg-night px-2 pt-1.5" aria-label={L('Navigation', 'Navigation')} inert={sheets.length > 0 || undefined}>
        {TABS.map(([k, I, fr, en]) => (
          <button key={k} type="button" aria-current={tab === k ? 'page' : undefined} onClick={() => { tick(); if (tab === k) { if (k === 'quran') setSurah(null); main.current?.scrollTo({ top: 0, behavior: 'smooth' }); } else goTab(k); }}
            className={`flex min-h-12 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${tab === k ? 'text-gold' : 'text-mute'}`}><I size={23} aria-hidden />{L(fr, en)}</button>
        ))}
      </nav>
      {sheets.map(({ name, props, k }) => { const S = SHEETS[name]; return S && <S key={k} {...props} open={open} goSurah={goSurah} goTab={goTab} onClose={() => close(k)} />; })}
    </div>
  );
}
