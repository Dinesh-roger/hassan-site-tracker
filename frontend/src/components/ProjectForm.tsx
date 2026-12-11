import { FormEvent, useEffect, useState } from 'react';
import api, { errMsg } from '../api';
import { PRIORITIES, Project, ProjectPayload, STAGES, User, label } from '../types';
import Modal from './Modal';

interface Props {
  initial?: Project;
  onClose: () => void;
  onSaved: () => void;
}

export default function ProjectForm({ initial, onClose, onSaved }: Props) {
  const [users, setUsers] = useState<User[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({
    name: initial?.name ?? '',
    customerName: initial?.customerName ?? '',
    description: initial?.description ?? '',
    priority: initial?.priority ?? 'MEDIUM',
    stage: initial?.stage ?? 'DESIGN',
    startDate: initial?.startDate ?? '',
    dueDate: initial?.dueDate ?? '',
    budget: initial?.budget != null ? String(initial.budget) : '',
    siteManagerId: initial?.siteManagerId != null ? String(initial.siteManagerId) : '',
  });

  useEffect(() => {
    api.get<User[]>('/users').then((r) => setUsers(r.data.filter((u) => u.active && u.role === 'SITE_MANAGER')));
  }, []);

  const set = (k: string, v: string) => setF((p) => ({ ...p, [k]: v }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    const payload: ProjectPayload = {
      name: f.name,
      customerName: f.customerName,
      description: f.description,
      priority: f.priority as ProjectPayload['priority'],
      stage: f.stage as ProjectPayload['stage'],
      startDate: f.startDate || null,
      dueDate: f.dueDate || null,
      budget: f.budget ? Number(f.budget) : null,
      siteManagerId: f.siteManagerId ? Number(f.siteManagerId) : null,
    };
    try {
      if (initial) await api.put(`/projects/${initial.id}`, payload);
      else await api.post('/projects', payload);
      onSaved();
    } catch (err) {
      setError(errMsg(err));
      setBusy(false);
    }
  };

  return (
    <Modal title={initial ? 'Edit Project' : 'New Project'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        <div><label className="label">Project / order name * <span className="text-stone-500">(e.g. Steel Gate - 40 units)</span></label>
          <input className="input" required value={f.name} onChange={(e) => set('name', e.target.value)} /></div>
        <div><label className="label">Customer</label>
          <input className="input" value={f.customerName} onChange={(e) => set('customerName', e.target.value)} /></div>
        <div><label className="label">Description</label>
          <textarea className="input" rows={2} value={f.description} onChange={(e) => set('description', e.target.value)} /></div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label">Priority</label>
            <select className="input" value={f.priority} onChange={(e) => set('priority', e.target.value)}>
              {PRIORITIES.map((p) => <option key={p} value={p}>{label(p)}</option>)}
            </select></div>
          <div><label className="label">Which work is going on now?</label>
            <select className="input" value={f.stage} onChange={(e) => set('stage', e.target.value)}>
              {STAGES.map((s) => <option key={s} value={s}>{label(s)}</option>)}
            </select></div>
          <div><label className="label">Start date</label>
            <input type="date" className="input" value={f.startDate} onChange={(e) => set('startDate', e.target.value)} /></div>
          <div><label className="label">Delivery date</label>
            <input type="date" className="input" value={f.dueDate} onChange={(e) => set('dueDate', e.target.value)} /></div>
          <div><label className="label">Budget (INR)</label>
            <input type="number" min="0" className="input" value={f.budget} onChange={(e) => set('budget', e.target.value)} /></div>
          <div><label className="label">Assign to Site Manager *</label>
            <select className="input" required value={f.siteManagerId} onChange={(e) => set('siteManagerId', e.target.value)}>
              <option value="">-- select site manager --</option>
              {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select></div>
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn-primary" disabled={busy}>{busy ? 'Saving...' : 'Save'}</button>
        </div>
      </form>
    </Modal>
  );
}
