import { useMemo } from 'react';
import { Check, ChevronDown, ChevronRight, LayoutGrid, MapPin, Plus, Search, Settings2, X } from 'lucide-react';
import { useStore, set, cityOf, contextOf, editPlace, hereOf, hideMoment, isGuess, lightOf, nameOf, others, paused, setDhikr, setHere, toggleMark, togglePause, today, addPlace, finish } from '../lib/store.js';
import { cardFor, ramadanNow } from '../lib/cards.js';
import { FIVE, dayTimes, fiveOf, hijriNow, stateAt } from '../lib/prayer.js';
import { prayerName } from '../lib/moments.js';
import { pickVerse } from '../lib/verses.js';
import { hijriLabel, upcoming } from '../lib/hijri.js';
import { journey, unlockedDays } from '../lib/journey.js';
import { skyAt, sunAt } from '../lib/sun.js';
import { addDays, civil, diff, diffLabel, fmtDate, fmtLeft, fmtTime, keyOf, phoneZone, zoneCity } from '../lib/tz.js';
import useNow from '../lib/useNow.js';
import Noor from '../components/Noor.jsx';
import Sky, { Night, skyOf } from '../components/Sky.jsx';
import { LessonCard, WordCard } from '../components/Learning.jsx';
import { isLearning } from '../lib/salah.js';
import { VerseActions, VerseBody } from '../components/Verse.jsx';
import { MomentIcon } from '../components/icons.jsx';
import { Btn, Card, IconBtn, Label, success, tick, useL } from '../components/ui.jsx';

export const WHY = {
  A: ['Pour l’aube', 'For dawn'], M: ['Pour ce matin', 'For this morning'], N: ['Pour la mi-journée', 'For midday'], P: ['Pour cet après-midi', 'For this afternoon'], S: ['Pour ce soir', 'For this evening'], K: ['Pour la nuit', 'For the night'],
  mine: ['Pour ton parcours', 'For your journey'], day: ['Verset du jour', 'Verse of the day'], theme: ['Verset', 'Verse'], friday: ['Pour le vendredi', 'For Friday'], ramadan: ['Pour le Ramadan', 'For Ramadan'], lastten: ['Pour ces dix nuits', 'For these ten nights'], eid: ['Pour l’Aïd', 'For Eid'], hajj: ['Pour ces jours du Hajj', 'For the days of Hajj'],
};
export const isNight = (p, now) => { const h = civil(now, p.tz).h; return h >= 22 || h < 5; };

// Une rangée de cinq prières. On touche le rond pour cocher.
export function FiveRow({ place, now, day }) {
  const s = useStore(), { lang } = s, L = useL(), key = keyOf(day), st = stateAt(place, now, s.madhab), rest = paused(s);
  return (
    <div className="grid grid-cols-5">
      {fiveOf(place, day, s.madhab).map((p) => {
        const on = !!s.marks[key]?.[p.key], due = p.at <= now, cur = st.current?.key === p.key && +st.current.at === +p.at, next = +st.next.at === +p.at, time = fmtTime(p.at, place.tz, lang);
        return (
          <button key={p.key} type="button" disabled={!due} aria-pressed={due ? on : undefined}
            onClick={() => { if (on) tick(); else success(); toggleMark(key, p.key); }} className="press flex flex-col items-center gap-1 rounded-2xl py-2 disabled:opacity-100">
            <span className={`text-[min(.8125rem,4vw)] font-semibold ${next ? 'text-gold' : 'text-cream/90'}`}>{prayerName(p.key, lang)}</span>
            <span className={`text-[min(.9375rem,4.4vw)] font-bold tabular-nums ${next ? 'text-gold' : ''}`}>{' '}{time.replace(/ [AP]M/, '')}</span>
            {due && <span className="sr-only">, {on ? L('faite', 'done') : L('à cocher', 'not ticked')}</span>}
            <span className={`mt-0.5 flex h-7 w-7 items-center justify-center rounded-full ${on ? 'pop bg-gold text-night' : due && !rest ? `border-2 ${cur ? 'border-gold bg-gold/15' : 'border-cream/55'}` : ''}`}>{on ? <Check size={16} strokeWidth={3.5} aria-hidden /> : due ? null : <span className={`h-1.5 w-1.5 rounded-full ${next ? 'bg-gold' : 'bg-cream/45'}`} />}</span>
          </button>
        );
      })}
    </div>
  );
}

