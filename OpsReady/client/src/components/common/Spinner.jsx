import { Loader2 } from 'lucide-react';
import { cn } from '../../utils/cn';

const SIZES = {
  sm: 'h-4 w-4',
  md: 'h-6 w-6',
  lg: 'h-8 w-8',
};

export function Spinner({ size = 'md', label = 'Loading...', className = '' }) {
  return (
    <div className={cn('inline-flex items-center gap-2 text-slate-500', className)} role="status">
      <Loader2
        className={cn('animate-spin text-indigo-600', SIZES[size] || SIZES.md)}
        aria-hidden="true"
      />
      {label ? <span className="text-sm font-medium">{label}</span> : null}
    </div>
  );
}
