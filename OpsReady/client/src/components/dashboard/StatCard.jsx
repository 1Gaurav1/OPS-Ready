import { Card } from '../common';
import { cn } from '../../utils/cn';

const TONE_CLASSES = {
  neutral: 'bg-slate-100 text-slate-600',
  indigo: 'bg-indigo-50 text-indigo-600',
  emerald: 'bg-emerald-50 text-emerald-600',
  amber: 'bg-amber-50 text-amber-600',
  red: 'bg-red-50 text-red-600',
};

export function StatCard({
  label,
  value,
  subtext,
  icon: Icon,
  tone = 'neutral',
}) {
  return (
    <Card interactive className="flex items-start justify-between gap-3">
      <div>
        <p className="text-xs font-medium text-slate-500">{label}</p>
        <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
          {value}
        </p>
        {subtext ? <p className="mt-1 text-xs text-slate-400">{subtext}</p> : null}
      </div>
      {Icon ? (
        <div
          className={cn(
            'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg',
            TONE_CLASSES[tone] || TONE_CLASSES.neutral
          )}
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
        </div>
      ) : null}
    </Card>
  );
}
