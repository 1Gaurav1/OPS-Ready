import { forwardRef, useId } from 'react';
import { cn } from '../../utils/cn';

export const Textarea = forwardRef(function Textarea(
  { label, error, helperText, className = '', id: providedId, rows = 3, ...props },
  ref
) {
  const generatedId = useId();
  const id = providedId || generatedId;

  return (
    <div className="w-full space-y-1.5">
      {label ? (
        <label
          htmlFor={id}
          className="block text-xs font-medium tracking-wide text-slate-700"
        >
          {label}
          {props.required ? <span className="ml-0.5 text-red-500">*</span> : null}
        </label>
      ) : null}

      <textarea
        ref={ref}
        id={id}
        rows={rows}
        className={cn(
          'block w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 disabled:bg-slate-50 disabled:text-slate-500',
          error
            ? 'border-red-300 focus:border-red-500 focus:ring-red-500/20'
            : 'border-slate-200 hover:border-slate-300 focus:border-indigo-500 focus:ring-indigo-500/20',
          className
        )}
        aria-invalid={Boolean(error)}
        {...props}
      />

      {error ? (
        <p className="text-xs text-red-600" role="alert">
          {error}
        </p>
      ) : helperText ? (
        <p className="text-xs text-slate-500">{helperText}</p>
      ) : null}
    </div>
  );
});
