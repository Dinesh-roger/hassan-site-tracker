import { ReactNode } from 'react';

const make = (paths: ReactNode) => () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths}</svg>
);

export const Icons = {
  home: make(<><path d="M3 11l9-8 9 8" /><path d="M5 10v10h14V10" /></>),
  projects: make(<><rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" /><rect x="3" y="14" width="7" height="7" /><rect x="14" y="14" width="7" height="7" /></>),
  team: make(<><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6" /><path d="M16 4.6a3.5 3.5 0 010 6.8" /><path d="M18 14.3c2.2.7 3.5 2.6 3.5 5.7" /></>),
  workers: make(<><path d="M4 18h16" /><path d="M6 18a6 6 0 0112 0" /><path d="M12 7V4" /><path d="M9 8h6" /></>),
  plan: make(<><rect x="3" y="6" width="18" height="12" rx="2" /><path d="M3 10h18" /></>),
  bell: make(<><path d="M6 16v-5a6 6 0 0112 0v5l1.5 2h-15z" /><path d="M10 21h4" /></>),
  chat: make(<path d="M4 5h16v11H10l-5 4v-4H4z" />),
  logout: make(<><path d="M9 4H5v16h4" /><path d="M16 8l4 4-4 4" /><path d="M20 12H9" /></>),
};