export default function Today({ open, goTab, goSurah }) {
  const s = useStore(), { lang } = s, L = useL(), now = useNow(15000), here = hereOf(s), k = today(s), light = lightOf(s, k), rest = others(s);
  const verse = useMemo(() => here && pickVerse({ place: here, date: now, every: s.every, reason: s.reason, madhab: s.madhab, adjust: s.adjust, lang }), [here, s.every, s.reason, s.madhab, s.adjust, lang, Math.floor(now / 60000)]); // eslint-disable-line
  if (!here) return <Empty open={open} />;
  const st = stateAt(here, now, s.madhab), h = hijriNow(here, now, { adjust: s.adjust, sunset: s.sunset, madhab: s.madhab }), day = civil(now, here.tz), card = cardFor(s, now), away = here.tz !== phoneZone();
  const plan = journey(s.reason), todo = plan.days.findIndex((_, i) => i < unlockedDays(s.journeyStart, k) && !s.journeyDone.includes(i)), fasting = ramadanNow(here, st, s) && !paused(s), event = upcoming(addDays(day, 1), s.adjust).find((x) => x.e.id !== 'tasua'), pz = paused(s);
  // Dans le quart d'heure qui suit l'adhan, la prière en cours passe devant la suivante.
  const on = !pz && st.current && now - st.current.at < 15 * 60000 && !s.marks[keyOf(civil(st.current.at, here.tz))]?.[st.current.key] ? st.current : null;
  const mood = light >= 1 || on ? 'wow' : isNight(here, now) ? 'sleepy' : pz ? 'calm' : 'happy';
  return (
    <div>
      <header className="relative -mx-5 overflow-hidden rounded-b-[2.2rem]" style={{ background: skyOf(here, now) }}>
        <Night place={here} date={now} inset />
        <div className="relative px-5 safe-top">
          <button type="button" onClick={() => { tick(); open('light'); }} aria-label={L('Ta lumière : voir ta semaine', 'Your light: see your week')} className="hang absolute right-[70px] top-0 z-10"><Noor size={92} cord={62} light={light} mood={mood} /></button>
          <div className="flex items-start justify-between">
            <button type="button" className="max-w-[62%] text-left" onClick={() => { tick(); open('calendar'); }}>
              <span className="block text-[.9375rem] font-semibold text-cream/85">{L('As-salâmu ʿalaykum', 'As-salamu alaykum')}{s.name.trim() ? `, ${s.name.trim()}` : ''}</span>
              <span className="block text-[1.35rem] font-bold leading-tight">{hijriLabel(h, lang)}</span>
              <span className="block text-[.9375rem] text-cream/85">{fmtDate(now, here.tz, lang)}</span>
            </button>
            <IconBtn icon={Settings2} className="!bg-night/30" label={L('Réglages', 'Settings')} onClick={() => open('settings')} />
          </div>
          <button type="button" onClick={() => { tick(); open(s.places.length > 1 ? 'world' : 'place', { id: here.id }); }} className="press mt-9 inline-flex min-h-9 items-center gap-1.5 rounded-full bg-night/35 px-3 text-[.9375rem] font-semibold"><MapPin size={15} aria-hidden />{isGuess(here) ? '≈ ' : ''}{cityOf(here, lang)}{away && <span className="tabular-nums">· {fmtTime(now, here.tz, lang)}</span>}<ChevronDown size={15} aria-hidden /></button>
          <h1 className="mt-2 text-[min(2.9rem,17vw)] font-bold leading-none">{prayerName((on || st.next).key, lang)}</h1>
          {on ? <p className="mt-1.5 text-[1.125rem]"><span className="font-semibold">{L('C’est l’heure', 'It’s time')}</span><span className="text-cream/85">{L(`, jusqu’à ${fmtTime(st.end, here.tz, 'fr')}`, `, until ${fmtTime(st.end, here.tz, 'en')}`)}</span></p> : <p className="mt-1.5 text-[1.125rem]"><span className="font-semibold">{L('dans', 'in')} {fmtLeft(st.left, lang)}</span><span className="text-cream/85">{fasting ? (st.next.key === 'maghrib' ? L(', iftar à ', ', iftar at ') : L(', fin du souhour à ', ', suhoor ends at ')) : L(', à ', ', at ')}{fmtTime(st.next.at, here.tz, lang)}</span></p>}
        </div>
        <Sky place={here} date={now} madhab={s.madhab} className="-mt-3" />
        <div className="glass px-2 pb-2 pt-1"><FiveRow place={here} now={now} day={day} /></div>
      </header>

      <div className="mx-auto flex max-w-[40rem] flex-col gap-4 pt-4">
        <button type="button" onClick={() => { tick(); open('ask'); }} className="press flex min-h-[3.4rem] w-full items-center gap-3 rounded-full bg-card/80 px-5 text-left text-mute"><Search size={20} className="text-gold" aria-hidden /><span className="flex-1">{L('Demande à Noor', 'Ask Noor')}</span></button>
        {s.travel && <Travel open={open} />}
        {isLearning(s) && <LessonCard open={open} />}
        {card && !s.travel && !(isLearning(s) && !['pray', 'iftar'].includes(card.act) && card.kind === 'moment') && <NowCard card={card} open={open} goTab={goTab} goSurah={goSurah} />}
        <WordCard open={open} />
        {verse && <Card className="rise" key={verse.verse.r}><Label>{WHY[verse.why][lang === 'fr' ? 0 : 1]}</Label><div className="mt-2"><VerseBody v={verse.verse} /></div><div className="mt-4"><VerseActions v={verse.verse} onRead={goSurah} /></div></Card>}
        <section>
          <div className="mb-2 mt-2 flex items-center justify-between"><h2 className="text-[1.25rem] font-bold">{L('Tes lieux', 'Your places')}</h2>{<button type="button" onClick={() => { tick(); open('world'); }} className="flex min-h-11 items-center gap-1 font-semibold text-gold">{L('Carte et fuseaux', 'Map and time zones')}<ChevronRight size={18} aria-hidden /></button>}</div>
          <div className="flex flex-col gap-2">
            {rest.map((p) => <PlaceRow key={p.id} p={p} here={here} now={now} onClick={() => open('place', { id: p.id })} />)}
            <button type="button" onClick={() => { tick(); open('add'); }} className="press flex min-h-14 items-center gap-3 rounded-[1.4rem] border border-dashed border-line px-4 text-left font-medium"><Plus size={20} className="text-gold" aria-hidden />{rest.length ? L('Ajouter un lieu', 'Add a place') : L('Ajouter la ville d’un proche', 'Add a loved one’s city')}</button>
          </div>
        </section>
        <button type="button" onClick={() => { tick(); open('journey'); }} className="press flex items-center gap-4 rounded-[1.6rem] bg-card/80 p-5 text-left">
          <span className="flex-1"><Label>{L('Ton parcours', 'Your journey')}</Label><span className="block text-[1.0625rem] font-bold leading-snug">{todo === -1 ? (s.journeyDone.length >= 7 ? L('Terminé. En choisir un autre ?', 'Complete. Choose another?') : L('À demain pour la suite', 'More tomorrow')) : plan.days[todo][lang]}</span></span>
          <span className="flex gap-1" aria-hidden>{plan.days.map((_, i) => <span key={i} className={`h-2 w-2 rounded-full ${s.journeyDone.includes(i) ? 'bg-gold' : 'bg-line'}`} />)}</span>
        </button>
        <button type="button" onClick={() => { tick(); open('widgets'); }} className="press flex min-h-14 items-center gap-3 rounded-[1.6rem] bg-card/80 px-5 text-left"><LayoutGrid size={20} className="text-gold" aria-hidden /><span className="flex-1 font-semibold">{L('Tes widgets', 'Your widgets')}</span><ChevronRight size={18} className="text-mute" aria-hidden /></button>
        {event && <button type="button" onClick={() => { tick(); open('calendar'); }} className="press mb-2 flex min-h-14 items-center justify-between gap-3 rounded-[1.6rem] bg-card/80 px-5 text-left"><span className="font-semibold">{event.e[lang]}</span><span className="text-mute">{L(`dans ${event.inDays + 1} jour${event.inDays ? 's' : ''}`, `in ${event.inDays + 1} day${event.inDays ? 's' : ''}`)}</span></button>}
      </div>
    </div>
  );
}

