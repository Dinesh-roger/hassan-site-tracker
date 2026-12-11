import { FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errMsg } from '../api';
import { useAuth } from '../auth';
import { AuthResponse } from '../types';

export default function Register() {
  const { login } = useAuth();
  const [f, setF] = useState({ companyName: '', name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k: string, v: string) => setF((p) => ({ ...p, [k]: v }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const r = await api.post<AuthResponse>('/auth/register', f);
      login(r.data);
    } catch (err) {
      setError(errMsg(err));
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <form onSubmit={submit} className="card w-full max-w-sm space-y-4">
        <div>
          <h1 className="text-xl font-bold">Start your 14-day free trial</h1>
          <p className="text-sm text-stone-500">Create a workspace for your company</p>
        </div>
        <div><label className="label">Company name</label>
          <input className="input" required value={f.companyName} onChange={(e) => set('companyName', e.target.value)} /></div>
        <div><label className="label">Your name</label>
          <input className="input" required value={f.name} onChange={(e) => set('name', e.target.value)} /></div>
        <div><label className="label">Email</label>
          <input className="input" type="email" required value={f.email} onChange={(e) => set('email', e.target.value)} /></div>
        <div><label className="label">Password (min 8)</label>
          <input className="input" type="password" minLength={8} required value={f.password} onChange={(e) => set('password', e.target.value)} /></div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Creating...' : 'Create workspace'}</button>
        <p className="text-sm text-center text-stone-600">
          Already registered? <Link to="/login" className="text-brand-600 font-medium">Sign in</Link>
        </p>
      </form>
    </div>
  );
}
