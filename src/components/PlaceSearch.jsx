import { useEffect, useMemo, useRef, useState } from 'react';
import { Geolocation } from '@capacitor/geolocation';
import { LocateFixed, MapPin, Search, X } from 'lucide-react';
import { useStore } from '../lib/store.js';
import { citiesReady, country, loadCities, nearestCity, searchCities } from '../lib/cities.js';
import { diff, diffLabel, fmtTime, phoneZone, zoneCity } from '../lib/tz.js';
import useNow from '../lib/useNow.js';
import { IconBtn, Row, tick, useL } from './ui.jsx';

export async function locate() {
  await loadCities();
  const pos = await Geolocation.getCurrentPosition({ enableHighAccuracy: false, timeout: 12000 });
  const { latitude: lat, longitude: lng } = pos.coords, near = nearestCity(lat, lng);
  if (!near) throw new Error('position');
  // La position reste sur le téléphone : on garde la ville la plus proche et des coordonnées arrondies au kilomètre.
  return { ...near.city, lat: Math.round(lat * 100) / 100, lng: Math.round(lng * 100) / 100, tz: near.km < 60 ? near.city.tz : phoneZone() };
}

// Recherche de ville. `hint` : propose d'abord la ville que laisse deviner le fuseau du téléphone.
export default function PlaceSearch({ onPick, focus, hint, exclude }) {
  const { lang } = useStore(), L = useL(), now = useNow(), [q, setQ] = useState(''), [ready, setReady] = useState(citiesReady()), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const input = useRef(null), zone = phoneZone();
  useEffect(() => { loadCities().then(() => setReady(true)).catch(() => setErr('load')); if (focus) setTimeout(() => input.current?.focus(), 380); }, []); // eslint-disable-line
  const guess = useMemo(() => { const z = hint && zoneCity(zone); return z && { fr: z[0], en: z[1], lat: z[2], lng: z[3], cc: z[4], tz: zone }; }, [zone, hint]);
  const list = q.trim() ? searchCities(q, 8) : guess ? [guess] : [];
  const pick = (c) => { tick(); onPick(c); };
  async function here() { setBusy(true); setErr(''); try { onPick(await locate()); } catch { setErr('gps'); } setBusy(false); }
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2 rounded-2xl bg-night/70 pl-4 pr-1 focus-within:ring-2 focus-within:ring-gold">
        <Search size={18} className="text-mute" aria-hidden />
        <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder={L('Chercher une ville du monde', 'Search any city in the world')} aria-label={L('Chercher une ville', 'Search a city')} autoCorrect="off" spellCheck={false} enterKeyHint="search"
          className="min-h-12 w-full bg-transparent text-[1rem] outline-none placeholder:text-mute" />
        {q && <IconBtn icon={X} size={16} label={L('Effacer', 'Clear')} className="!h-9 !w-9 !bg-transparent" onClick={() => { setQ(''); input.current?.focus(); }} />}
      </div>
      <div className="divide-y divide-line/40 overflow-hidden rounded-[1.4rem] bg-card/80">
        <Row icon={LocateFixed} title={busy ? L('Localisation…', 'Locating…') : L('Utiliser ma position', 'Use my location')} sub={L('Elle reste sur ton téléphone', 'It stays on your phone')} onClick={busy ? undefined : here} />
        {list.filter((c) => !exclude || c.fr !== exclude).map((c) => (
          <Row key={`${c.fr}${c.lat}`} icon={MapPin} tint="text-mute" title={c[lang]} sub={[c.region, country(c.cc, lang)].filter(Boolean).join(', ')} onClick={() => pick(c)}
            right={<span className="text-right"><span className="block font-semibold tabular-nums">{fmtTime(now, c.tz, lang)}</span>{diff(c.tz, zone, now) !== 0 && <span className="block text-[.8125rem] text-mute">{diffLabel(diff(c.tz, zone, now), lang)}</span>}</span>} />
        ))}
      </div>
      {err && <p role="alert" className="text-[.9375rem] text-ember">{err === 'gps' ? L('Position introuvable. Cherche ta ville par son nom.', 'Location not found. Search your city by name.') : L('La liste des villes ne se charge pas. Vérifie ta connexion et réessaie.', 'The city list won’t load. Check your connection and try again.')}</p>}
      {q.trim() && ready && !list.length && <p className="px-1 text-[.9375rem] text-mute">{L('Aucune ville à ce nom. Essaie la grande ville la plus proche.', 'No city by that name. Try the nearest large city.')}</p>}
    </div>
  );
}
