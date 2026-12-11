import { label } from '../types';

const dot: Record<string, string> = {
  PLANNED: 'bg-stone-400', IN_PROGRESS: 'bg-brand-600', ON_HOLD: 'bg-amber-500', COMPLETED: 'bg-green-600', CANCELLED: 'bg-stone-400',
  LOW: 'bg-stone-400', MEDIUM: 'bg-sky-500', HIGH: 'bg-orange-500', URGENT: 'bg-red-600',
  TODO: 'bg-stone-400', DONE: 'bg-green-600',
};

export function Badge({ value }: { value: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-stone-700 whitespace-nowrap">
      <span className={`w-2 h-2 rounded-full ${dot[value] || 'bg-stone-300'}`} />
      {label(value)}
    </span>
  );
}

export function ProgressBar({ value }: { value: number }) {
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 bg-stone-200 rounded-full overflow-hidden">
        <div className="h-full bg-brand-600" style={{ width: `${value}%` }} />
      </div>
      <span className="text-xs text-stone-600 w-9 text-right tabular-nums">{value}%</span>
    </div>
  );
}
