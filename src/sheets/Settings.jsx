import { useRef, useState } from 'react';
import { Bell, CalendarDays, Download, Ear, Globe, LayoutGrid, MapPin, Plus, RotateCcw, Trash2, Upload } from 'lucide-react';
import { useStore, set, exportData, hereOf, importData, nameOf, resetAll } from '../lib/store.js';
import { fmtTime } from '../lib/tz.js';
import useNow from '../lib/useNow.js';
import { Btn, Card, Group, Pick, Row, Seg, Sheet, Toggle, success, useL } from '../components/ui.jsx';

export default function Settings({ onClose, open }) {
  const s = useStore(), { lang } = s, L = useL(), now = useNow(), here = hereOf(s), file = useRef(null), [msg, setMsg] = useState(''), [sure, setSure] = useState(false);
  const save = async () => {
    const f = new File([exportData()], 'noor.json', { type: 'application/json' });
    if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); } catch { /* annulé */ } return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = 'noor.json'; a.click(); URL.revokeObjectURL(a.href);
  };
  const load = async (e) => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; const ok = importData(await f.text()); setMsg(ok ? L('Tes données sont revenues.', 'Your data is back.') : L('Ce fichier ne vient pas de Noor.', 'This file isn’t from Noor.')); if (ok) success(); };
  return (
    <Sheet tall title={L('Réglages', 'Settings')} onClose={onClose}>
      <div className="flex flex-col gap-6 pb-8">
        <Group title={L('Mes lieux', 'My places')} foot={L('Quand ton iPhone change de fuseau, Noor et tes widgets suivent.', 'When your iPhone changes time zone, Noor and your widgets follow.')}>
          {s.places.map((p) => <Row key={p.id} icon={MapPin} tint={p === here ? 'text-gold' : 'text-mute'} title={nameOf(p, lang)} sub={p === here ? L('Toi', 'You') : p.label ? p[lang] : undefined} value={fmtTime(now, p.tz, lang)} onClick={() => open('place', { id: p.id })} />)}
          <Row icon={Plus} title={L('Ajouter un lieu', 'Add a place')} onClick={() => open('add')} />
          <Row icon={Globe} title={L('Me suivre en voyage', 'Follow me when I travel')} right={<Toggle on={s.follow} label={L('Me suivre en voyage', 'Follow me when I travel')} onChange={(v) => set({ follow: v })} />} />
        </Group>
        <Group title={L('Au quotidien', 'Every day')}>
          <Row icon={Ear} title={L('Le mot de ta prière', 'The word of your prayer')} sub={L('Un mot à écouter à chaque fois', 'One word to listen for each time')} right={<Toggle on={s.word} label={L('Le mot de ta prière', 'The word of your prayer')} onChange={(v) => set({ word: v })} />} />
          <Row icon={LayoutGrid} title="Widgets" onClick={() => open('widgets')} />
          <Row icon={Bell} title={L('Rappels et réveil', 'Reminders and alarm')} onClick={() => open('reminders')} />
          <Row icon={CalendarDays} title={L('Calendrier et jeûnes', 'Calendar and fasting')} onClick={() => open('calendar')} />
        </Group>
        <div><p className="mb-2 px-1 text-[.875rem] font-semibold text-mute">{L('Le verset change', 'The verse changes')}</p><Seg label={L('Rythme du verset', 'Verse rhythm')} value={s.every} onChange={(v) => set({ every: v })} options={[['moment', L('Au fil du jour', 'With the day')], ['hour', L('Chaque heure', 'Hourly')], ['day', L('Chaque jour', 'Daily')]]} /></div>
        <Group title={L('Heure d’Asr', 'Asr time')}><Pick on={s.madhab !== 'hanafi'} title={L('Standard', 'Standard')} sub={L('Écoles malikite, chaféite et hanbalite', 'Maliki, Shafi and Hanbali schools')} onClick={() => set({ madhab: 'shafi' })} /><Pick on={s.madhab === 'hanafi'} title={L('Hanafite', 'Hanafi')} sub={L('Asr commence plus tard', 'Asr starts later')} onClick={() => set({ madhab: 'hanafi' })} /></Group>
        <Group title={L('Date hégirienne', 'Hijri date')}><Row title={L('Changer de jour au Maghrib', 'Change the day at Maghrib')} sub={L('Comme le veut le calendrier musulman', 'As the Muslim calendar does')} right={<Toggle on={s.sunset} label={L('Changer de jour au Maghrib', 'Change the day at Maghrib')} onChange={(v) => set({ sunset: v })} />} /></Group>
        <div><p className="mb-2 px-1 text-[.875rem] font-semibold text-mute">{L('Langue', 'Language')}</p><Seg label={L('Langue', 'Language')} value={lang} onChange={(v) => set({ lang: v })} options={[['fr', 'Français'], ['en', 'English']]} /></div>
        <Group title={L('Tes données', 'Your data')} foot={msg || L('Tout reste sur ton téléphone. Rien n’est envoyé.', 'Everything stays on your phone. Nothing is sent.')}>
          <Row icon={Download} title={L('Enregistrer une copie', 'Save a copy')} onClick={save} />
          <Row icon={Upload} title={L('Reprendre une copie', 'Restore a copy')} onClick={() => file.current.click()} />
          <Row icon={RotateCcw} title={L('Revoir l’accueil', 'See the welcome again')} onClick={() => { onClose(); set({ onboarded: false }); }} />
          <Row icon={Trash2} danger title={L('Tout effacer', 'Erase everything')} onClick={() => setSure(true)} right={<span />} />
        </Group>
        <input ref={file} type="file" accept="application/json,.json" className="hidden" onChange={load} />
        {sure && <Card className="!bg-ember/15"><p className="font-semibold">{L('Effacer tes lieux, ton suivi et tes versets gardés ?', 'Erase your places, tracking and saved verses?')}</p><p className="mt-1 text-[.9375rem] text-mute">{L('Impossible de revenir en arrière.', 'This can’t be undone.')}</p><div className="mt-4 flex gap-3"><Btn kind="soft" className="flex-1" onClick={() => setSure(false)}>{L('Garder', 'Keep')}</Btn><Btn className="flex-1 !bg-ember" onClick={() => { resetAll(); onClose(); }}>{L('Effacer', 'Erase')}</Btn></div></Card>}
        <p className="copy px-1 text-[.8125rem] leading-relaxed text-mute">{L('Texte arabe : Noble Qur’an Encyclopedia, via quran-json. Traduction : Muhammad Hamidullah. Heures de prière : bibliothèque Adhan. Villes : GeoNames (CC BY 4.0). Carte : Natural Earth. Police : Amiri Quran. Les heures sont calculées : en cas de doute, suis ta mosquée.', 'Arabic text: Noble Qur’an Encyclopedia, via quran-json. Translation: Saheeh International. Prayer times: Adhan library. Cities: GeoNames (CC BY 4.0). Map: Natural Earth. Font: Amiri Quran. Times are calculated: if in doubt, follow your mosque.')}</p>
      </div>
    </Sheet>
  );
}
