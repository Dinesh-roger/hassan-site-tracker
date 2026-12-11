import { FormEvent, useCallback, useEffect, useState } from 'react';
import api, { errMsg } from '../api';
import { useAuth } from '../auth';
import PageHeader from '../components/PageHeader';
import { useToast } from '../components/Toast';
import { Worker } from '../types';

const TRADES = ['Welder', 'Fitter', 'Helper', 'Painter', 'Machine operator', 'Electrician', 'Supervisor', 'Other'];

export default function Workers() {
  const { user } = useAuth();
  const toast = useToast();
  const isSite = user?.role === 'SITE_MANAGER';
  const [list, setList] = useState<Worker[]>([]);
  const [f, setF] = useState({ name: '', trade: 'Welder', dailyWage: '' });

  const load = useCallback(() => { api.get<Worker[]>('/workers').then((r) => setList(r.data)); }, []);
  useEffect(load, [load]);

  const add = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/workers', { name: f.name, trade: f.trade, dailyWage: Number(f.dailyWage || 0) });
      setF({ name: '', trade: f.trade, dailyWage: '' });
      toast('Worker added');
      load();
    } catch (err) { toast(errMsg(err), false); }
  };
  const toggle = async (w: Worker) => {
    try { await api.patch(`/workers/${w.id}/active`, null, { params: { value: !w.active } }); load(); }
    catch (err) { toast(errMsg(err), false); }
  };

  return (
    <div className="space-y-5">
      <PageHeader title={isSite ? 'My workers' : 'Workers'}
        sub={isSite ? 'People on your site. Only you and your manager can see them.' : 'Workers added by each site manager'} />

      {isSite && (
        <form onSubmit={add} className="card grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
          <div><label className="label">Name</label><input className="input" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
          <div><label className="label">Trade</label>
            <select className="input" value={f.trade} onChange={(e) => setF({ ...f, trade: e.target.value })}>
              {TRADES.map((t) => <option key={t}>{t}</option>)}</select></div>
          <div><label className="label">Daily wage (Rs.)</label><input type="number" min="0" className="input" value={f.dailyWage} onChange={(e) => setF({ ...f, dailyWage: e.target.value })} /></div>
          <button className="btn-primary">Add worker</button>
        </form>
      )}

      <div className="card !p-0 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-stone-50 border-b border-stone-200">
            <tr><th className="th">Name</th><th className="th">Trade</th>{!isSite && <th className="th">Site manager</th>}<th className="th">Daily wage</th><th className="th">Status</th><th className="th"></th></tr>
          </thead>
          <tbody>
            {list.length === 0 && <tr><td colSpan={6} className="td text-center text-stone-500 py-8">{isSite ? 'You have not added any worker yet.' : 'No workers added yet.'}</td></tr>}
            {list.map((w) => (
              <tr key={w.id} className="border-b border-stone-100 last:border-0">
                <td className="td font-medium">{w.name}</td><td className="td">{w.trade}</td>
                {!isSite && <td className="td">{w.siteManagerName}</td>}
                <td className="td tabular-nums">Rs. {w.dailyWage.toLocaleString('en-IN')}</td>
                <td className="td">{w.active ? 'Active' : <span className="text-stone-500">Inactive</span>}</td>
                <td className="td text-right"><button className="text-brand-700 text-xs hover:underline" onClick={() => toggle(w)}>{w.active ? 'Deactivate' : 'Activate'}</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
