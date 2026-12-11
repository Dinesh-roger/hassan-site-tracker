import { FormEvent, useCallback, useEffect, useState } from 'react';
import api, { errMsg } from '../api';
import { useAuth } from '../auth';
import { Role, User, label } from '../types';

export default function Team() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const canManageUsers = isAdmin || user?.role === 'MANAGER';
  const roleOptions: Role[] = isAdmin ? ['ADMIN', 'MANAGER', 'SITE_MANAGER'] : ['SITE_MANAGER'];
  const [users, setUsers] = useState<User[]>([]);
  const [f, setF] = useState({ name: '', email: '', password: '', role: 'SITE_MANAGER' as Role });
  const [error, setError] = useState('');

  const load = useCallback(() => { api.get<User[]>('/users').then((r) => setUsers(r.data)); }, []);
  useEffect(load, [load]);

  const add = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/users', f);
      setF({ name: '', email: '', password: '', role: 'SITE_MANAGER' });
      load();
    } catch (err) { setError(errMsg(err)); }
  };

  const toggle = async (u: User) => {
    setError('');
    try { await api.patch(`/users/${u.id}/active`, null, { params: { value: !u.active } }); load(); }
    catch (err) { setError(errMsg(err)); }
  };

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Team</h1>
      {error && <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-md p-3">{error}</p>}

      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="text-left text-xs text-stone-500">
            <th className="py-2">Name</th><th>Email</th><th>Role</th><th>Status</th><th></th>
          </tr></thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-t">
                <td className="py-2 font-medium">{u.name}</td>
                <td>{u.email}</td>
                <td>{label(u.role)}</td>
                <td>{u.active ? <span className="text-green-600">Active</span> : <span className="text-stone-500">Disabled</span>}</td>
                <td className="text-right">
                  {canManageUsers && u.id !== user?.id && (isAdmin || u.role === 'SITE_MANAGER') && (
                    <button className="text-brand-600 text-xs" onClick={() => toggle(u)}>{u.active ? 'Disable' : 'Enable'}</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {canManageUsers && (
        <form onSubmit={add} className="card grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
          <div><label className="label">Name</label><input className="input" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
          <div><label className="label">Email</label><input className="input" type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
          <div><label className="label">Password</label><input className="input" type="password" minLength={8} required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></div>
          <div><label className="label">Role</label>
            <select className="input" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value as Role })}>
              {roleOptions.map((r) => <option key={r} value={r}>{label(r)}</option>)}
            </select></div>
          <button className="btn-primary">Add member</button>
        </form>
      )}
    </div>
  );
}
