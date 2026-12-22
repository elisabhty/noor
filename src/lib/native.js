// Pont vers iOS (App Group partagé avec les widgets, Dynamic Island, rappels, réveil, boussole).
// Dans un navigateur, tout retombe sur un comportement neutre : l'app reste utilisable.
import { Capacitor, registerPlugin } from '@capacitor/core';

const Bridge = registerPlugin('NoorBridge');
export const isNative = Capacitor.isNativePlatform();
const safe = async (f, fallback) => { if (!isNative) return fallback; try { return await f(); } catch (e) { console.warn('NoorBridge', e?.message || e); return fallback; } };

export const pushShared = (items) => safe(() => Bridge.setItems({ items: Object.fromEntries(Object.entries(items).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)])) }));
export const readShared = async (keys) => (await safe(() => Bridge.getItems({ keys }), { items: {} }))?.items || {};
export const startIsland = () => safe(() => Bridge.startIsland(), { ok: false, reason: 'web' });
export const stopIsland = () => safe(() => Bridge.stopIsland());
// Rappels : l'iPhone les programme seul, à partir des réglages partagés. Renvoie { ok, count, alarm }.
export const planReminders = (ask = false) => safe(() => Bridge.planReminders({ ask }), { ok: false, reason: 'web' });
export const remindAt = (at, title, body, url) => safe(() => Bridge.remindAt({ at: Math.round(+at / 1000), title, body, url }), { ok: false, reason: 'web' });
export const capabilities = () => safe(() => Bridge.capabilities(), { alarm: false, understand: false, denied: false });
export const openSettings = () => safe(() => Bridge.openSettings());
// Sur les iPhone avec Apple Intelligence : comprendre une phrase libre et la ranger dans un de nos thèmes. Rien ne sort du téléphone.
export const understand = (text, topics) => safe(() => Bridge.understand({ text, topics }), { topic: null });

// Boussole : le nord géographique. onHeading({ deg, accuracy }). Renvoie une fonction d'arrêt, ou null si c'est impossible.
export async function watchHeading(onHeading) {
  if (isNative) {
    try { const h = await Bridge.addListener('heading', onHeading); await Bridge.startHeading(); return () => { h.remove(); Bridge.stopHeading().catch(() => {}); }; } catch { return null; }
  }
  if (typeof DeviceOrientationEvent === 'undefined') return null;
  try { if (DeviceOrientationEvent.requestPermission && (await DeviceOrientationEvent.requestPermission()) !== 'granted') return null; } catch { return null; }
  let seen = false;
  const f = (e) => { const deg = e.webkitCompassHeading ?? (e.absolute && e.alpha != null ? 360 - e.alpha : null); if (deg != null) { seen = true; onHeading({ deg, accuracy: e.webkitCompassAccuracy ?? 15 }); } };
  addEventListener('deviceorientationabsolute', f); addEventListener('deviceorientation', f);
  const stop = () => { removeEventListener('deviceorientationabsolute', f); removeEventListener('deviceorientation', f); };
  await new Promise((r) => setTimeout(r, 900));
  if (!seen) { stop(); return null; }
  return stop;
}
// Garder l'écran allumé pendant une prière guidée ou les ablutions.
let lock = null;
export async function keepAwake(on) {
  if (isNative) { safe(() => Bridge.keepAwake({ on })); return; }
  try { if (on) lock = await navigator.wakeLock?.request('screen'); else { await lock?.release(); lock = null; } } catch { /* pas grave : l'écran suivra son réglage */ }
}
// Compteur de prosternations : l'iPhone posé à plat sent qu'on s'approche (capteur de proximité). Renvoie une fonction d'arrêt, ou null.
export async function watchSujud(onSujud) {
  if (!isNative) return null;
  try { const h = await Bridge.addListener('sujud', onSujud), r = await Bridge.startSujud(); if (!r?.ok) { h.remove(); return null; } return () => { h.remove(); Bridge.stopSujud().catch(() => {}); }; } catch { return null; }
}
export const onWidgetChange = (f) => { if (isNative) Bridge.addListener('widget', f).catch?.(() => {}); };
// Adresse à ouvrir : notification touchée, Siri, action rapide de l'icône.
export const onOpenLink = (f) => { if (isNative) Bridge.addListener('open', ({ url }) => f(url)).catch?.(() => {}); };
