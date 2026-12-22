// Position du soleil (algorithme de la NOAA, précis à quelques centièmes de degré) : sert au ciel, à la course
// du soleil, à la carte du monde, à la qibla sans boussole et aux prières en vol.
import sky from '../data/sky.json' with { type: 'json' };

const R = Math.PI / 180;
const wrap = (x, n) => ((x % n) + n) % n;

// Le point de la Terre où le soleil est au zénith.
export function subsolar(date) {
  const jd = +date / 86400000 + 2440587.5, T = (jd - 2451545) / 36525;
  const L0 = wrap(280.46646 + T * (36000.76983 + T * 0.0003032), 360);
  const M = 357.52911 + T * (35999.05029 - 0.0001537 * T);
  const e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T);
  const C = Math.sin(M * R) * (1.914602 - T * (0.004817 + 0.000014 * T)) + Math.sin(2 * M * R) * (0.019993 - 0.000101 * T) + Math.sin(3 * M * R) * 0.000289;
  const om = 125.04 - 1934.136 * T;
  const lam = L0 + C - 0.00569 - 0.00478 * Math.sin(om * R);
  const eps = 23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60 + 0.00256 * Math.cos(om * R);
  const dec = Math.asin(Math.sin(eps * R) * Math.sin(lam * R)) / R;
  const y = Math.tan((eps / 2) * R) ** 2;
  const eot = (4 / R) * (y * Math.sin(2 * L0 * R) - 2 * e * Math.sin(M * R) + 4 * e * y * Math.sin(M * R) * Math.cos(2 * L0 * R)
    - 0.5 * y * y * Math.sin(4 * L0 * R) - 1.25 * e * e * Math.sin(2 * M * R));
  const minutes = wrap(+date / 60000, 1440);
  const lng = wrap(-(minutes + eot - 720) / 4 + 180, 360) - 180;
  return { lat: dec, lng, eot };
}

export function sunAt(date, lat, lng, s = subsolar(date)) {
  const H = (lng - s.lng) * R, p = lat * R, d = s.lat * R;
  const sinAlt = Math.sin(p) * Math.sin(d) + Math.cos(p) * Math.cos(d) * Math.cos(H);
  const alt = Math.asin(Math.max(-1, Math.min(1, sinAlt))) / R;
  const az = wrap(Math.atan2(-Math.cos(d) * Math.sin(H), Math.sin(d) * Math.cos(p) - Math.cos(d) * Math.sin(p) * Math.cos(H)) / R, 360);
  return { alt, az, dec: s.lat, hour: wrap(H / R + 180, 360) - 180 };
}

// Couleurs du ciel selon la hauteur du soleil : [haut, milieu, horizon].
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (c) => `#${c.map((x) => Math.round(x).toString(16).padStart(2, '0')).join('')}`;
export function skyAt(alt) {
  let i = 0; while (i < sky.length - 2 && alt > sky[i + 1][0]) i++;
  const [a, ...ca] = sky[i], [b, ...cb] = sky[i + 1];
  const k = Math.max(0, Math.min(1, (alt - a) / (b - a)));
  return ca.map((c, j) => { const x = rgb(c), y = rgb(cb[j]); return hex(x.map((v, n) => v + (y[n] - v) * k)); });
}
export const skyCss = (alt) => { const [a, b, c] = skyAt(alt); return `linear-gradient(180deg, ${a} 0%, ${b} 58%, ${c} 100%)`; };
