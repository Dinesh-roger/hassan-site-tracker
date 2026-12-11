import { Project, Report, label } from '../types';

export const waLink = (t: string) => `https://wa.me/?text=${encodeURIComponent(t)}`;
export const smsLink = (t: string) => `sms:?body=${encodeURIComponent(t)}`;

export const projectText = (p: Project) =>
  `📦 ${p.name} (${p.code})\nStatus: ${label(p.status)} | Stage: ${label(p.stage)}\nProgress: ${p.progress}%\nDelivery: ${p.dueDate || '-'}${p.delayed ? ' ⚠ DELAYED' : ''}\nSite manager: ${p.siteManagerName || '-'}`;

export const reportText = (p: Project, r: Report) =>
  `📋 Daily report - ${p.name} (${p.code})\nDate: ${r.reportDate} | By: ${r.authorName}\nProgress: ${r.progressPercent}% | Workers: ${r.workersPresent}\nWork done: ${r.workDone}` +
  (r.materialsUsed ? `\nMaterials: ${r.materialsUsed}` : '') +
  (r.issues ? `\n⚠ Problem: ${r.issues}` : '');
