// Textes traduits du code natif : galerie de widgets, Siri, Raccourcis, Centre de contrôle, autorisations.
// Le code Swift contient l'anglais ; ce script écrit les catalogues Xcode et refuse un texte oublié.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const ios = new URL('../ios/App/', import.meta.url);

const FR = {
  'Your next prayer, and the right step at the right time.': 'Ta prochaine prière, et le bon geste au bon moment.',
  'The five prayers': 'Les cinq prières', 'Tick your prayers, or follow a loved one’s times.': 'Coche tes prières, ou suis les heures d’un proche.',
  'Your places': 'Tes lieux', 'The time and next prayer of the people you love.': 'L’heure et la prochaine prière de ceux que tu aimes.',
  'The world': 'Le monde', 'Day, night, and your people on the map.': 'Le jour, la nuit, et les tiens sur la carte.',
  Verse: 'Verset', 'A verse that fits the moment, or a theme you pick.': 'Un verset qui convient au moment, ou au thème que tu choisis.',
  'Tap to count, without opening the app.': 'Touche pour compter, sans ouvrir l’app.',
  'The word of your prayer': 'Le mot de ta prière', 'One word to listen for in your next prayer.': 'Un mot à écouter dans ta prochaine prière.', 'I heard this word': 'J’ai entendu ce mot', Word: 'Mot',
  'Hijri date': 'Date hégirienne', 'The Hijri date, and the days until Ramadan.': 'La date hégirienne, et les jours avant le Ramadan.',
  'I prayed': 'J’ai prié', 'Tick the current prayer.': 'Coche la prière en cours.', 'Open the compass.': 'Ouvre la boussole.', 'Dhikr %lld': 'Dhikr %lld',
  'Tick a prayer': 'Cocher une prière', Day: 'Jour', Prayer: 'Prière', 'Count a dhikr': 'Compter un dhikr', 'Ticks the current prayer in Noor.': 'Coche la prière en cours dans Noor.', 'Opens the compass in Noor.': 'Ouvre la boussole de Noor.',
  Place: 'Lieu', 'The place this widget follows.': 'Le lieu que suit ce widget.', 'Leave empty to follow you, even when you travel.': 'Laisse vide pour qu’il te suive, même en voyage.',
  Theme: 'Thème', 'The theme of the verses shown.': 'Le thème des versets affichés.', 'Fits the moment': 'Selon le moment', Peace: 'La paix', Hope: 'L’espoir', Patience: 'La patience', Gratitude: 'La gratitude', Trust: 'La confiance', Forgiveness: 'Le pardon', 'Closeness to Allah': 'La proximité d’Allah', Guidance: 'Le chemin', Kindness: 'La bonté', Effort: 'L’effort', Family: 'La famille', Time: 'Le temps',
  'Open Noor': 'Ouvrir Noor', 'Next prayer': 'Prochaine prière', 'Tells you the next prayer, where you are or where a loved one lives.': 'Dit la prochaine prière, là où tu es ou chez un proche.',
  'Time for a loved one': 'L’heure chez un proche', 'Tells you the time and next prayer in one of your places.': 'Dit l’heure et la prochaine prière dans un de tes lieux.',
  'When to call': 'Quand appeler', 'Finds a time to call when no one is asleep or praying.': 'Trouve un moment où personne ne dort ni ne prie.',
  'A verse': 'Un verset', 'Reads a verse that fits the moment.': 'Lit un verset qui convient au moment.', 'Opens the dhikr counter.': 'Ouvre le compteur de dhikr.',
  'Ask Noor': 'Demander à Noor', 'A time, a city, or how you feel: Noor answers or finds a passage.': 'Une heure, une ville ou ce que tu ressens : Noor répond ou trouve un passage.', Question: 'Question', 'What would you like to know?': 'Que veux-tu savoir ?',
};
const SAME = new Set(['Noor', 'Dhikr', 'Qibla', 'Question']); // identiques dans les deux langues
const PHRASES = {
  'Next prayer in ${applicationName}': 'Prochaine prière dans ${applicationName}', 'Next prayer with ${applicationName}': 'Prochaine prière avec ${applicationName}', 'When is the next prayer in ${applicationName}': 'C’est quand la prochaine prière dans ${applicationName}', 'Next prayer for ${place} in ${applicationName}': 'Prochaine prière chez ${place} dans ${applicationName}',
  'I prayed in ${applicationName}': 'J’ai prié dans ${applicationName}', 'Tick my prayer in ${applicationName}': 'Coche ma prière dans ${applicationName}',
  'When to call ${place} with ${applicationName}': 'Quand appeler ${place} avec ${applicationName}', 'When to call with ${applicationName}': 'Quand appeler avec ${applicationName}',
  'What time is it for ${place} in ${applicationName}': 'Quelle heure est-il chez ${place} dans ${applicationName}', 'Time for a loved one in ${applicationName}': 'L’heure chez un proche dans ${applicationName}',
  'A verse from ${applicationName}': 'Un verset de ${applicationName}', 'Read me a verse with ${applicationName}': 'Lis-moi un verset avec ${applicationName}',
  'Ask ${applicationName}': 'Demande à ${applicationName}', 'Ask ${applicationName} a question': 'Pose une question à ${applicationName}',
  'Dhikr in ${applicationName}': 'Dhikr dans ${applicationName}', 'Count my dhikr in ${applicationName}': 'Compte mon dhikr dans ${applicationName}', 'Qibla in ${applicationName}': 'Qibla dans ${applicationName}', 'Where is the qibla with ${applicationName}': 'Où est la qibla avec ${applicationName}',
};
const PLIST = {
  NSLocationWhenInUseUsageDescription: ['Noor finds your city to calculate your prayer times and orient the qibla compass. Your location stays on your iPhone.', 'Noor trouve ta ville pour calculer tes heures de prière et orienter la boussole de la qibla. Ta position reste sur ton iPhone.'],
  // Jamais demandée : Apple l'exige parce que le module de position de Capacitor sait aussi lire la position en arrière-plan.
  NSLocationAlwaysAndWhenInUseUsageDescription: ['Noor finds your city to calculate your prayer times and orient the qibla compass. Your location stays on your iPhone.', 'Noor trouve ta ville pour calculer tes heures de prière et orienter la boussole de la qibla. Ta position reste sur ton iPhone.'],
  NSMicrophoneUsageDescription: ['Noor records the voice of someone you love reciting your prayer. It stays on your iPhone.', 'Noor enregistre la voix de quelqu’un que tu aimes en train de réciter ta prière. Elle reste sur ton iPhone.'],
  NSAlarmKitUsageDescription: ['Noor sets an alarm for Fajr that follows the sun, day after day.', 'Noor règle un réveil pour Fajr qui suit le soleil, jour après jour.'],
};