const PlaceRow = ({ p, here, now, onClick }) => {
  const s = useStore(), { lang } = s, st = stateAt(p, now, s.madhab), c = skyAt(sunAt(now, p.lat, p.lng).alt), d = diff(p.tz, here.tz, now);
  return (
    <button type="button" onClick={() => { tick(); onClick(); }} className="press flex items-center gap-3 rounded-[1.4rem] p-4 text-left" style={{ background: `linear-gradient(100deg, ${c[0]}, ${c[1]} 70%, ${c[2]} 260%)` }}>
      <span className="min-w-0 flex-1"><span className="block truncate text-[1.0625rem] font-bold">{nameOf(p, lang)}</span><span className="block truncate text-[.9375rem] text-cream/85">{p.label ? `${p[lang]}, ` : ''}{diffLabel(d, lang)}</span></span>
      <span className="text-right"><span className="block text-[1.5rem] font-bold leading-tight tabular-nums">{fmtTime(now, p.tz, lang)}</span><span className="block text-[.9375rem] tabular-nums">{prayerName(st.next.key, lang)} {fmtTime(st.next.at, p.tz, lang)}</span></span>
    </button>
  );
};

function NowCard({ card, open, goTab, goSurah }) {
  const s = useStore(), L = useL(), k = today(s), m = card.m;
  const go = {
    pray: [L('J’ai prié', 'I prayed'), () => { success(); toggleMark(m.day, m.prayer); }],
    tasbih: [L('Commencer', 'Start'), () => { setDhikr({ seq: true, idx: 0, count: 0, finished: false }); goTab('dhikr'); }],
    salawat: [L('Commencer', 'Start'), () => { setDhikr({ seq: false, idx: 5, count: 0, finished: false }); finish('salawat', m.key); goTab('dhikr'); }],
    kahf: [L('Lire', 'Read'), () => goSurah(18, s.kahf?.key === m.key ? s.kahf.a : undefined)],
    night: [L('Lire', 'Read'), () => open('read', { id: 'night', doneKey: m.key })], morning: [L('Lire', 'Read'), () => open('read', { id: 'morning', doneKey: m.key })], evening: [L('Lire', 'Read'), () => open('read', { id: 'evening', doneKey: m.key })],
    calendar: [L('Voir', 'See'), () => open('calendar')], fasting: [L('Voir', 'See'), () => open('calendar', { tab: 'fasting' })],
  }[card.act] || (card.kind === 'pause' ? [L('Reprendre', 'Resume'), togglePause] : card.kind === 'habit' ? [L('Oui', 'Yes'), () => { set({ remind: { ...s.remind, verse: { ...s.remind.verse, on: true, prayer: card.fav.prayer, after: card.fav.after } } }); open('reminders'); }] : null);
  const hide = () => { if (card.kind === 'moment') hideMoment(m.id, m.day); else set({ hidden: { ...s.hidden, [card.kind]: card.kind === 'habit' ? 'never' : card.kind === 'pause' ? keyOf(addDays(civil(new Date(`${k}T12:00:00Z`), 'UTC'), 3)) : k } }); };
  return (
    <section className="rise rounded-[1.6rem] bg-gold/12 p-4" aria-label={L('Maintenant', 'Now')} key={card.title}>
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gold/20 text-gold"><MomentIcon name={card.icon} size={22} aria-hidden /></span>
        <div className="min-w-0 flex-1 pt-0.5"><p className="text-[1.0625rem] font-bold leading-snug">{card.title}</p><p className="mt-0.5 leading-snug text-cream/85">{card.sub}</p>{card.source && <p className="mt-1 text-[.8125rem] text-mute">{card.source}</p>}</div>
        {card.hide && <button type="button" onClick={() => { tick(); hide(); }} aria-label={L('Masquer pour aujourd’hui', 'Hide for today')} className="-mr-1 -mt-1 flex h-11 w-11 shrink-0 items-center justify-center text-mute"><X size={18} aria-hidden /></button>}
      </div>
      {go && <Btn className="mt-3 w-full" onClick={go[1]}>{go[0]}</Btn>}
    </section>
  );
}

