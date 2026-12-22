import { useEffect, useState } from 'react';
import { now } from './clock.js';
// Se recale sur chaque changement de minute (ou plus souvent si demandé), et au retour dans l'app.
export default function useNow(ms = 60000) {
  const [t, setT] = useState(now);
  useEffect(() => {
    let id; const tick = () => { setT(now()); id = setTimeout(tick, ms - (Date.now() % ms) + 20); };
    id = setTimeout(tick, ms - (Date.now() % ms) + 20);
    const back = () => { if (document.visibilityState === 'visible') setT(now()); };
    document.addEventListener('visibilitychange', back);
    return () => { clearTimeout(id); document.removeEventListener('visibilitychange', back); };
  }, [ms]);
  return t;
}
