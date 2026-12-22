import { useMemo, useState } from 'react';
import { BellRing, Phone, Plane, Plus, RotateCcw } from 'lucide-react';
import { useStore, hereOf, others, nameOf } from '../lib/store.js';
import { isNative, remindAt } from '../lib/native.js';
import { callWindows } from '../lib/call.js';
import { fmtDate, fmtTime } from '../lib/tz.js';
import useNow from '../lib/useNow.js';
import WorldMap, { AdhanLine, mapPlaces, useAdhanNow } from '../components/WorldMap.jsx';
import Ruler, { when } from '../components/Ruler.jsx';
import { Btn, Card, IconBtn, Sheet, useL } from '../components/ui.jsx';

export default function World({ onClose, open }) {
  const s = useStore(), { lang } = s, L = useL(), now = useNow(30000), here = hereOf(s), rest = others(s), [picked, setPicked] = useState(null), [set, setSet] = useState({});
  const value = picked ?? +now, date = useMemo(() => new Date(value), [value]), calls = useAdhanNow(picked ? date : now);
  const wins = useMemo(() => Object.fromEntries(rest.map((p) => [p.id, callWindows(here, p, now, { madhab: s.madhab, hours: 23, limit: 9 })])), [s.places, s.here, s.madhab, Math.floor(now / 300000)]); // eslint-disable-line
  return (
    <Sheet tall title={L('Le monde en ce moment', 'The world right now')} onClose={onClose} plain>
      <div className="relative">
        <WorldMap date={date} places={mapPlaces(s)} calls={calls} keep={[[2, 27, 46, 40]]} />
        <div className="absolute bottom-3 left-4 flex items-center gap-2 rounded-full bg-night/80 py-1 pl-3 pr-1 text-[.875rem] font-semibold">
          <span className="py-1 first-letter:uppercase">{when(value, +now, here.tz, lang)}</span>
          {picked ? <IconBtn icon={RotateCcw} size={15} className="!h-8 !w-8" label={L('Revenir à maintenant', 'Back to now')} onClick={() => setPicked(null)} /> : <span className="mr-2 h-2 w-2 rounded-full bg-leaf" />}
        </div>
      </div>
      <div className="flex flex-col gap-6 px-5 pb-6 pt-4">
        {calls.length > 0 && <AdhanLine calls={calls} />}
        <Ruler places={[here, ...rest]} base={+now} value={value} onChange={(v) => setPicked(Math.abs(v - now) < 60000 ? null : v)} windows={Object.fromEntries(Object.entries(wins).map(([k, w]) => [k, w.list]))} />
        {rest.length > 0 && <p className="-mt-3 text-[.875rem] leading-snug text-mute">{L('Fais glisser une bande : toutes les heures suivent. Les points sont les prières. En vert, personne ne dort ni ne prie.', 'Drag any band and every time follows. Dots are prayers. In green, no one is asleep or praying.')}</p>}
        {(rest.some((p) => p.label) ? rest.filter((p) => p.label) : rest).map((p) => {
          const w = wins[p.id]?.best; if (!w) return null;
          return (
            <Card key={p.id} className="flex items-center gap-3 !p-4">
              <Phone size={20} className="shrink-0 text-leaf" aria-hidden />
              <button type="button" className="min-w-0 flex-1 text-left" onClick={() => setPicked(+w.from)}>
                <span className="block font-semibold">{p.label ? L(`Appeler ${p.label}`, `Call ${p.label}`) : L(`Appeler à ${p.fr}`, `Call ${p.en}`)}</span>
                <span className="block text-[.9375rem] leading-snug text-mute">{fmtDate(w.from, here.tz, lang, { weekday: 'long' })} {fmtTime(w.from, here.tz, lang)} – {fmtTime(w.to, here.tz, lang)}{', '}{L(`${fmtTime(w.from, p.tz, lang)} là-bas`, `${fmtTime(w.from, p.tz, lang)} there`)}</span>
              </button>
              {isNative && <IconBtn icon={BellRing} on={set[p.id]} label={L('Me le rappeler', 'Remind me')} onClick={async () => { const r = await remindAt(w.from, L(`Appeler ${nameOf(p, lang)}`, `Call ${nameOf(p, lang)}`), L(`Il est ${fmtTime(w.from, p.tz, lang)} là-bas, c’est le bon moment.`, `It’s ${fmtTime(w.from, p.tz, lang)} there, a good time.`), 'noor://world'); if (r?.ok) setSet((x) => ({ ...x, [p.id]: true })); }} />}
            </Card>
          );
        })}
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,12rem),1fr))] gap-3">
          <Btn kind={rest.length ? 'soft' : 'gold'} className="flex-1" onClick={() => open('add')}><Plus size={18} aria-hidden />{L('Ajouter un lieu', 'Add a place')}</Btn>
          <Btn kind="soft" className="flex-1" onClick={() => open('flight')}><Plane size={18} aria-hidden />{L('Prières en vol', 'In-flight prayers')}</Btn>
        </div>
      </div>
    </Sheet>
  );
}