// Le téléphone vient de changer de fuseau.
function Travel({ open }) {
  const s = useStore(), { lang, travel: t } = s, L = useL(), from = s.places.find((p) => p.id === t.from), z = zoneCity(t.zone), city = z && { fr: z[0], en: z[1], lat: z[2], lng: z[3], cc: z[4], tz: t.zone }, to = t.to && s.places.find((p) => p.id === t.to);
  const name = (to || city)?.[lang];
  if (!name) return null;
  return (
    <section className="rise rounded-[1.6rem] bg-leaf/15 p-4">
      <p className="text-[1.0625rem] font-bold leading-snug">{to ? L(`Bienvenue à ${to.fr}`, `Welcome to ${to.en}`) : L(`Es-tu à ${city.fr} ?`, `Are you in ${city.en}?`)}</p>
      <p className="mt-0.5 leading-snug text-cream/85">{to ? L('Ton iPhone a changé de fuseau. Tes prières et tes widgets sont déjà à l’heure d’ici.', 'Your iPhone changed time zone. Your prayers and widgets are already on local time.') : L('Ton iPhone a changé de fuseau. Je peux passer tes prières et tes widgets à l’heure d’ici.', 'Your iPhone changed time zone. I can switch your prayers and widgets to local time.')}</p>
      <div className="mt-3 flex gap-2">{to ? <><Btn className="flex-1" onClick={() => set({ travel: null })}>{L('Merci', 'Thanks')}</Btn><Btn kind="soft" className="flex-1" onClick={() => setHere(t.from)}>{L(`Garder ${cityOf(from, 'fr')}`, `Keep ${cityOf(from, 'en')}`)}</Btn></>
        : <><Btn className="flex-1" onClick={() => addPlace(city, {}, true)}>{L('Oui, j’y suis', 'Yes, I’m there')}</Btn><Btn kind="soft" className="flex-1" onClick={() => open('add', { main: true })}>{L('Une autre ville', 'Another city')}</Btn></>}</div>
      {!to && <button type="button" onClick={() => { tick(); set({ travel: null }); }} className="mt-1 min-h-11 w-full font-semibold text-mute">{L(`Garder ${cityOf(from, 'fr')}`, `Keep ${cityOf(from, 'en')}`)}</button>}
    </section>
  );
}
function Empty({ open }) {
  const L = useL();
  return <div className="safe-top flex min-h-[70vh] flex-col items-center justify-center text-center"><Noor size={130} light={0.6} /><h1 className="mt-6 text-[1.6rem] font-bold">{L('Où es-tu ?', 'Where are you?')}</h1><p className="mt-2 max-w-xs leading-snug text-mute">{L('Choisis ta ville, et Noor se met à l’heure de tes prières.', 'Pick your city and Noor will follow your prayer times.')}</p><Btn className="mt-6" onClick={() => open('add')}>{L('Choisir ma ville', 'Choose my city')}</Btn></div>;
}
export { FIVE, contextOf, dayTimes, editPlace };
