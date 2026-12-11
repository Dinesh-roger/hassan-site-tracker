import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../auth';
import { label } from '../types';
import Assistant from './Assistant';
import ChangePassword from './ChangePassword';
import { Icons } from './Icons';
import NotificationBell from './NotificationBell';
import { useMedia } from './useMedia';

const initialsOf = (s: string) => s.split(/\s+/).filter((w) => /^[A-Za-z]/.test(w)).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

export default function Layout() {
  const { user, companyName, logout } = useAuth();
  const desktop = useMedia('(min-width: 1024px)');
  const [pw, setPw] = useState(false);
  const [menu, setMenu] = useState(false);
  const isSite = user?.role === 'SITE_MANAGER';

  const links = [
    { to: '/', text: 'Overview', short: 'Overview', icon: <Icons.home />, end: true },
    { to: '/projects', text: isSite ? 'My projects' : 'Projects', short: 'Projects', icon: <Icons.projects /> },
    ...(isSite ? [] : [{ to: '/team', text: 'Team', short: 'Team', icon: <Icons.team /> }]),
    { to: '/workers', text: isSite ? 'My workers' : 'Workers', short: 'Workers', icon: <Icons.workers /> },
    ...(user?.role === 'ADMIN' ? [{ to: '/subscription', text: 'Plan & billing', short: 'Plan', icon: <Icons.plan /> }] : []),
  ];

  const logo = (
    <div className="w-9 h-9 shrink-0 rounded bg-brand-600 text-white text-sm font-bold grid place-items-center">{initialsOf(companyName) || 'ST'}</div>
  );

  return (
    <div className="min-h-screen lg:flex">
      {desktop ? (
        <aside className="w-56 shrink-0 bg-stone-900 sticky top-0 h-screen flex flex-col">
          <div className="flex items-center gap-3 px-4 py-4 border-b border-stone-800">
            {logo}
            <div className="min-w-0">
              <div className="text-sm font-semibold text-white truncate">{companyName}</div>
              <div className="text-xs text-stone-400">Site tracker</div>
            </div>
          </div>
          <nav className="flex flex-col gap-1 p-2 flex-1">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 text-sm rounded-md border-l-2 whitespace-nowrap ${isActive ? 'bg-stone-800 text-white border-brand-400' : 'text-stone-300 border-transparent hover:bg-stone-800 hover:text-white'}`}>
                {l.icon}{l.text}
              </NavLink>
            ))}
            <NotificationBell />
          </nav>
          <div className="flex items-center gap-2 px-4 py-3 border-t border-stone-800">
            <div className="min-w-0 flex-1">
              <div className="text-sm text-white truncate">{user?.name}</div>
              <div className="text-xs text-stone-400">{user && label(user.role)}</div>
              <button onClick={() => setPw(true)} className="text-xs text-stone-300 hover:text-white underline underline-offset-2 mt-1">Change password</button>
            </div>
            <button onClick={logout} title="Sign out" aria-label="Sign out" className="text-stone-400 hover:text-white"><Icons.logout /></button>
          </div>
        </aside>
      ) : (
        <header className="sticky top-0 z-40 bg-stone-900 flex items-center gap-2 pl-4 pr-2 h-14">
          {logo}
          <div className="flex-1 min-w-0 text-sm font-semibold text-white truncate">{companyName}</div>
          <NotificationBell compact />
          <div className="relative">
            <button onClick={() => setMenu(!menu)} aria-label="Account menu"
              className="w-9 h-9 rounded-full bg-stone-700 text-white text-xs font-semibold">{initialsOf(user?.name || '')}</button>
            {menu && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setMenu(false)} />
                <div className="absolute right-0 top-full mt-2 w-56 bg-white text-stone-800 border border-stone-300 rounded-md shadow-lg z-50">
                  <div className="px-4 py-3 border-b border-stone-200">
                    <div className="text-sm font-medium">{user?.name}</div>
                    <div className="text-xs text-stone-500">{user && label(user.role)}</div>
                  </div>
                  <button className="block w-full text-left px-4 py-3 text-sm hover:bg-stone-50" onClick={() => { setMenu(false); setPw(true); }}>Change password</button>
                  <button className="block w-full text-left px-4 py-3 text-sm hover:bg-stone-50 border-t border-stone-100" onClick={logout}>Sign out</button>
                </div>
              </>
            )}
          </div>
        </header>
      )}

      <main className="flex-1 min-w-0 p-4 pb-24 lg:p-8 lg:pb-8">
        <div className="max-w-6xl mx-auto"><Outlet /></div>
      </main>

      {!desktop && (
        <nav className="fixed bottom-0 inset-x-0 z-40 bg-stone-900 border-t border-stone-800 flex" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) =>
              `flex-1 flex flex-col items-center gap-0.5 pt-2 pb-2 text-[11px] border-t-2 ${isActive ? 'border-brand-400 text-white' : 'border-transparent text-stone-400'}`}>
              {l.icon}{l.short}
            </NavLink>
          ))}
        </nav>
      )}

      <Assistant />
      {pw && <ChangePassword onClose={() => setPw(false)} />}
    </div>
  );
}
