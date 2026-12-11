import { useEffect, useState } from 'react';
import api, { errMsg } from '../api';
import { Plan, Subscription as Sub } from '../types';

const PLANS: { plan: Plan; price: string; features: string[] }[] = [
  { plan: 'TRIAL', price: 'Free for 14 days', features: ['5 users', '10 projects'] },
  { plan: 'BASIC', price: '₹999 / month', features: ['15 users', '50 projects', 'Email support'] },
  { plan: 'PRO', price: '₹2,999 / month', features: ['100 users', 'Unlimited projects', 'Priority support'] },
];

export default function Subscription() {
  const [s, setS] = useState<Sub | null>(null);
  const [msg, setMsg] = useState('');

  const load = () => api.get<Sub>('/subscription').then((r) => setS(r.data));
  useEffect(() => { load(); }, []);

  const upgrade = async (plan: Plan) => {
    setMsg('');
    try {
      await api.post('/subscription/upgrade', { plan });
      setMsg(`Plan changed to ${plan} (demo - no real payment).`);
      load();
    } catch (e) { setMsg(errMsg(e)); }
  };

  if (!s) return <p className="text-stone-500">Loading...</p>;
  const ends = s.plan === 'TRIAL' ? s.trialEndsAt : s.planExpiresAt;

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Subscription</h1>
      <div className="card">
        <div className="flex flex-wrap gap-6 text-sm">
          <div><div className="text-xs text-stone-500">Current plan</div><div className="text-lg font-bold">{s.plan}</div></div>
          <div><div className="text-xs text-stone-500">{s.expired ? 'Expired on' : 'Valid until'}</div>
            <div className={s.expired ? 'text-red-600 font-semibold' : ''}>{ends || '-'}</div></div>
          <div><div className="text-xs text-stone-500">Users</div>{s.usedUsers} / {s.maxUsers}</div>
          <div><div className="text-xs text-stone-500">Projects</div>{s.usedProjects} / {s.maxProjects > 99999 ? 'Unlimited' : s.maxProjects}</div>
        </div>
      </div>
      {msg && <p className="text-sm bg-brand-50 border border-brand-200 text-brand-800 rounded-md p-3">{msg}</p>}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {PLANS.map((p) => (
          <div key={p.plan} className={`card space-y-3 ${s.plan === p.plan ? 'ring-2 ring-brand-500' : ''}`}>
            <div className="font-bold">{p.plan}</div>
            <div className="text-xl">{p.price}</div>
            <ul className="text-sm text-stone-600 list-disc pl-5">{p.features.map((f) => <li key={f}>{f}</li>)}</ul>
            {p.plan !== 'TRIAL' && (
              <button className="btn-primary w-full" disabled={s.plan === p.plan && !s.expired} onClick={() => upgrade(p.plan)}>
                {s.plan === p.plan ? (s.expired ? 'Renew' : 'Current plan') : 'Choose plan'}
              </button>
            )}
          </div>
        ))}
      </div>
      <p className="text-xs text-stone-500">Demo mode: upgrading does not charge money. Integrate Razorpay in SubscriptionService.upgrade() for real payments.</p>
    </div>
  );
}
