import { useState } from 'react';
import { AlarmClock, Mic, SlidersHorizontal } from 'lucide-react';
import { useStore, set, hereOf, nameOf, others, refreshIsland } from '../lib/store.js';
import { isNative } from '../lib/native.js';
import useNow from '../lib/useNow.js';
import { CalendarSmall, DhikrSmall, IslandPreview, LockPreview, PlacesMedium, PrayersMedium, SmartMedium, SmartSmall, VerseMedium, WordMedium, WorldMedium, usePreview } from '../components/Previews.jsx';
import { Btn, Card, Sheet, Toggle, useL } from '../components/ui.jsx';

// Le widget proposé en premier suit ce que tu as dit vouloir, et tes lieux.
function order(s) {
  const w = s.wants, first = others(s).length ? 'places' : w.includes('want2') ? 'prayers' : w.includes('want1') ? 'verse' : w.includes('want4') ? 'dhikr' : 'noor';
  return [...new Set(['noor', first, 'word', 'places', 'prayers', 'world', 'verse', 'small'])].filter((x) => x !== 'dhikr');
}

export default function Widgets({ open, onClose }) {
  const s = useStore(), { lang } = s, L = useL(), now = useNow(30000), x = usePreview(now), [msg, setMsg] = useState(''), away = others(s)[0];
  async function island(on) {
    setMsg('');
    if (on && !isNative) return setMsg(L('La Dynamic Island s’active depuis l’app iPhone.', 'Turn the Dynamic Island on from the iPhone app.'));
    if (on && !hereOf(s)) return open('add');
    set({ liveActivity: on }); const r = await refreshIsland();
    if (on && !r?.ok) { set({ liveActivity: false }); setMsg(L('Les activités en direct sont coupées pour Noor. Active-les dans Réglages, Noor.', 'Live Activities are off for Noor. Turn them on in Settings, Noor.')); }
  }
  const all = {
    noor: [L('Noor', 'Noor'), L('Le bon geste au bon moment : prière, dhikr, sourate du vendredi, iftar. Le ciel suit celui d’au-dessus de toi.', 'The right step at the right time: prayer, dhikr, Friday’s surah, iftar. The sky matches the one above you.'), <><SmartSmall x={x} /><CalendarSmall x={x} /><SmartMedium x={x} /></>],
    word: [L('Le mot de ta prière', 'The word of your prayer'), L('Un mot à écouter dans la prochaine. Touche « Entendu », et le suivant arrive.', 'One word to listen for in the next one. Tap “Heard it” and the next word comes.'), <WordMedium x={x} />],
    places: [L('Tes lieux', 'Your places'), L('L’heure et la prochaine prière de chacun, d’un coup d’œil.', 'Everyone’s time and next prayer at a glance.'), <PlacesMedium x={x} />],
    prayers: [L('Les cinq prières', 'The five prayers'), L('Coche sans ouvrir l’app. Chaque widget peut suivre un lieu différent.', 'Tick without opening the app. Each widget can follow a different place.'), <PrayersMedium x={x} />],
    world: [L('Le monde', 'The world'), L('Le jour, la nuit, et les tiens sur la carte.', 'Day, night, and your people on the map.'), <WorldMedium x={x} />],
    verse: [L('Verset', 'Verse'), L('Il change selon le moment, ou suit le thème que tu choisis.', 'It changes with the moment, or follows a theme you pick.'), <VerseMedium x={x} />],
    small: [L('Dhikr et écran verrouillé', 'Dhikr and Lock Screen'), L('Compte sur l’écran d’accueil. Garde la prochaine prière sous l’heure.', 'Count from the Home Screen. Keep the next prayer under the clock.'), <><DhikrSmall x={x} /><div className="flex flex-col justify-center rounded-[24px] bg-card/80 p-4 text-[.875rem] leading-snug text-mute">{L('Trois formats pour l’écran verrouillé, plus un mode plein écran avec iOS 27.', 'Three Lock Screen formats, plus a full-page one with iOS 27.')}</div><LockPreview x={x} /></>],
  };
  return (
    <Sheet tall title="Widgets" sub={L('En voyage, ils passent à l’heure du lieu où tu arrives.', 'When you travel, they switch to the time where you land.')} onClose={onClose}>
     <div className="mx-auto max-w-[28rem] pb-8">
      {order(s).map((k) => { const [t, d, el] = all[k]; return <section key={k} className="mt-7"><h2 className="text-[1.25rem] font-bold">{t}</h2><p className="mb-3 mt-0.5 leading-snug text-mute">{d}</p><div className="grid grid-cols-2 gap-3">{el}</div></section>; })}

      <section className="mt-8"><div className="mb-3 flex items-center justify-between gap-4"><div><h2 className="text-[1.25rem] font-bold">Dynamic Island</h2><p className="mt-0.5 leading-snug text-mute">{L('Le compte à rebours reste en haut de l’écran et sur l’écran verrouillé.', 'The countdown stays at the top of the screen and on the Lock Screen.')}</p></div><Toggle on={s.liveActivity} label="Dynamic Island" onChange={island} /></div>
        <IslandPreview x={x} />{msg && <p role="status" className="mt-3 leading-snug text-ember">{msg}</p>}</section>

      <section className="mt-8"><h2 className="mb-3 text-[1.25rem] font-bold">{L('Ajouter un widget', 'Add a widget')}</h2>
        <Card><ol className="flex flex-col gap-3">{[L('Appuie longuement sur l’écran d’accueil.', 'Touch and hold the Home Screen.'), L('Touche Modifier, puis Ajouter un widget.', 'Tap Edit, then Add Widget.'), L('Cherche Noor et choisis une taille.', 'Search Noor and pick a size.')].map((t, i) => <li key={t} className="flex gap-3 leading-snug"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gold text-[.8125rem] font-bold text-night">{i + 1}</span>{t}</li>)}</ol>
          <p className="mt-4 flex gap-3 border-t border-line/40 pt-4 leading-snug text-mute"><SlidersHorizontal size={20} className="shrink-0 text-gold" aria-hidden />{L('Un appui long sur le widget, puis Modifier le widget : tu choisis le lieu ou le thème.', 'Touch and hold the widget, then Edit Widget: pick its place or theme.')}</p></Card></section>
      <section className="mt-8 pb-4"><h2 className="mb-3 text-[1.25rem] font-bold">{L('Sans les mains', 'Hands-free')}</h2>
        <Card className="flex flex-col gap-3">{[L('« Dis Siri, prochaine prière dans Noor »', '“Hey Siri, next prayer in Noor”'), L('« Dis Siri, j’ai prié dans Noor »', '“Hey Siri, I prayed in Noor”'), away ? L(`« Dis Siri, quand appeler ${nameOf(away, 'fr')} avec Noor »`, `“Hey Siri, when to call ${nameOf(away, 'en')} with Noor”`) : L('« Dis Siri, un verset de Noor »', '“Hey Siri, a verse from Noor”')].map((t) => <p key={t} className="flex gap-3 leading-snug"><Mic size={20} className="shrink-0 text-gold" aria-hidden />{t}</p>)}
          <p className="border-t border-line/40 pt-3 leading-snug text-mute">{L('Les mêmes gestes vont sur le bouton Action et dans le Centre de contrôle.', 'The same actions work on the Action button and in Control Center.')}</p></Card>
        <Btn kind="soft" className="mt-4 w-full" onClick={() => open('reminders')}><AlarmClock size={18} aria-hidden />{L('Rappels et réveil', 'Reminders and alarm')}</Btn></section>
     </div>
    </Sheet>
  );
}
