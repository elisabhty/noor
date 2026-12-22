import happy from '../assets/mascot/noor-happy.webp';
import calm from '../assets/mascot/noor-calm.webp';
import wow from '../assets/mascot/noor-wow.webp';
import sleepy from '../assets/mascot/noor-sleepy.webp';

const FACES = { happy, calm, wow, sleepy };

// Noor, la petite lanterne. mood : 'happy' | 'calm' (yeux fermés) | 'wow' | 'sleepy'.
// light (0 à 1) : sa lumière grandit avec ta journée. cord : longueur du fil quand elle est suspendue.
export default function Noor({ size = 120, mood = 'happy', still = false, light = 0.75, cord = 0, className = '' }) {
  const face = FACES[mood] || happy, blink = !still && mood === 'happy';
  return (
    <span aria-hidden className={`relative inline-block shrink-0 ${className}`} style={{ width: size, height: size * 1.25 + cord }}>
      <span className={`absolute inset-0 ${still ? '' : 'noor-bob'}`}>
        {cord > 0 && <span className="absolute left-1/2 top-0 w-[1.5px] -translate-x-1/2 bg-gradient-to-b from-cream/10 to-cream/60" style={{ height: cord + size * 0.09 }} />}
        <span className="absolute inset-x-0 bottom-0" style={{ height: size * 1.25 }}>
          <span className={`noor-halo ${still ? '' : 'noor-halo-live'}`} style={{ width: `${105 + light * 95}%`, filter: `opacity(${0.35 + light * 0.65})` }} />
          <img src={face} alt="" draggable={false} className="absolute inset-0 h-full w-full object-contain" />
          {blink && <img src={calm} alt="" draggable={false} className="noor-blink absolute inset-0 h-full w-full object-contain" />}
        </span>
      </span>
      {mood === 'sleepy' && !still && <span className="noor-z" style={{ fontSize: Math.max(10, size * 0.17), top: cord }}>z</span>}
    </span>
  );
}
