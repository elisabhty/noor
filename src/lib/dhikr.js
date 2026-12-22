// Formules et compteur. Même ordre et mêmes règles que NoorDhikr dans ios/App/Shared/NoorState.swift.
export const DHIKR = [
  { ar: 'سُبْحَانَ ٱللَّٰهِ', tr: 'Subhan Allah', fr: 'Gloire à Allah', en: 'Glory be to Allah', target: 33 },
  { ar: 'ٱلْحَمْدُ لِلَّٰهِ', tr: 'Alhamdulillah', fr: 'Louange à Allah', en: 'Praise be to Allah', target: 33 },
  { ar: 'ٱللَّٰهُ أَكْبَرُ', tr: 'Allahu Akbar', fr: 'Allah est le plus grand', en: 'Allah is the Greatest', target: 34 },
  { ar: 'أَسْتَغْفِرُ ٱللَّٰهَ', tr: 'Astaghfirullah', fr: 'Je demande pardon à Allah', en: 'I seek Allah’s forgiveness', target: 100 },
  { ar: 'لَا إِلَٰهَ إِلَّا ٱللَّٰهُ', tr: 'La ilaha illa Allah', fr: 'Nulle divinité sauf Allah', en: 'There is no god but Allah', target: 100 },
  { ar: 'ٱللَّٰهُمَّ صَلِّ عَلَىٰ مُحَمَّدٍ', tr: 'Allahumma salli ala Muhammad', fr: 'Ô Allah, prie sur Muhammad', en: 'O Allah, send blessings on Muhammad', target: 100 },
];
export const SALAWAT = 5;

// Le compteur repart de zéro chaque jour.
export const fresh = (s, today) => (s.day === today ? s : { ...s, count: 0, day: today, finished: false, idx: s.seq ? 0 : s.idx });

// +1. Dans l'enchaînement d'après la prière (33 · 33 · 34), la formule suivante arrive toute seule.
export function plusOne(state, today) {
  let s = { ...fresh(state, today) };
  if (s.finished) s = { ...s, finished: false, idx: 0, count: 0 };
  s.total += 1; s.count += 1;
  if (s.seq && s.count >= DHIKR[s.idx].target) { if (s.idx >= 2) s.finished = true; else { s.idx += 1; s.count = 0; } }
  return s;
}
