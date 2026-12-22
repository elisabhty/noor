import { useMemo, useState } from 'react';
import { useStore, set, editPlace, hereOf } from '../lib/store.js';
import { FIVE, METHODS, PRAYER_KEYS, dayTimes } from '../lib/prayer.js';
import { calibrate } from '../lib/calibrate.js';
import { prayerName } from '../lib/moments.js';
import { civil, fmtTime } from '../lib/tz.js';
import useNow from '../lib/useNow.js';
import { Btn, Card, Sheet, success, useL } from '../components/ui.jsx';

// On recopie l'affiche de la mosquée ; Noor retrouve l'angle suivi et les minutes d'écart.
export default function Calibrate({ id, onClose }) {
  const s = useStore(), { lang } = s, L = useL(), now = useNow(), p = s.places.find((x) => x.id === id) || hereOf(s), c = civil(now, p.tz), [v, setV] = useState({});
  const t = dayTimes(p, c, s.madhab), found = useMemo(() => (Object.keys(v).filter((k) => v[k]).length >= 1 ? calibrate(p, c, v, s.madhab) : null), [v, p, s.madhab]); // eslint-disable-line
  const save = () => { editPlace(p.id, { method: found.method, custom: found.custom || undefined, adj: Object.keys(found.adj).length ? found.adj : undefined }); if (found.madhab !== s.madhab) set({ madhab: found.madhab }); success(); onClose(); };
  const angle = found && (found.custom || (METHODS[found.method].i ? { f: METHODS[found.method].f, i: METHODS[found.method].i } : null)), N = (x) => String(x).replace('.', lang === 'fr' ? ',' : '.');
  return (
    <Sheet tall title={L('Caler sur ma mosquée', 'Match my mosque')} sub={L('Recopie les heures affichées aujourd’hui à la mosquée. Fajr et Icha suffisent presque toujours.', 'Copy the times posted at the mosque today. Fajr and Isha are almost always enough.')} onClose={onClose}>
      <div className="divide-y divide-line/40 overflow-hidden rounded-[1.4rem] bg-card/80">
        {FIVE.map((k) => { const cur = t[PRAYER_KEYS.indexOf(k)]; return (
          <label key={k} className="flex min-h-[3.6rem] items-center gap-3 px-4"><span className="flex-1"><span className="block font-medium">{prayerName(k, lang)}</span><span className="block text-[.875rem] text-mute">{L('Noor affiche', 'Noor shows')} {fmtTime(cur, p.tz, lang)}</span></span>
            <span className="relative"><input type="time" value={v[k] || ''} onChange={(e) => setV({ ...v, [k]: e.target.value })} aria-label={L(`${prayerName(k, 'fr')} à la mosquée`, `${prayerName(k, 'en')} at the mosque`)} className={`min-h-11 min-w-[6.6rem] rounded-xl bg-night/70 px-3 text-[1.0625rem] font-semibold tabular-nums outline-none focus:ring-2 focus:ring-gold ${v[k] ? '' : 'empty-time'}`} />{!v[k] && <span className="pointer-events-none absolute inset-0 flex items-center justify-center font-semibold text-gold" aria-hidden>{L('Entrer', 'Enter')}</span>}</span></label>
        ); })}
      </div>
      {found && (
        <Card className="mt-5" aria-live="polite">
          <p className="text-[1.125rem] font-bold">{found.custom ? L(`Ta mosquée suit ses propres angles : ${N(angle.f)}° et ${N(angle.i)}°.`, `Your mosque uses its own angles: ${N(angle.f)}° and ${N(angle.i)}°.`) : L(`Ta mosquée suit « ${METHODS[found.method].fr} ».`, `Your mosque follows “${METHODS[found.method].en}”.`)}</p>
          <p className="mt-1 leading-snug text-mute">{found.exact ? L('Tout tombe juste, à la minute.', 'Everything matches, to the minute.') : Object.keys(found.adj).length ? `${L('Écarts repris', 'Differences applied')} : ${Object.entries(found.adj).map(([k, m]) => `${prayerName(k, lang)} ${m > 0 ? '+' : '−'}${Math.abs(m)} min`).join(', ')}.` : ''}{found.madhab === 'hanafi' && s.madhab !== 'hanafi' ? ` ${L('Pour Asr, elle suit l’école hanafite.', 'For Asr, it follows the Hanafi school.')}` : ''}</p>
          {found.far.length > 0 && <p className="mt-2 leading-snug text-ember">{L(`Vérifie ${found.far.map((k) => prayerName(k, 'fr')).join(' et ')} : l’écart dépasse 45 minutes. C’est peut-être l’heure de l’iqama.`, `Check ${found.far.map((k) => prayerName(k, 'en')).join(' and ')}: the gap is over 45 minutes. It may be the iqamah time.`)}</p>}
          <Btn className="mt-4 w-full" onClick={save}>{L('Utiliser ces réglages', 'Use these settings')}</Btn>
        </Card>
      )}
      {!found && (p.adj || p.custom) && <Btn kind="ghost" className="mt-4 w-full" onClick={() => { editPlace(p.id, { method: undefined, custom: undefined, adj: undefined }); onClose(); }}>{L('Revenir au calcul automatique', 'Back to automatic')}</Btn>}
      <div className="h-6" />
    </Sheet>
  );
}