const unit = (value) => ({ stringUnit: { state: 'translated', value } });
const catalog = (entries) => `${JSON.stringify({ sourceLanguage: 'en', strings: Object.fromEntries(entries.sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, en, fr]) => [k, { extractionState: 'manual', localizations: { en: unit(en), fr: unit(fr) } }])), version: '1.0' }, null, 2)}\n`;
writeFileSync(new URL('Common/Localizable.xcstrings', ios), catalog(Object.entries(FR).map(([k, v]) => [k, k, v])));
writeFileSync(new URL('App/AppShortcuts.xcstrings', ios), catalog(Object.entries(PHRASES).map(([k, v]) => [k, k, v])));
writeFileSync(new URL('App/InfoPlist.xcstrings', ios), catalog(Object.entries(PLIST).map(([k, [en, fr]]) => [k, en, fr])));

// Contrôle : tout texte montré par iOS doit être traduit.
const code = ['App', 'Common', 'NoorWidgets'].flatMap((d) => readdirSync(new URL(`${d}/`, ios)).filter((f) => f.endsWith('.swift')).map((f) => readFileSync(new URL(`${d}/${f}`, ios), 'utf8'))).join('\n');
const seen = new Set();
for (const re of [/\.(?:configurationDisplayName|description|displayName)\("([^"]+)"\)/g, /(?:LocalizedStringResource|TypeDisplayRepresentation) = "([^"]+)"/g, /IntentDescription\("([^"]+)"\)/g, /@Parameter\(title: "([^"]+)"/g, /description: "([^"]+)"/g, /requestValueDialog: "([^"]+)"/g, /shortTitle: "([^"]+)"/g, /\.\w+: "([^"]+)"/g, /ControlWidgetButton\(action: \w+\(\)\) \{ Label\("([^"\\]+)"/g]) for (const m of code.matchAll(re)) seen.add(m[1]);
const missing = [...seen].filter((k) => !FR[k] && !SAME.has(k)), unused = Object.keys(FR).filter((k) => !seen.has(k) && k !== 'Dhikr %lld');
const spoken = [...code.matchAll(/phrases: \[(.*?)\], shortTitle/g)].flatMap((m) => [...m[1].matchAll(/"((?:[^"\\]|\\.)+)"/g)].map((x) => x[1].replace('\\(.applicationName)', '${applicationName}').replace('\\(\\.$place)', '${place}')));
const mute = spoken.filter((k) => !PHRASES[k]);
if (missing.length || mute.length) { console.error('Sans traduction :', [...missing, ...mute]); process.exit(1); }
console.log(`${Object.keys(FR).length} textes, ${spoken.length} phrases pour Siri${unused.length ? `, inutilisés : ${unused.join(' | ')}` : ''}`);
