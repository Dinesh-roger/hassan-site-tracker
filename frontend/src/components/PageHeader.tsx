import { ReactNode } from 'react';

export default function PageHeader({ title, sub, children }: { title: string; sub?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end gap-3 pb-4 border-b border-stone-300">
      <div className="mr-auto">
        <h1 className="text-xl font-semibold">{title}</h1>
        {sub && <p className="text-sm text-stone-500 mt-0.5">{sub}</p>}
      </div>
      {children}
    </div>
  );
}
