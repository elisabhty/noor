// Liens noor://… ouverts par les widgets, Siri, les notifications et la Dynamic Island. Seules ces adresses sont acceptées.
const TABS = ['today', 'quran', 'prayers', 'learn', 'dhikr'];
const SHEETS = ['world', 'light', 'calendar', 'reminders', 'qibla', 'flight', 'ask', 'settings', 'journey', 'add', 'widgets', 'word', 'pray', 'wudu', 'doubts', 'voices', 'imam', 'words'];
export function parseLink(url) {
  const m = /^(?:noor:\/\/|#)([a-z]+)(?:\/([\w:-]{1,40}))?(?:\?(.*))?$/i.exec(url || ''); if (!m) return null;
  const [, name, arg] = m, q = new URLSearchParams(m[3] || '');
  if (name === 'quran' && /^\d{1,3}(:\d{1,3})?$/.test(arg || '')) { const [id, verse] = arg.split(':').map(Number); if (id >= 1 && id <= 114) return { tab: 'quran', surah: { id, verse } }; }
  if (name === 'dhikr') return { tab: 'dhikr', seq: q.get('seq') === '1', salawat: q.get('salawat') === '1' };
  if (TABS.includes(name)) return { tab: name };
  if (name === 'read' && ['night', 'morning', 'evening'].includes(arg)) return { sheet: 'read', props: { id: arg, doneKey: q.get('key') || '' } };
  if ((name === 'place' || name === 'calibrate') && arg) return { sheet: name, props: { id: arg } };
  if (name === 'calendar') return { sheet: 'calendar', props: arg === 'fasting' ? { tab: 'fasting' } : {} };
  if (name === 'ask') return { sheet: 'ask', props: { first: (q.get('q') || '').slice(0, 120) } };
  if (SHEETS.includes(name)) return { sheet: name, props: {} };
  return null;
}
