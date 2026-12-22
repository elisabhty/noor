// Recherche mondiale hors ligne : 28 000 villes (GeoNames), chargées seulement quand on en a besoin.
import zones from '../data/zones.json' with { type: 'json' };
import { distance } from './geo.js';

export const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/['’`-]/g, ' ').replace(/[^a-z0-9\u0621-\u064a ]+/g, ' ').replace(/\s+/g, ' ').trim();
const regionName = { fr: null, en: null };
export function country(cc, lang) {
  try { regionName[lang] ||= new Intl.DisplayNames([lang], { type: 'region' }); return regionName[lang].of(cc); } catch { return cc; }
}

let list = null, loading = null;
const exact = new Map(); // nom exact → la plus grande ville qui le porte
export function parse(text) {
  list = text.split('\n').map((line) => {
    const [fr, en, cc, lat, lng, z, region, alt] = line.split('|');
    const names = [norm(fr), en && norm(en), ...(alt ? alt.split(';').map(norm) : [])].filter(Boolean);
    const c = { fr, en: en || fr, cc, lat: +lat, lng: +lng, tz: zones.names[z], region, names };
    for (const n of names) if (!exact.has(n)) exact.set(n, c);
    return c;
  });
  return list;
}
export async function loadCities(read = () => fetch('./cities.txt').then((r) => r.text())) {
  if (list) return list;
  loading ||= read().then(parse).catch((e) => { loading = null; throw e; });
  return loading;
}
export const citiesReady = () => !!list;
export const exactCity = (q) => exact.get(q.replace(/^st /, 'saint ').replace(/^ste /, 'sainte ')) || null;

// Une lettre de travers ne doit pas bloquer (« Casablnca »).
export function near(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return false;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i), before = null;
  for (let i = 1; i <= a.length; i++) {
    const row = [i]; let best = i;
    for (let j = 1; j <= b.length; j++) {
      let v = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (before && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, before[j - 2] + 1);
      row[j] = v; best = Math.min(best, v);
    }
    if (best > max) return false;
    before = prev; prev = row;
  }
  return prev[b.length] <= max;
}

const countryKeys = new Map();
const countryKey = (cc) => { if (!countryKeys.has(cc)) countryKeys.set(cc, `${norm(country(cc, 'fr') || '')} ${norm(country(cc, 'en') || '')}`); return countryKeys.get(cc); };

export function searchCities(query, limit = 8) {
  if (!list) return [];
  const q = norm(query).replace(/^st /, 'saint ').replace(/^ste /, 'sainte ').replace(/ st /g, ' saint ');
  if (!q) return [];
  const found = [];
  const words = q.split(' ');
  for (let i = 0; i < list.length; i++) {
    const c = list[i]; let s = 0;
    for (const n of c.names) {
      if (n === q) s = Math.max(s, 100); else if (n.startsWith(q)) s = Math.max(s, 80); else if (n.includes(` ${q}`)) s = Math.max(s, 50);
    }
    if (!s && words.length > 1) {
      // « saint denis reunion », « alger algerie » : la fin peut être le pays ou la région.
      for (let k = words.length - 1; k > 0 && !s; k--) {
        const name = words.slice(0, k).join(' '), rest = words.slice(k).join(' ');
        if (c.names.some((n) => n === name || n.startsWith(name)) && (countryKey(c.cc).includes(rest) || norm(c.region || '').includes(rest))) s = c.names.includes(name) ? 95 : 70;
      }
    }
    if (s) found.push([s - Math.min(20, Math.log2(i + 2)), c]);
  }
  if (!found.length && q.length >= 4) {
    const max = q.length >= 8 ? 2 : 1;
    for (let i = 0; i < list.length && found.length < 40; i++) if (list[i].names.some((n) => (n[0] === q[0] || i < 2500) && near(n, q, max))) found.push([40 - Math.log2(i + 2), list[i]]);
  }
  return found.sort((a, b) => b[0] - a[0]).slice(0, limit).map((x) => x[1]);
}

// La ville connue la plus proche d'un point (et sa distance en km).
export function nearestCity(lat, lng) {
  let best = null, d = Infinity;
  for (const c of list || []) { if (Math.abs(c.lat - lat) > 6) continue; const x = distance(c, { lat, lng }); if (x < d) { d = x; best = c; } }
  return best && { city: best, km: d };
}
