import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import { every } from '../lib/poll';
import { useAuth } from '../auth';
import { ProgressBar } from '../components/Badges';
import PageHeader from '../components/PageHeader';
import { Dashboard as Data, label } from '../types';

export default function Dashboard() {
  const { user } = useAuth();
  const isSite = user?.role === 'SITE_MANAGER';
  const [d, setD] = useState<Data | null>(null);

  useEffect(() => {
    const load = () => api.get<Data>('/dashboard').then((r) => setD(r.data));
    load();
    return every(load, 15000);
  }, []);

  if (!d) return <p className="text-stone-500">Loading...</p>;
  const maxStage = Math.max(1, ...Object.values(d.byStage));
  const figures: [string, number, string][] = [
    [isSite ? 'My projects' : 'All projects', d.totalProjects, ''],
    ['Running', d.inProgress, ''],
    ['Completed', d.completed, ''],
    ['Late', d.delayed, d.delayed ? 'text-red-700' : ''],
    ['Reported today', d.reportsToday, ''],
    ['My open tasks', d.myOpenTasks, d.myOpenTasks ? 'text-amber-700' : ''],
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Overview"
        sub={new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} />

      <div className="card !p-0 grid grid-cols-2 lg:grid-cols-6 gap-px bg-stone-200 overflow-hidden">
        {figures.map(([t, v, tone]) => (
          <div key={t} className="p-4 bg-white">
            <div className="label !mb-1">{t}</div>
            <div className={`text-2xl font-semibold tabular-nums ${tone}`}>{v}</div>
          </div>
        ))}
      </div>

      {d.totalProjects === 0 && (
        <div className="card text-center py-10 text-stone-600">
          {isSite ? 'No project is assigned to you yet.' : 'No projects yet.'}
          {!isSite && <div className="mt-3"><Link to="/projects" className="btn-primary">Create the first project</Link></div>}
        </div>
      )}

      {d.noUpdateToday.length > 0 && (
        <div className="card !p-0 border-l-4 border-l-amber-500">
          <div className="px-4 py-3 border-b border-stone-200 font-medium text-sm">
            {isSite ? 'You still need to send today\'s report for' : 'No report received today from'}
          </div>
          <ul className="divide-y divide-stone-100 text-sm">
            {d.noUpdateToday.map((p) => (
              <li key={p.id} className="px-4 py-2.5 flex flex-wrap gap-x-3">
                <Link to={`/projects/${p.id}`} className="font-medium text-brand-700 hover:underline">{p.name}</Link>
                <span className="text-stone-500">{p.siteManagerName}</span>
                <span className="text-stone-500 ml-auto">{p.lastReportDate ? `last report ${p.lastReportDate}` : 'no report yet'}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card !p-0">
          <div className="px-4 py-3 border-b border-stone-200 font-medium text-sm">Delivery dates</div>
          {d.dueSoon.length === 0 && <p className="p-4 text-sm text-stone-500">No open projects with a delivery date.</p>}
          <ul className="divide-y divide-stone-100">
            {d.dueSoon.map((p) => (
              <li key={p.id} className="px-4 py-3">
                <div className="flex justify-between gap-3 text-sm">
                  <Link to={`/projects/${p.id}`} className="font-medium hover:underline">{p.name}</Link>
                  <span className={`whitespace-nowrap ${p.delayed ? 'text-red-700 font-medium' : 'text-stone-500'}`}>{p.delayed ? 'Late, ' : ''}{p.dueDate}</span>
                </div>
                <div className="mt-1.5"><ProgressBar value={p.progress} /></div>
              </li>
            ))}
          </ul>
        </div>

        <div className="card !p-0">
          <div className="px-4 py-3 border-b border-stone-200 font-medium text-sm">Open projects by stage</div>
          <div className="p-4 space-y-2.5">
            {Object.entries(d.byStage).map(([stage, n]) => (
              <div key={stage} className="flex items-center gap-3 text-sm">
                <div className="w-40 text-stone-600">{label(stage)}</div>
                <div className="flex-1 h-2 bg-stone-100 rounded-sm">
                  <div className="h-full bg-stone-700 rounded-sm" style={{ width: `${(n / maxStage) * 100}%` }} />
                </div>
                <div className="w-5 text-right tabular-nums">{n}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card !p-0">
        <div className="px-4 py-3 border-b border-stone-200 font-medium text-sm">Recent activity</div>
        {d.recentUpdates.length === 0 && <p className="p-4 text-sm text-stone-500">Nothing yet.</p>}
        <ul className="divide-y divide-stone-100 text-sm">
          {d.recentUpdates.map((u) => (
            <li key={u.id} className="px-4 py-2.5 flex flex-wrap gap-x-3">
              <Link to={`/projects/${u.projectId}`} className="font-medium text-brand-700 hover:underline">{u.projectName}</Link>
              <span className="text-stone-700">{u.message}</span>
              <span className="text-stone-500 text-xs ml-auto self-center">{u.author}, {new Date(u.createdAt).toLocaleString()}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
