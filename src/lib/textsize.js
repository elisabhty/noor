// Suit la taille de texte choisie dans les réglages de l'iPhone (Dynamic Type), jusqu'au double.
// Toutes les tailles de l'app sont en rem : il suffit de changer la racine. `?text=1.5` permet de l'essayer ailleurs.
export function fitText() {
  const root = document.documentElement, asked = Number(new URLSearchParams(location.search).get('text')), max = 2;
  const apply = () => {
    let k = asked || 1;
    if (!asked && CSS.supports('font', '-apple-system-body')) { const p = document.createElement('span'); p.style.cssText = 'font:-apple-system-body;position:absolute;visibility:hidden'; document.body.append(p); k = parseFloat(getComputedStyle(p).fontSize) / 17; p.remove(); }
    k = Math.max(0.88, Math.min(max, k || 1)); root.style.fontSize = `${16 * k}px`; root.classList.toggle('big-text', k > 1.3); root.classList.toggle('huge-text', k > 1.65);
  };
  apply(); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') apply(); });
}
