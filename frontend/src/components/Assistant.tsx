import { FormEvent, useEffect, useRef, useState } from 'react';
import api, { errMsg } from '../api';
import { useAuth } from '../auth';
import { Icons } from './Icons';

interface Msg { role: 'user' | 'assistant'; text: string }

const CHIPS = [
  'Which projects are late?',
  "Who has not sent today's report?",
  'How many workers are present today?',
  'What are the delivery dates?',
];

export default function Assistant() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [msgs, busy, open]);

  const send = async (q: string) => {
    const message = q.trim();
    if (!message || busy) return;
    const history = msgs.slice(-6);
    setMsgs((m) => [...m, { role: 'user', text: message }]);
    setText('');
    setBusy(true);
    try {
      const r = await api.post<{ answer: string }>('/assistant/chat', { message, history });
      setMsgs((m) => [...m, { role: 'assistant', text: r.data.answer }]);
    } catch (e) {
      setMsgs((m) => [...m, { role: 'assistant', text: errMsg(e) }]);
    }
    setBusy(false);
  };
  const submit = (e: FormEvent) => { e.preventDefault(); send(text); };

  if (!user) return null;
  return (
    <>
      {!open && (
        <button onClick={() => setOpen(true)} aria-label="Open assistant"
          className="fixed z-40 right-4 bottom-20 lg:bottom-6 lg:right-6 flex items-center gap-2 bg-brand-700 hover:bg-brand-800 text-white rounded-full h-12 px-4 shadow-lg">
          <Icons.chat /><span className="text-sm font-medium">Ask</span>
        </button>
      )}

      {open && (
        <div role="dialog" aria-label="Assistant"
          className="fixed z-[70] inset-0 sm:inset-auto sm:right-6 sm:bottom-6 sm:w-96 sm:h-[34rem] bg-white sm:rounded-md sm:border sm:border-stone-300 sm:shadow-2xl flex flex-col">
          <div className="flex items-center gap-2 px-4 h-14 shrink-0 border-b border-stone-200">
            <div className="font-semibold text-sm flex-1">Assistant</div>
            <button onClick={() => setOpen(false)} aria-label="Close assistant" className="w-10 h-10 text-xl leading-none text-stone-500">&times;</button>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
            {msgs.length === 0 && (
              <div className="text-sm text-stone-600 space-y-3">
                <p>Ask about {user.role === 'SITE_MANAGER' ? 'your projects' : 'projects'}, reports, delivery dates or attendance. Answers come from your own project data.</p>
                <div className="flex flex-wrap gap-2">
                  {CHIPS.map((c) => (
                    <button key={c} onClick={() => send(c)} className="text-left text-sm border border-stone-300 rounded-full px-3 py-1.5 hover:bg-stone-50">{c}</button>
                  ))}
                </div>
              </div>
            )}
            {msgs.map((m, i) => (
              <div key={i} className={m.role === 'user' ? 'flex justify-end' : 'flex'}>
                <div className={`max-w-[85%] rounded-md px-3 py-2 text-sm whitespace-pre-wrap ${m.role === 'user' ? 'bg-brand-700 text-white' : 'bg-stone-100 text-stone-800'}`}>{m.text}</div>
              </div>
            ))}
            {busy && <div className="text-sm text-stone-500">Thinking...</div>}
            <div ref={end} />
          </div>

          <form onSubmit={submit} className="flex gap-2 p-3 border-t border-stone-200 shrink-0" style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}>
            <input className="input" aria-label="Your question" placeholder="Type your question" maxLength={500}
              value={text} onChange={(e) => setText(e.target.value)} />
            <button className="btn-primary" disabled={busy || !text.trim()}>Send</button>
          </form>
        </div>
      )}
    </>
  );
}
