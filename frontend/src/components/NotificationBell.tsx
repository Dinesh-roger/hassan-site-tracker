import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { every } from '../lib/poll';
import { Notif } from '../types';
import { Icons } from './Icons';
import { useToast } from './Toast';

/** Polls every 8 seconds (not while the tab is hidden); shows a toast when something new arrives. */
export default function NotificationBell({ compact = false }: { compact?: boolean }) {
  const toast = useToast();
  const nav = useNavigate();
  const [data, setData] = useState<{ unread: number; items: Notif[] }>({ unread: 0, items: [] });
  const [open, setOpen] = useState(false);
  const prev = useRef<number | null>(null);

  const load = useCallback(() => {
    api.get('/notifications').then((r) => {
      if (prev.current !== null && r.data.unread > prev.current && r.data.items[0]) toast(r.data.items[0].message);
      prev.current = r.data.unread;
      setData(r.data);
    }).catch(() => {});
  }, [toast]);

  useEffect(() => {
    load();
    return every(load, 8000);
  }, [load]);

  const toggle = async () => {
    const next = !open;
    setOpen(next);
    if (next && data.unread > 0) { await api.post('/notifications/read-all'); load(); }
  };

  const badge = data.unread > 0 && (
    <span className={compact ? 'absolute -top-0.5 -right-0.5 bg-orange-500 text-white text-[10px] font-semibold rounded-full min-w-4 h-4 px-1 grid place-items-center' : 'ml-auto bg-orange-500 text-white text-[11px] font-semibold rounded px-1.5'}>{data.unread}</span>
  );

  return (
    <div className={compact ? '' : 'relative'}>
      {compact ? (
        <button onClick={toggle} aria-label="Notifications" className="relative w-10 h-10 grid place-items-center text-stone-200">
          <Icons.bell />{badge}
        </button>
      ) : (
        <button onClick={toggle} className="flex items-center gap-3 w-full px-3 py-2 text-sm rounded-md border-l-2 border-transparent text-stone-300 hover:bg-stone-800 hover:text-white whitespace-nowrap">
          <Icons.bell />Notifications{badge}
        </button>
      )}
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className={`${compact ? 'fixed inset-x-3 top-16' : 'absolute left-full top-0 ml-2 w-80'} max-h-[70vh] overflow-y-auto bg-white text-stone-800 border border-stone-300 rounded-md shadow-lg z-50 divide-y divide-stone-100`}>
            {data.items.length === 0 && <div className="p-4 text-sm text-stone-500">Nothing yet.</div>}
            {data.items.map((n) => (
              <button key={n.id} className="block w-full text-left px-4 py-3 text-sm hover:bg-stone-50"
                onClick={() => { setOpen(false); if (n.projectId) nav(`/projects/${n.projectId}`); }}>
                <div className={n.seen ? 'text-stone-600' : 'font-medium'}>{n.message}</div>
                <div className="text-xs text-stone-500 mt-0.5">{new Date(n.createdAt).toLocaleString()}</div>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
