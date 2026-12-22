// « J'ai un doute » : les questions qui empêchent de prier, avec une réponse courte et sa source. Et ce que je veux demander à mon imam.
import { useState } from 'react';
import { Copy, MessageCircleQuestion, Plus, Share, Trash2 } from 'lucide-react';
import { useStore, set, askImam } from '../lib/store.js';
import { DOUBTS, SCHOOLS } from '../lib/salah.js';
import { DoubtBody, iOf } from '../components/Learning.jsx';
import { Btn, Card, Group, IconBtn, Row, Sheet, success, useL } from '../components/ui.jsx';

export default function Doubts({ id, onClose, open }) {
  const s = useStore(), L = useL(), i = iOf(s.lang), d = DOUBTS.find((x) => x.id === id);
  if (d) return <Sheet title={d.q[i]} onClose={onClose}><div className="pb-8 pt-1"><DoubtBody d={d} open={open} onDone={onClose} /></div></Sheet>;
  return (
    <Sheet tall title={L('J’ai un doute', 'I have a doubt')} sub={L('Des réponses courtes, avec leur source.', 'Short answers, with their source.')} onClose={onClose}>
      <div className="flex flex-col gap-5 pb-8">
        <Group>{DOUBTS.map((x) => <Row key={x.id} title={x.q[i]} onClick={() => open('doubts', { id: x.id })} />)}</Group>
        <Group><Row icon={MessageCircleQuestion} title={L('Questions pour mon imam', 'Questions for my imam')} value={s.imam.length || undefined} onClick={() => open('imam')} /></Group>
        <section><h3 className="mb-2 px-1 text-[1.0625rem] font-bold">{L('Pourquoi mon voisin prie autrement ?', 'Why does my neighbour pray differently?')}</h3><Card className="flex flex-col gap-3">{SCHOOLS.map((x) => <div key={x.t[0]}><p className="font-semibold">{x.t[i]}</p><p className="leading-snug text-mute">{x.d[i]}</p></div>)}</Card></section>
      </div>
    </Sheet>
  );
}

export function Imam({ onClose }) {
  const s = useStore(), L = useL(), [q, setQ] = useState(''), [ok, setOk] = useState(false), add = () => { const t = q.trim(); if (t.length < 3) return; askImam(t); setQ(''); success(); };
  const text = [L('Salam alaykoum, j’ai quelques questions :', 'Salam alaykum, I have a few questions:'), ...s.imam.filter((x) => !x.a).map((x, k) => `${k + 1}. ${x.q}`)].join('\n');
  const send = async () => { try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); setOk(true); } } catch { /* annulé */ } };
  const edit = (id, a) => set({ imam: s.imam.map((x) => (x.id === id ? { ...x, a } : x)) });
  return (
    <Sheet tall title={L('Questions pour mon imam', 'Questions for my imam')} sub={L('Note-les quand elles viennent. Pose-les vendredi.', 'Write them down as they come. Ask them on Friday.')} onClose={onClose}>
      <div className="flex flex-col gap-4 pb-8">
        <form onSubmit={(e) => { e.preventDefault(); add(); }} className="flex items-center gap-2"><input value={q} onChange={(e) => setQ(e.target.value.slice(0, 200))} placeholder={L('Ma question', 'My question')} aria-label={L('Ma question', 'My question')} enterKeyHint="done" className="min-h-12 w-full rounded-full bg-night/70 px-5 text-[1.0625rem] outline-none ring-gold placeholder:text-mute focus:ring-2" /><IconBtn icon={Plus} on={q.trim().length > 2 || undefined} label={L('Ajouter', 'Add')} onClick={add} /></form>
        {s.imam.map((x) => <Card key={x.id}><div className="flex items-start gap-2"><p className="copy flex-1 pt-2 font-semibold leading-snug">{x.q}</p><IconBtn icon={Trash2} size={18} className="!bg-transparent text-mute" label={L('Supprimer', 'Delete')} onClick={() => set({ imam: s.imam.filter((y) => y.id !== x.id) })} /></div><textarea value={x.a} onChange={(e) => edit(x.id, e.target.value.slice(0, 600))} rows={x.a ? 3 : 1} placeholder={L('Sa réponse', 'His answer')} aria-label={L('Sa réponse', 'His answer')} className="mt-2 w-full resize-none rounded-2xl bg-night/50 px-4 py-2.5 leading-snug outline-none ring-gold placeholder:text-mute focus:ring-2" /></Card>)}
        {!s.imam.length && <p className="py-6 text-center leading-snug text-mute">{L('Rien pour le moment.', 'Nothing yet.')}</p>}
        {s.imam.some((x) => !x.a) && <Btn onClick={send}>{navigator.share ? <Share size={18} aria-hidden /> : <Copy size={18} aria-hidden />}{ok ? L('Copié', 'Copied') : L('Les envoyer', 'Send them')}</Btn>}
      </div>
    </Sheet>
  );
}
