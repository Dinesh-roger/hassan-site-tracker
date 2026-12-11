import { FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errMsg } from '../api';
import { useAuth } from '../auth';
import { AuthResponse } from '../types';

const TEST_ACCOUNTS = [['Manager', 'manager'], ['Site manager 1', 'site1'], ['Site manager 2', 'site2']];

export default function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState(import.meta.env.DEV ? 'manager@hassanbrothers.com' : '');
  const [password, setPassword] = useState(import.meta.env.DEV ? 'Admin@123' : '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const r = await api.post<AuthResponse>('/auth/login', { email, password });
      login(r.data);
    } catch (err) {
      setError(errMsg(err));
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen lg:grid grid-cols-1 lg:grid-cols-2">
      <div className="hidden lg:flex flex-col justify-between bg-stone-900 p-12">
        <div className="text-xs tracking-[0.2em] uppercase text-stone-400">Site tracker</div>
        <div className="max-w-md">
          <h1 className="text-3xl font-semibold text-white leading-snug">Know where every order stands without phoning the shop floor.</h1>
          <p className="mt-4 text-stone-400 leading-relaxed">
            Managers create projects and assign them to a site. Site managers post the day's work, attendance and photos. The numbers here move as they report.
          </p>
        </div>
        <div className="text-xs text-stone-400">Fabrication, assembly and dispatch in one place.</div>
      </div>

      <div className="flex items-center justify-center p-6 min-h-screen lg:min-h-0">
        <form onSubmit={submit} className="w-full max-w-sm space-y-4">
          <div>
            <h2 className="text-xl font-semibold">Sign in</h2>
            <p className="text-sm text-stone-500 mt-1">Use the account your manager gave you.</p>
          </div>
          <div><label className="label" htmlFor="email">Email</label>
            <input id="email" autoComplete="username" className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          <div><label className="label" htmlFor="password">Password</label>
            <input id="password" autoComplete="current-password" className="input" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} /></div>
          {error && <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2">{error}</p>}
          <button className="btn-primary w-full" disabled={busy}>{busy ? 'Signing in...' : 'Sign in'}</button>

          {import.meta.env.DEV && (
          <div className="pt-4 border-t border-stone-200 text-xs text-stone-500">
            Test accounts (password Admin@123):
            <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1">
              {TEST_ACCOUNTS.map(([n, e]) => (
                <button type="button" key={e} className="text-brand-700 hover:underline"
                  onClick={() => { setEmail(`${e}@hassanbrothers.com`); setPassword('Admin@123'); }}>{n}</button>
              ))}
            </div>
          </div>
          )}
          {(import.meta.env.DEV || import.meta.env.VITE_ALLOW_SIGNUP === 'true') && (
          <p className="text-sm text-stone-600">Setting up a new company? <Link to="/register" className="text-brand-700 font-medium hover:underline">Start a free trial</Link></p>
          )}
        </form>
      </div>
    </div>
  );
}
