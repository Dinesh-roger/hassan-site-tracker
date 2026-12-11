import api from '../api';
import { AttSummary, Project, Report, label } from '../types';

const toDataUrl = (b: Blob) =>
  new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result as string); r.onerror = rej; r.readAsDataURL(b); });
const dims = (u: string) =>
  new Promise<{ w: number; h: number }>((res) => { const i = new Image(); i.onload = () => res({ w: i.width, h: i.height }); i.onerror = () => res({ w: 4, h: 3 }); i.src = u; });

/** Builds the PDF in the browser (jsPDF). Note: default PDF fonts support English only. */
export async function exportProjectPdf(p: Project, reports: Report[], companyName: string) {
  const { jsPDF } = await import('jspdf');
  const summary = (await api.get<AttSummary[]>(`/projects/${p.id}/attendance/summary`)).data;
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const M = 14, TW = 182;
  let y = M;
  const ensure = (h: number) => { if (y + h > 282) { doc.addPage(); y = M; } };
  const write = (t: string, size = 10, bold = false, color: [number, number, number] = [30, 41, 59], gap = 1.5) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(size);
    doc.setTextColor(color[0], color[1], color[2]);
    const lines = doc.splitTextToSize(t, TW) as string[];
    const lh = size * 0.42;
    ensure(lines.length * lh + gap);
    doc.text(lines, M, y + lh * 0.8);
    y += lines.length * lh + gap;
  };

  write(companyName, 10, false, [100, 116, 139]);
  write(`${p.name}`, 18, true, [15, 23, 42], 2);
  write(`${p.code}${p.customerName ? '  |  Customer: ' + p.customerName : ''}`, 10);
  write(`Status: ${label(p.status)}   Stage: ${label(p.stage)}   Priority: ${label(p.priority)}`, 10);
  write(`Progress: ${p.progress}%   Start: ${p.startDate || '-'}   Delivery: ${p.dueDate || '-'}${p.delayed ? '  (DELAYED)' : ''}`, 10);
  write(`Manager: ${p.managerName || '-'}   Site manager: ${p.siteManagerName || '-'}`, 10, false, [30, 41, 59], 5);

  if (summary.length) {
    write('Worker attendance summary', 13, true, [15, 23, 42], 2);
    let total = 0;
    summary.forEach((s) => {
      total += s.wage;
      write(`${s.name}${s.trade ? ' (' + s.trade + ')' : ''}:  Present ${s.present}, Half day ${s.half}, Absent ${s.absent}  -  Rs. ${s.wage.toLocaleString('en-IN')}`, 10, false, [30, 41, 59], 1);
    });
    write(`Estimated wages total: Rs. ${total.toLocaleString('en-IN')}`, 10, true, [30, 41, 59], 5);
  }

  write(`Daily site reports (${reports.length})`, 13, true, [15, 23, 42], 3);
  for (const r of reports) {
    ensure(24);
    doc.setDrawColor(203, 213, 225);
    doc.line(M, y, M + TW, y);
    y += 2;
    write(`${r.reportDate}  |  ${r.authorName}  |  Progress ${r.progressPercent}%  |  Workers ${r.workersPresent}${r.stage ? '  |  ' + label(r.stage) : ''}`, 10, true);
    write(r.workDone, 10);
    if (r.materialsUsed) write(`Materials: ${r.materialsUsed}`, 9, false, [100, 116, 139]);
    if (r.issues) write(`Problem / delay: ${r.issues}`, 9, true, [185, 28, 28]);

    const photos = r.photos || [];
    for (let i = 0; i < photos.length; i += 3) {
      ensure(46);
      let x = M;
      for (const name of photos.slice(i, i + 3)) {
        try {
          const blob = (await api.get(`/files/${name}`, { responseType: 'blob' })).data as Blob;
          const url = await toDataUrl(blob);
          const d = await dims(url);
          const k = Math.min(56 / d.w, 42 / d.h);
          const fmt = blob.type.includes('png') ? 'PNG' : blob.type.includes('webp') ? 'WEBP' : 'JPEG';
          doc.addImage(url, fmt, x, y, d.w * k, d.h * k);
        } catch { /* skip a photo that cannot be loaded */ }
        x += 60;
      }
      y += 45;
    }
    y += 2;
  }

  const n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(`${companyName}  -  generated ${new Date().toLocaleDateString('en-IN')}  -  page ${i} of ${n}`, M, 290);
  }
  doc.save(`${p.code}-report.pdf`);
}
