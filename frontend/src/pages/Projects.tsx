import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { every } from '../lib/poll';
import { useAuth } from '../auth';
import { Badge, ProgressBar } from '../components/Badges';
import PageHeader from '../components/PageHeader';
import ProjectForm from '../components/ProjectForm';
import { PROJECT_STATUSES, Project, label, updateText } from '../types';

export default function Projects() {
  const { user } = useAuth();
  const nav = useNavigate();
  const isSite = user?.role === 'SITE_MANAGER';
  const [list, setList] = useState<Project[]>([]);
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const first = useRef(true);

  const load = useCallback(() => {
    api.get<Project[]>('/projects', { params: { status: status || undefined, q: q || undefined } })
      .then((r) => setList(r.data))
      .finally(() => setLoading(false));
  }, [status, q]);

  useEffect(() => {
    const t = setTimeout(load, first.current ? 0 : 250);
    first.current = false;
    const stop = every(load, 15000);
    return () => { clearTimeout(t); stop(); };
  }, [load]);

  return (
    <div className="space-y-5">
      <PageHeader title={isSite ? 'My projects' : 'Projects'}
        sub={isSite ? 'Projects your manager has assigned to you' : 'Create a project and assign it to a site manager'}>
        {!isSite && <button className="btn-primary" onClick={() => setShowForm(true)}>New project</button>}
      </PageHeader>

      <div className="flex flex-wrap gap-3">
        <input aria-label="Search projects" className="input !w-64" placeholder="Search by name, code or customer" value={q} onChange={(e) => setQ(e.target.value)} />
        <select aria-label="Filter by status" className="input !w-44" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          {PROJECT_STATUSES.map((s) => <option key={s} value={s}>{label(s)}</option>)}
        </select>
      </div>

      <div className="card !p-0 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-stone-50 border-b border-stone-200">
            <tr>
              <th className="th">Project</th><th className="th">Site manager</th><th className="th">Stage</th>
              <th className="th">Status</th><th className="th w-44">Progress</th><th className="th">Delivery</th><th className="th">Site report</th>
            </tr>
          </thead>
          <tbody>
            {!loading && list.length === 0 && (
              <tr><td colSpan={7} className="td text-stone-500 py-10 text-center">
                {isSite ? 'No project has been assigned to you yet.' : 'No projects yet. Use "New project" to add the first one.'}
              </td></tr>
            )}
            {list.map((p) => (
              <tr key={p.id} onClick={() => nav(`/projects/${p.id}`)} className="border-b border-stone-100 last:border-0 hover:bg-stone-50 cursor-pointer">
                <td className="td">
                  <div className="font-medium text-stone-900">{p.name}</div>
                  <div className="text-xs text-stone-500">{p.code}{p.customerName ? ` · ${p.customerName}` : ''}</div>
                </td>
                <td className="td">{p.siteManagerName || <span className="text-stone-500">Not assigned</span>}</td>
                <td className="td whitespace-nowrap">{label(p.stage)}</td>
                <td className="td"><Badge value={p.status} /></td>
                <td className="td"><ProgressBar value={p.progress} /></td>
                <td className={`td whitespace-nowrap ${p.delayed ? 'text-red-700 font-medium' : ''}`}>
                  {p.dueDate || '-'}{p.delayed && <div className="text-xs">Late</div>}
                </td>
                <td className="td text-xs text-stone-500 whitespace-nowrap">{updateText(p.lastReportDate)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showForm && <ProjectForm onClose={() => setShowForm(false)} onSaved={() => { setShowForm(false); load(); }} />}
    </div>
  );
}
