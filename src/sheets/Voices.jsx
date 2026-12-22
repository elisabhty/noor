// « La voix des miens » : quelqu'un que tu aimes te récite la prière, et te l'envoie d'où il est.
import { useRef, useState } from 'react';
import { Download, Share, Trash2 } from 'lucide-react';
import { useStore, set } from '../lib/store.js';
import { PHRASES } from '../lib/salah.js';
import { canRecord, removeVoice, shareFile, takeVoices, useVoices, voicesFile } from '../lib/voices.js';
import { Listen, RecordBtn, iOf } from '../components/Learning.jsx';
import { Btn, IconBtn, Sheet, success, useL } from '../components/ui.jsx';

const LIST = ['fatiha', 'ikhlas', 'kawthar', 'asr', 'takbir', 'bow', 'rise', 'praise', 'prostrate', 'between', 'tashahhud', 'ibrahim', 'salam'];
export default function Voices({ onClose }) {
  const s = useStore(), L = useL(), i = iOf(s.lang), v = useVoices(), file = useRef(null), [msg, setMsg] = useState(''), n = Object.values(v).filter((x) => !x.base).length;
  const load = async (e) => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; const k = await takeVoices(await f.text()); if (k) success(); setMsg(k ? L(`${k} voix reçue${k > 1 ? 's' : ''}.`, `${k} voice${k > 1 ? 's' : ''} received.`) : L('Ce fichier ne contient pas de voix de Noor.', 'This file has no Noor voices.')); };
  return (
    <Sheet tall title={L('La voix des miens', 'The voices I love')} onClose={onClose}>
      <div className="flex flex-col gap-5 pb-8">
        <p className="leading-snug text-cream/90">{L('Ta mère, ton grand-père ou ton imam récite, et c’est sa voix que tu entends en apprenant. Même s’il vit loin : il enregistre sur son téléphone et t’envoie le fichier.', 'Your mother, your grandfather or your imam recites, and theirs is the voice you learn with. Even from far away: they record on their phone and send you the file.')}</p>
        {canRecord() && <label className="block"><span className="mb-2 block px-1 text-[.875rem] font-semibold text-mute">{L('Qui récite ?', 'Who is reciting?')}</span><input value={s.voiceBy} onChange={(e) => set({ voiceBy: e.target.value.slice(0, 24) })} placeholder={L('Mamie, Papa, Imam Karim…', 'Grandma, Dad, Imam Karim…')} className="min-h-12 w-full rounded-full bg-night/70 px-5 text-[1.0625rem] outline-none ring-gold placeholder:text-mute focus:ring-2" /></label>}
        <div className="divide-y divide-line/40 overflow-hidden rounded-[1.4rem] bg-card/80">{LIST.map((id) => (
          <div key={id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-2.5"><p className="min-w-[6rem] flex-1 font-medium leading-snug">{PHRASES[id].name[i]}</p><div className="flex flex-wrap items-center gap-1.5">{v[id] && <Listen id={id} small />}<RecordBtn id={id} by={s.voiceBy} small />{v[id] && !v[id].base && <IconBtn icon={Trash2} size={17} className="!bg-transparent text-mute" label={L('Supprimer cette voix', 'Delete this voice')} onClick={() => removeVoice(id)} />}</div></div>
        ))}</div>
        {msg && <p role="status" className="px-1 font-semibold text-leaf">{msg}</p>}
        <Btn disabled={!n} onClick={async () => shareFile(await voicesFile(), 'Noor')}><Share size={18} aria-hidden />{L('Envoyer ces voix à un proche', 'Send these voices to a loved one')}</Btn>
        <Btn kind="soft" onClick={() => file.current.click()}><Download size={18} aria-hidden />{L('Recevoir des voix', 'Receive voices')}</Btn>
        <input ref={file} type="file" accept="application/json,.json" className="hidden" onChange={load} />
        <p className="px-1 text-[.8125rem] leading-snug text-mute">{L('Les voix restent sur ton téléphone. Noor ne les envoie nulle part.', 'Voices stay on your phone. Noor never sends them anywhere.')}</p>
      </div>
    </Sheet>
  );
}
