import { forwardRef, useId } from 'react';
import { cn } from '../../utils/cn';

export const Input = forwardRef(function Input(
  {
    label,
    error,
    helperText,
    icon: Icon,
    rightElement,
    className = '',
    id: providedId,
    ...props
  },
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

      <div className="relative flex items-center">
        {Icon ? (
          <Icon
            className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400"
            aria-hidden="true"
          />
        ) : null}

        <input
          ref={ref}
          id={id}
          className={cn(
            'block w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-0 disabled:bg-slate-50 disabled:text-slate-500',
            Icon ? 'pl-9' : '',
            rightElement ? 'pr-10' : '',
            error
              ? 'border-red-300 focus:border-red-500 focus:ring-red-500/20'
              : 'border-slate-200 hover:border-slate-300 focus:border-indigo-500 focus:ring-indigo-500/20',
            className
          )}
          aria-invalid={Boolean(error)}
          {...props}
        />

        {rightElement ? (
          <div className="absolute right-2.5 flex items-center">{rightElement}</div>
        ) : null}
      </div>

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
