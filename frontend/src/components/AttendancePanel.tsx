import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errMsg } from '../api';
import { every } from '../lib/poll';
import { AttRow, AttStatus, AttSummary } from '../types';
import { useToast } from './Toast';

const OPTIONS: { v: AttStatus; t: string; on: string }[] = [
  { v: 'PRESENT', t: 'Present', on: 'bg-green-600 text-white' },
  { v: 'HALF_DAY', t: 'Half day', on: 'bg-amber-500 text-white' },
  { v: 'ABSENT', t: 'Absent', on: 'bg-red-600 text-white' },
];

interface Props { projectId: number; canEdit: boolean; onSaved: (presentCount: number) => void }

export default function AttendancePanel({ projectId, canEdit, onSaved }: Props) {
  const toast = useToast();
  const today = new Date().toLocaleDateString('en-CA');
  const [date, setDate] = useState(today);
  const [rows, setRows] = useState<AttRow[]>([]);
  const [summary, setSummary] = useState<AttSummary[]>([]);
  const [busy, setBusy] = useState(false);

  const loadSummary = useCallback(() => {
    api.get<AttSummary[]>(`/projects/${projectId}/attendance/summary`).then((r) => setSummary(r.data));
  }, [projectId]);
  const loadDay = useCallback(() => {
    api.get<AttRow[]>(`/projects/${projectId}/attendance`, { params: { date } }).then((r) => setRows(r.data));
  }, [projectId, date]);

  useEffect(() => { loadDay(); loadSummary(); }, [loadDay, loadSummary]);
  // managers get live updates; site managers are typing, so do not overwrite their ticks
  useEffect(() => {
    if (canEdit) return;
    return every(() => { loadDay(); loadSummary(); }, 15000);
  }, [canEdit, loadDay, loadSummary]);

  const set = (id: number, status: AttStatus) => setRows((p) => p.map((r) => (r.workerId === id ? { ...r, status } : r)));
  const markAll = () => setRows((p) => p.map((r) => ({ ...r, status: 'PRESENT' as AttStatus })));

  const save = async () => {
    const entries = rows.filter((r) => r.status).map((r) => ({ workerId: r.workerId, status: r.status as AttStatus }));
    if (entries.length === 0) { toast('Mark at least one worker', false); return; }
    setBusy(true);
    try {
      await api.put(`/projects/${projectId}/attendance`, { date, entries });
      toast('Attendance saved');
      onSaved(entries.filter((e) => e.status !== 'ABSENT').length);
      loadSummary();
    } catch (e) { toast(errMsg(e), false); }
    setBusy(false);
  };

  const total = summary.reduce((a, s) => a + s.wage, 0);

  return (
    <div className="card space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="font-semibold mr-auto">Worker attendance</h2>
        <input type="date" className="input !w-40" max={today} value={date} onChange={(e) => setDate(e.target.value || today)} />
        {canEdit && <button className="btn-ghost" onClick={markAll}>Mark all present</button>}
      </div>

      {rows.length === 0 && (canEdit
        ? <p className="text-sm text-stone-500">You have no workers yet. <Link to="/workers" className="text-brand-600 font-medium">Add your workers</Link> first.</p>
        : <p className="text-sm text-stone-500">The site manager has not added workers for this site yet.</p>)}
      <ul className="divide-y">
        {rows.map((r) => (
          <li key={r.workerId} className="py-2 flex flex-wrap items-center gap-2 text-sm">
            <div className="flex-1 min-w-[140px]"><b>{r.name}</b> <span className="text-xs text-stone-500">{r.trade}</span></div>
            {canEdit ? (
              <div className="flex gap-1">
                {OPTIONS.map((o) => (
                  <button key={o.v} onClick={() => set(r.workerId, o.v)}
                    className={`px-3 py-1 rounded-md text-xs font-medium border ${r.status === o.v ? o.on + ' border-transparent' : 'bg-white text-stone-600 border-stone-300'}`}>
                    {o.t}
                  </button>
                ))}
              </div>
            ) : (
              <span className="text-xs">{r.status ? OPTIONS.find((o) => o.v === r.status)?.t : <span className="text-stone-500">Not marked</span>}</span>
            )}
          </li>
        ))}
      </ul>
      {canEdit && rows.length > 0 && <button className="btn-primary" disabled={busy} onClick={save}>{busy ? 'Saving...' : `Save attendance for ${date}`}</button>}

      {summary.length > 0 && (
        <div className="overflow-x-auto">
          <h3 className="text-sm font-semibold mb-2">Project totals (whole duration)</h3>
          <table className="w-full text-sm [&_th]:pr-3 [&_td]:pr-3 [&_th]:whitespace-nowrap">
            <thead><tr className="text-left text-xs text-stone-500"><th className="py-1">Worker</th><th>Present</th><th>Half</th><th>Absent</th><th className="text-right">Est. wage</th></tr></thead>
            <tbody>
              {summary.map((s) => (
                <tr key={s.workerId} className="border-t">
                  <td className="py-1">{s.name} <span className="text-xs text-stone-500">{s.trade}</span></td>
                  <td>{s.present}</td><td>{s.half}</td><td>{s.absent}</td>
                  <td className="text-right">₹{s.wage.toLocaleString('en-IN')}</td>
                </tr>
              ))}
              <tr className="border-t font-semibold"><td className="py-1" colSpan={4}>Total</td><td className="text-right">₹{total.toLocaleString('en-IN')}</td></tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
