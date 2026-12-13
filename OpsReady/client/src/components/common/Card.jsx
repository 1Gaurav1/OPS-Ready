import { cn } from '../../utils/cn';

export function Card({ children, className = '', padding = true, interactive = false }) {
  return (
    <div
      className={cn(
        'rounded-xl border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(9,9,11,0.03)]',
        interactive
          ? 'transition-all duration-150 hover:border-slate-300 hover:shadow-[0_4px_12px_rgba(9,9,11,0.05)]'
          : '',
        padding ? 'p-5' : '',
        className
      )}
    >
      {children}
    </div>
  );
}
