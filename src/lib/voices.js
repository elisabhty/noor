// Les voix de la famille : un parent, un grand-parent ou un imam enregistre une phrase, et c'est elle qu'on entend en apprenant.
// Tout reste dans le téléphone. On peut envoyer ses voix à un proche dans un seul fichier, sans serveur.
import { useSyncExternalStore } from 'react';
import { PHRASES } from './salah.js';

let db = null, list = {}, base = {}, snap = {}, ready = null;
const BUILT_IN = false; // passer à true quand public/voix.json existe
const unpack = (i) => { const raw = atob(i.data), a = new Uint8Array(raw.length); for (let k = 0; k < raw.length; k++) a[k] = raw.charCodeAt(k); return new Blob([a], { type: i.type }); };
const subs = new Set(), tell = () => { snap = { ...base, ...list }; subs.forEach((f) => f()); };
const open = () => (db ||= new Promise((ok, no) => { const r = indexedDB.open('noor-voix', 1); r.onupgradeneeded = () => r.result.createObjectStore('v', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }));
const run = async (mode, f) => { const d = await open(); return new Promise((ok, no) => { const t = d.transaction('v', mode), r = f(t.objectStore('v')); t.oncomplete = () => ok(r?.result); t.onerror = () => no(t.error); }); };
export const loadVoices = () => (ready ||= Promise.all([
  run('readonly', (s) => s.getAll()).then((all) => { list = Object.fromEntries(all.map((x) => [x.id, x])); tell(); }).catch(() => {}),
  // La voix livrée avec l'app : un fichier enregistré depuis « La voix des miens » par un vrai récitant, posé dans public/voix.json et annoncé ici.
  BUILT_IN && fetch('./voix.json').then((r) => r.json()).then((x) => { for (const i of x.items) base[i.id] = { id: i.id, by: i.by, ms: i.ms, blob: unpack(i), base: true }; tell(); }).catch(() => {}),
]));
export const useVoices = () => useSyncExternalStore((f) => { subs.add(f); loadVoices(); return () => subs.delete(f); }, () => snap);
export async function saveVoice(id, blob, by, ms = 0) { const x = { id, blob, by: by || '', ms, at: Date.now() }; await run('readwrite', (s) => s.put(x)); list[id] = x; tell(); }
export async function removeVoice(id) { await run('readwrite', (s) => s.delete(id)); delete list[id]; tell(); }

// --- Écouter
let audio = null, url = '', now = '', onEnd = null;
const heardBy = new Set(), setNow = (id) => { now = id; heardBy.forEach((f) => f()); };
export const usePlaying = () => useSyncExternalStore((f) => { heardBy.add(f); return () => heardBy.delete(f); }, () => now);
export function stopVoice() { if (audio) { audio.pause(); audio.src = ''; audio = null; URL.revokeObjectURL(url); } if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel(); const f = onEnd; onEnd = null; if (now) setNow(''); f?.(); }
export function playVoice(id) {
  stopVoice(); const x = snap[id]; if (!x) return Promise.resolve(false);
  return new Promise((ok) => { url = URL.createObjectURL(x.blob); audio = new Audio(url); onEnd = () => ok(true); audio.onended = stopVoice; audio.onerror = stopVoice; setNow(id); audio.play().catch(stopVoice); });
}
// La voix arabe du téléphone, pour les formules seulement. Jamais pour le Coran : un verset s'apprend d'une vraie personne.
const arabic = () => (typeof speechSynthesis === 'undefined' ? null : speechSynthesis.getVoices().find((v) => v.lang?.toLowerCase().startsWith('ar')) || null);
if (typeof speechSynthesis !== 'undefined') speechSynthesis.addEventListener?.('voiceschanged', () => tell());
export const canSpeak = (id) => !PHRASES[id]?.quran && !!arabic();
export function speak(id, text) {
  stopVoice(); const v = arabic(); if (!v) return Promise.resolve(false);
  return new Promise((ok) => { const u = new SpeechSynthesisUtterance(text); u.voice = v; u.lang = v.lang; u.rate = 0.7; onEnd = () => ok(true); u.onend = stopVoice; u.onerror = stopVoice; setNow(id); speechSynthesis.speak(u); });
}

// --- Enregistrer
export const canRecord = () => typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;
export async function record(onStop, max = 90) {
  stopVoice();
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
  const type = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find((t) => MediaRecorder.isTypeSupported(t)), rec = new MediaRecorder(stream, type ? { mimeType: type } : undefined), bits = [];
  let drop = false, timer, from = Date.now();
  rec.ondataavailable = (e) => { if (e.data.size) bits.push(e.data); };
  rec.onstop = () => { clearTimeout(timer); stream.getTracks().forEach((t) => t.stop()); onStop(drop || !bits.length ? null : new Blob(bits, { type: (rec.mimeType || type || 'audio/mp4').split(';')[0] }), Date.now() - from); };
  rec.start(); from = Date.now(); timer = setTimeout(() => rec.state !== 'inactive' && rec.stop(), max * 1000);
  return { stop: () => rec.state !== 'inactive' && rec.stop(), cancel: () => { drop = true; if (rec.state !== 'inactive') rec.stop(); } };
}

// --- Transmettre
const b64 = (blob) => new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.readAsDataURL(blob); });
export async function voicesFile() {
  const items = []; for (const x of Object.values(list)) items.push({ id: x.id, by: x.by, ms: x.ms, type: x.blob.type, data: await b64(x.blob) });
  return new File([JSON.stringify({ app: 'noor-voix', version: 1, items })], 'noor-voix.json', { type: 'application/json' });
}
export async function takeVoices(text) {
  let x; try { x = JSON.parse(text); } catch { return 0; }
  if (x?.app !== 'noor-voix' || !Array.isArray(x.items)) return 0;
  let n = 0;
  for (const i of x.items.slice(0, 40)) {
    if (!PHRASES[i.id] || !/^audio\/[\w.+-]+$/.test(i.type || '') || typeof i.data !== 'string' || i.data.length > 6e6) continue;
    try { await saveVoice(i.id, unpack(i), String(i.by || '').slice(0, 24), Math.min(180000, Number(i.ms) || 0)); n++; } catch { /* un son abîmé n'empêche pas les autres */ }
  }
  return n;
}
export async function shareFile(file, title) {
  if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], title }); return true; } catch { return false; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); return true;
}
