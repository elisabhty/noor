const R = Math.PI / 180;
// Distance à vol d'oiseau, en km.
export function distance(a, b) {
  const s = Math.sin(((b.lat - a.lat) * R) / 2) ** 2 + Math.cos(a.lat * R) * Math.cos(b.lat * R) * Math.sin(((b.lng - a.lng) * R) / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(s)));
}
// Cap de départ, en degrés depuis le nord.
export function bearing(a, b) {
  const d = (b.lng - a.lng) * R;
  const y = Math.sin(d) * Math.cos(b.lat * R), x = Math.cos(a.lat * R) * Math.sin(b.lat * R) - Math.sin(a.lat * R) * Math.cos(b.lat * R) * Math.cos(d);
  return (Math.atan2(y, x) / R + 360) % 360;
}
// Point à la fraction f (0 à 1) de la route la plus courte.
export function along(a, b, f) {
  const d = distance(a, b) / 6371; if (d < 1e-6) return { lat: a.lat, lng: a.lng };
  const A = Math.sin((1 - f) * d) / Math.sin(d), B = Math.sin(f * d) / Math.sin(d);
  const x = A * Math.cos(a.lat * R) * Math.cos(a.lng * R) + B * Math.cos(b.lat * R) * Math.cos(b.lng * R);
  const y = A * Math.cos(a.lat * R) * Math.sin(a.lng * R) + B * Math.cos(b.lat * R) * Math.sin(b.lng * R);
  const z = A * Math.sin(a.lat * R) + B * Math.sin(b.lat * R);
  return { lat: Math.atan2(z, Math.hypot(x, y)) / R, lng: Math.atan2(y, x) / R };
}
const WIND = { fr: ['nord', 'nord-est', 'est', 'sud-est', 'sud', 'sud-ouest', 'ouest', 'nord-ouest'], en: ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'] };
export const compass = (deg, lang) => WIND[lang][Math.round(deg / 45) % 8];
