// Contours des terres (Natural Earth 1:110m, domaine public) en listes de points, pour la carte de l'app et celle des widgets.
// Chaque anneau : [x, y, x, y…] en dixièmes de degré, x de 0 à 3600 (180° O → 180° E), y de 0 à 1800 (90° N → 90° S).
import { readFileSync, writeFileSync } from 'node:fs';
import { feature } from 'topojson-client';
const topo = JSON.parse(readFileSync(new URL('../node_modules/world-atlas/land-110m.json', import.meta.url)));
const geo = feature(topo, topo.objects.land), rings = [];
for (const f of geo.features ?? [geo]) for (const poly of f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates) for (const ring of poly) {
  if (ring.every(([, lat]) => lat < -58)) continue;
  const out = []; let px = null, py = null, turn = 0, last = null;
  for (const [lng, lat] of ring) {
    // Un contour qui passe la ligne de changement de date continue au-delà du bord au lieu de traverser toute la carte.
    if (last !== null) { if (lng - last > 180) turn -= 3600; else if (last - lng > 180) turn += 3600; } last = lng;
    const x = Math.round((lng + 180) * 10) + turn, y = Math.round((90 - lat) * 10); if (px !== null && Math.hypot(x - px, y - py) < 6) continue; out.push(x, y); px = x; py = y;
  }
  if (out.length < 8) continue;
  const xs = out.filter((_, i) => i % 2 === 0), copy = (d) => out.map((v, i) => (i % 2 ? v : v + d));
  rings.push(out); if (Math.min(...xs) < 0) rings.push(copy(3600)); if (Math.max(...xs) > 3600) rings.push(copy(-3600));
}
const json = JSON.stringify(rings);
writeFileSync(new URL('../src/data/land.json', import.meta.url), json);
writeFileSync(new URL('../ios/App/NoorWidgets/Data/land.json', import.meta.url), json);
console.log(rings.length, 'contours,', rings.reduce((n, r) => n + r.length / 2, 0), 'points,', json.length, 'octets');
