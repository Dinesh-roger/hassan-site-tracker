import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { errMsg } from '../api';
import { useAuth } from '../auth';
import { Badge, ProgressBar } from '../components/Badges';
import ProjectForm from '../components/ProjectForm';
import AuthImage from '../components/AuthImage';
import AttendancePanel from '../components/AttendancePanel';
import { shrink } from '../lib/imageTools';
import { exportProjectPdf } from '../lib/pdf';
import { newKey } from '../lib/ids';
import { every } from '../lib/poll';
import { projectText, reportText, smsLink, waLink } from '../lib/share';
import { useToast } from '../components/Toast';
import { Log, PROJECT_STATUSES, Project, Report, STAGES, TASK_STATUSES, Task, TaskStatus, User, label, updateText } from '../types';

export default function ProjectDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const { user, companyName } = useAuth();
  const toast = useToast();
  const canManage = user?.role !== 'SITE_MANAGER';
  const isSite = user?.role === 'SITE_MANAGER';
  const isAdmin = user?.role === 'ADMIN';

  const [p, setP] = useState<Project | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [logs, setLogs] = useState<Log[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [sending, setSending] = useState(false);
  const [reportKey, setReportKey] = useState(newKey);
  const [r, setR] = useState({ workDone: '', progressPercent: 0, workersPresent: '', materialsUsed: '', issues: '', stage: 'DESIGN' as string });
  const [users, setUsers] = useState<User[]>([]);
  const [edit, setEdit] = useState(false);
  const [error, setError] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [note, setNote] = useState('');
  const [t, setT] = useState({ title: '', assigneeId: '', dueDate: '' });

  const load = useCallback(async () => {
    try {
      const [a, b, c, d] = await Promise.all([
        api.get<Project>(`/projects/${id}`),
        api.get<Task[]>(`/projects/${id}/tasks`),
        api.get<Log[]>(`/projects/${id}/updates`),
        api.get<Report[]>(`/projects/${id}/reports`),
      ]);
      setP(a.data); setTasks(b.data); setLogs(c.data); setReports(d.data);
    } catch (e) { setError(errMsg(e)); }
  }, [id]);

  useEffect(() => {
    load();
    if (canManage) api.get<User[]>('/users').then((r) => setUsers(r.data.filter((u) => u.active)));
  }, [load]);

  // live refresh every 15 s, and prefill the report form with current progress/stage
  useEffect(() => every(load, 15000), [load]);
  useEffect(() => {
    if (!p) return;
    setR((x) => ({ ...x, progressPercent: p.progress, stage: p.stage }));
    setT((x) => ({ ...x, assigneeId: p.siteManagerId ? String(p.siteManagerId) : '' }));
  }, [p?.id]);

  const downloadPdf = async () => {
    if (!p) return;
    setPdfBusy(true);
    try { await exportProjectPdf(p, reports, companyName); toast('PDF downloaded'); }
    catch (e) { toast(errMsg(e), false); }
    setPdfBusy(false);
  };

  const submitReport = (e: FormEvent) => {
    e.preventDefault();
    if (sending) return;
    setSending(true);
    run(async () => {
      let photos: string[] = [];
      if (files.length) {
        const fd = new FormData();
        for (const f of files) fd.append('files', await shrink(f), 'photo.jpg');
        photos = (await api.post<string[]>(`/projects/${id}/photos`, fd)).data;
      }
      await api.post(`/projects/${id}/reports`, { ...r, workersPresent: Number(r.workersPresent || 0), photos, clientKey: reportKey });
      setR((x) => ({ ...x, workDone: '', workersPresent: '', materialsUsed: '', issues: '' }));
      setFiles([]);
      setReportKey(newKey());
    }).finally(() => setSending(false));
  };

  const run = async (fn: () => Promise<unknown>) => {
    setError('');
    try { await fn(); await load(); toast('Saved'); } catch (e) { setError(errMsg(e)); toast(errMsg(e), false); }
  };

  const changeStatus = (status: string) =>
    run(async () => {
      await api.patch(`/projects/${id}/status`, { status, note: statusNote });
      setStatusNote('');
    });

  const addTask = (e: FormEvent) => {
    e.preventDefault();
    run(async () => {
      await api.post(`/projects/${id}/tasks`, {
        title: t.title, assigneeId: t.assigneeId ? Number(t.assigneeId) : null, dueDate: t.dueDate || null,
      });
      setT((x) => ({ title: '', assigneeId: x.assigneeId, dueDate: '' }));
    });
  };

  const addNote = (e: FormEvent) => {
    e.preventDefault();
    run(async () => {
      await api.post(`/projects/${id}/updates`, { message: note });
      setNote('');
    });
  };

  const nextStage = () =>
    run(() => api.put(`/projects/${id}`, {
      name: p!.name, customerName: p!.customerName ?? '', description: p!.description ?? '',
      priority: p!.priority, stage: STAGES[Math.min(STAGES.indexOf(p!.stage) + 1, STAGES.length - 1)],
      startDate: p!.startDate ?? null, dueDate: p!.dueDate ?? null, budget: p!.budget ?? null, siteManagerId: p!.siteManagerId ?? null,
    }));

  const removeProject = async () => {
    if (!confirm('Delete this project and all its tasks?')) return;
    try { await api.delete(`/projects/${id}`); nav('/projects'); } catch (e) { setError(errMsg(e)); }
  };

  if (!p) return <p className="text-stone-500">{error || 'Loading...'}</p>;
  const stageIdx = STAGES.indexOf(p.stage);

  return (
    <div className="space-y-5">
      <Link to="/projects" className="text-sm text-brand-600">&larr; All projects</Link>

      <div className="card space-y-3">
        <div className="flex flex-wrap justify-between gap-3">
          <div>
            <div className="text-xs text-stone-500">{p.code}{p.customerName ? ` · ${p.customerName}` : ''}</div>
            <h1 className="text-2xl font-bold">{p.name}</h1>
            {p.description && <p className="text-sm text-stone-600 mt-1">{p.description}</p>}
          </div>
          <div className="flex items-start gap-2">
            <Badge value={p.status} /><Badge value={p.priority} />
            {p.delayed && <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-red-600 text-white">Delayed</span>}
          </div>
        </div>
        <ProgressBar value={p.progress} />
        <div className="flex flex-wrap gap-2">
          <button className="btn-ghost" onClick={downloadPdf} disabled={pdfBusy}>{pdfBusy ? 'Preparing PDF...' : 'Download PDF report'}</button>
          <a className="btn-ghost" target="_blank" rel="noreferrer" href={waLink(projectText(p))}>Share on WhatsApp</a>
          <a className="btn-ghost" href={smsLink(projectText(p))}>Send SMS</a>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-sm">
          <div><div className="text-xs text-stone-500">Created by (Manager)</div>{p.managerName || '-'}</div>
          <div><div className="text-xs text-stone-500">Site manager</div>{p.siteManagerName || 'Not assigned'}</div>
          <div><div className="text-xs text-stone-500">Start</div>{p.startDate || '-'}</div>
          <div><div className="text-xs text-stone-500">Due</div>{p.dueDate || '-'}</div>
          <div><div className="text-xs text-stone-500">Budget</div>{p.budget != null ? `₹${Number(p.budget).toLocaleString('en-IN')}` : '-'}</div>
        </div>

        <div className="flex flex-wrap gap-1 pt-2">
          {STAGES.map((s, i) => (
            <div key={s} className={`flex-1 min-w-[110px] text-center text-xs py-2 rounded ${
              i < stageIdx ? 'bg-green-100 text-green-700' : i === stageIdx ? 'bg-brand-600 text-white font-semibold' : 'bg-stone-100 text-stone-500'}`}>
              {label(s)}
            </div>
          ))}
        </div>

        {canManage && stageIdx < STAGES.length - 1 && (
          <button className="btn-primary" onClick={nextStage}>{label(p.stage)} finished → move to {label(STAGES[stageIdx + 1])}</button>
        )}
        {canManage && (
          <div className="flex flex-wrap gap-2 items-end pt-2 border-t">
            <div><label className="label">Order status</label>
              <select className="input !w-40" value={p.status} onChange={(e) => changeStatus(e.target.value)}>
                {PROJECT_STATUSES.map((s) => <option key={s} value={s}>{label(s)}</option>)}
              </select></div>
            <div className="flex-1 min-w-[160px]"><label className="label">Note for status change (optional)</label>
              <input className="input" value={statusNote} onChange={(e) => setStatusNote(e.target.value)} /></div>
            <button className="btn-ghost" onClick={() => setEdit(true)}>Edit details</button>
            <button className="btn-danger" onClick={removeProject}>Delete</button>
          </div>
        )}
      </div>

      {error && <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-md p-3">{error}</p>}

      <AttendancePanel projectId={Number(id)} canEdit={isSite}
        onSaved={(n) => setR((x) => ({ ...x, workersPresent: String(n) }))} />

      <div className="card space-y-4">
        <h2 className="font-semibold">Daily site reports <span className="text-xs font-normal text-stone-500">({updateText(p.lastReportDate)})</span></h2>
        {isSite && p.status !== 'COMPLETED' && p.status !== 'CANCELLED' && (
          <form onSubmit={submitReport} className="grid grid-cols-1 md:grid-cols-6 gap-3 bg-brand-50 p-4 rounded-md">
            <div className="md:col-span-6"><label className="label">What work was done today? *</label>
              <textarea className="input" rows={2} required value={r.workDone} onChange={(e) => setR({ ...r, workDone: e.target.value })} /></div>
            <div className="md:col-span-2"><label className="label">Overall progress: {r.progressPercent}%</label>
              <input type="range" min={0} max={100} className="w-full" value={r.progressPercent} onChange={(e) => setR({ ...r, progressPercent: Number(e.target.value) })} /></div>
            <div className="md:col-span-2"><label className="label">Workers present today</label>
              <input type="number" min={0} className="input" value={r.workersPresent} onChange={(e) => setR({ ...r, workersPresent: e.target.value })} /></div>
            <div className="md:col-span-2"><label className="label">Now working on stage</label>
              <select className="input" value={r.stage} onChange={(e) => setR({ ...r, stage: e.target.value })}>
                {STAGES.map((s) => <option key={s} value={s}>{label(s)}</option>)}</select></div>
            <div className="md:col-span-3"><label className="label">Materials used</label>
              <input className="input" value={r.materialsUsed} onChange={(e) => setR({ ...r, materialsUsed: e.target.value })} /></div>
            <div className="md:col-span-3"><label className="label">Problems / delays (optional)</label>
              <input className="input" value={r.issues} onChange={(e) => setR({ ...r, issues: e.target.value })} /></div>
            <div className="md:col-span-6"><label className="label">Site photos (max 6)</label>
              <input type="file" accept="image/*" multiple capture="environment" className="text-sm w-full max-w-full"
                onChange={(e) => setFiles(Array.from(e.target.files || []).slice(0, 6))} />
              {files.length > 0 && <div className="text-xs text-stone-500 mt-1">{files.length} photo(s) selected</div>}</div>
            <button className="btn-primary md:col-span-6" disabled={sending}>{sending ? 'Sending...' : "Submit today's report"}</button>
          </form>
        )}
        {reports.length === 0 && <p className="text-sm text-stone-500">No reports yet.{p.siteManagerName ? '' : ' Assign a site manager first (Edit details).'}</p>}
        <ul className="divide-y">
          {reports.map((x) => (
            <li key={x.id} className="py-3 text-sm space-y-1">
              <div className="flex flex-wrap gap-x-3 text-xs text-stone-500">
                <b className="text-stone-700">{x.reportDate}</b><span>{x.authorName}</span>
                <span>{x.workersPresent} workers</span>{x.stage && <span>Stage: {label(x.stage)}</span>}
                <span className="ml-auto font-semibold text-brand-600">{x.progressPercent}%</span>
              </div>
              <div>{x.workDone}</div>
              {x.materialsUsed && <div className="text-xs text-stone-500">Materials: {x.materialsUsed}</div>}
              {x.issues && <div className="text-xs text-red-600 bg-red-50 rounded px-2 py-1">Problem: {x.issues}</div>}
              {x.photos && x.photos.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">{x.photos.map((n) => <AuthImage key={n} name={n} className="w-24 h-24" />)}</div>
              )}
              <div className="flex gap-5 text-sm pt-1">
                <a className="text-green-700 font-medium py-1" target="_blank" rel="noreferrer" href={waLink(reportText(p, x))}>WhatsApp</a>
                <a className="text-stone-600 font-medium py-1" href={smsLink(reportText(p, x))}>SMS</a>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="card">
          <h2 className="font-semibold mb-3">Tasks ({p.doneTasks}/{p.totalTasks} done)</h2>
          {tasks.length === 0 && <p className="text-sm text-stone-500">No tasks yet.</p>}
          <ul className="divide-y">
            {tasks.map((k) => {
              const canChange = canManage || isSite;
              return (
                <li key={k.id} className="py-2 flex items-center gap-2 text-sm">
                  <div className="flex-1">
                    <div className={k.status === 'DONE' ? 'line-through text-stone-500' : 'font-medium'}>{k.title}</div>
                    <div className="text-xs text-stone-500">{k.assigneeName || 'Unassigned'}{k.dueDate ? ` · due ${k.dueDate}` : ''}</div>
                  </div>
                  {canChange ? (
                    <select className="input !w-32 !py-1" value={k.status}
                      onChange={(e) => run(() => api.patch(`/tasks/${k.id}/status`, { status: e.target.value as TaskStatus }))}>
                      {TASK_STATUSES.map((s) => <option key={s} value={s}>{label(s)}</option>)}
                    </select>
                  ) : <Badge value={k.status} />}
                  {canManage && (
                    <button className="text-red-500 text-lg leading-none" title="Delete task"
                      onClick={() => run(() => api.delete(`/tasks/${k.id}`))}>&times;</button>
                  )}
                </li>
              );
            })}
          </ul>

          {canManage && (
            <form onSubmit={addTask} className="mt-4 pt-4 border-t grid grid-cols-6 gap-2">
              <input className="input col-span-6" placeholder="Task for the site manager" required value={t.title}
                onChange={(e) => setT({ ...t, title: e.target.value })} />
              <select className="input col-span-3" value={t.assigneeId} onChange={(e) => setT({ ...t, assigneeId: e.target.value })}>
                {users.filter((u) => u.id === p.siteManagerId).map((u) => <option key={u.id} value={u.id}>{u.name} (site manager)</option>)}
                {!p.siteManagerId && <option value="">No site manager assigned</option>}
              </select>
              <input type="date" className="input col-span-3" value={t.dueDate} onChange={(e) => setT({ ...t, dueDate: e.target.value })} />
              <button className="btn-primary col-span-6">Add task</button>
            </form>
          )}
        </div>

        <div className="card">
          <h2 className="font-semibold mb-3">Updates timeline</h2>
          <form onSubmit={addNote} className="flex gap-2 mb-4">
            <input className="input" placeholder="Post a progress update..." required maxLength={1000}
              value={note} onChange={(e) => setNote(e.target.value)} />
            <button className="btn-primary">Post</button>
          </form>
          <ul className="space-y-3">
            {logs.map((l) => (
              <li key={l.id} className="border-l-2 border-brand-300 pl-3 text-sm">
                <div>{l.message}</div>
                <div className="text-xs text-stone-500">{l.author} · {new Date(l.createdAt).toLocaleString()}</div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {edit && <ProjectForm initial={p} onClose={() => setEdit(false)} onSaved={() => { setEdit(false); load(); }} />}
    </div>
  );
}
