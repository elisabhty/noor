import { AlarmClock, Bell, BookOpen, CalendarDays, Clock, HandHeart, Moon, MoonStar, Pause, Star, Sun, Sunrise, Sunset } from 'lucide-react';

// Une mosquée et un chapelet, dessinés dans le même trait que les autres icônes.
const Draw = ({ size = 24, className, children, ...p }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} {...p}>{children}</svg>;
export const Mosque = (p) => <Draw {...p}><path d="M6 21v-7c0-3.5 6-5 6-9 0 4 6 5.5 6 9v7" /><path d="M3 21V9M21 21V9M2 21h20M10 21v-3a2 2 0 0 1 4 0v3" /></Draw>;
export const Beads = (p) => <Draw {...p}><circle cx="12" cy="4" r="1.5" /><circle cx="17.5" cy="6.5" r="1.5" /><circle cx="20" cy="12" r="1.5" /><circle cx="6.5" cy="6.5" r="1.5" /><circle cx="4" cy="12" r="1.5" /><circle cx="6.5" cy="17" r="1.5" /><circle cx="17.5" cy="17" r="1.5" /><path d="M12 18.5V22M10.5 18.5h3" /></Draw>;
export const FullMoon = (p) => <Draw {...p}><circle cx="12" cy="12" r="8.5" /><path d="M9 9.5h.01M14.5 8.5h.01M13 14.5h.01M8.5 14h.01" strokeWidth="2.5" /></Draw>;

const MAP = { prayer: Mosque, mosque: Mosque, clock: Clock, sunset: Sunset, sunrise: Sunrise, moon: Moon, stars: MoonStar, star: Star, beads: Beads, book: BookOpen, sun: Sun, moonfull: FullMoon, calendar: CalendarDays, hands: HandHeart, bell: Bell, alarm: AlarmClock, pause: Pause };
export const MomentIcon = ({ name, ...p }) => { const I = MAP[name] || Star; return <I {...p} />; };
