import { forwardRef, useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '../../utils/cn';

export const Select = forwardRef(function Select(
  {
    label,
    error,
    helperText,
    options = [],
    value,
    onChange,
    name,
    disabled = false,
    className = '',
    id: providedId,
    required = false,
    'aria-label': ariaLabel,
    placeholder = 'Select an option',
  },
  ref
) {
  const generatedId = useId();
  const id = providedId || generatedId;
  const listboxId = `${id}-listbox`;

  const [open, setOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const containerRef = useRef(null);

  const selectedIndex = options.findIndex((opt) => opt.value === value);
  const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : null;

  useEffect(() => {
    if (!open) return undefined;

    function handleClickOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    }

    function handleEscape(event) {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  function commitSelection(option) {
    setOpen(false);
    if (!option || option.value === value) return;
    onChange?.({ target: { name, value: option.value } });
  }

  function handleTriggerKeyDown(event) {
    if (disabled || options.length === 0) return;

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        setHighlightedIndex(selectedIndex >= 0 ? selectedIndex : 0);
        return;
      }
      const delta = event.key === 'ArrowDown' ? 1 : -1;
      setHighlightedIndex((prev) => {
        const base = prev >= 0 ? prev : 0;
        return (base + delta + options.length) % options.length;
      });
    } else if (event.key === 'Enter' || event.key === ' ') {
      if (open && highlightedIndex >= 0 && options[highlightedIndex]) {
        event.preventDefault();
        commitSelection(options[highlightedIndex]);
      } else if (!open) {
        event.preventDefault();
        setOpen(true);
        setHighlightedIndex(selectedIndex >= 0 ? selectedIndex : 0);
      }
    }
  }

  return (
    <div ref={containerRef} className="relative w-full space-y-1.5">
      {label ? (
        <label
          htmlFor={id}
          className="block text-xs font-medium tracking-wide text-slate-700"
        >
          {label}
          {required ? <span className="ml-0.5 text-red-500">*</span> : null}
        </label>
      ) : null}

      <button
        ref={ref}
        id={id}
        type="button"
        role="combobox"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={listboxId}
        aria-label={ariaLabel}
        aria-invalid={Boolean(error)}
        disabled={disabled}
        onClick={() => {
          if (disabled) return;
          setOpen((prev) => {
            const next = !prev;
            if (next) {
              setHighlightedIndex(selectedIndex >= 0 ? selectedIndex : 0);
            }
            return next;
          });
        }}
        onKeyDown={handleTriggerKeyDown}
        className={cn(
          'flex w-full items-center justify-between gap-2 rounded-lg border bg-white px-3 py-2 text-left text-sm transition-all duration-150 focus:outline-none focus:ring-2 cursor-pointer disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500',
          error
            ? 'border-red-300 focus:border-red-500 focus:ring-red-500/20'
            : open
            ? 'border-indigo-500 ring-2 ring-indigo-500/20'
            : 'border-slate-200 hover:border-slate-300 focus:border-indigo-500 focus:ring-indigo-500/20',
          className
        )}
      >
        <span
          className={cn(
            'truncate',
            selectedOption ? 'text-slate-900' : 'text-slate-400'
          )}
        >
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          className={cn(
            'h-4 w-4 shrink-0 text-slate-400 transition-transform duration-150',
            open ? 'rotate-180 text-indigo-600' : ''
          )}
          aria-hidden="true"
        />
      </button>

      {open ? (
        <ul
          id={listboxId}
          role="listbox"
          className="animate-dropdown-enter absolute left-0 right-0 z-40 mt-1.5 max-h-60 overflow-auto rounded-xl border border-slate-200/90 bg-white p-1 shadow-lg shadow-slate-900/8 ring-1 ring-slate-900/5 focus:outline-none"
        >
          {options.map((option, idx) => {
            const isSelected = option.value === value;
            const isHighlighted = idx === highlightedIndex;
            return (
              <li
                key={option.value}
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setHighlightedIndex(idx)}
                onClick={() => commitSelection(option)}
                className={cn(
                  'flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-sm transition-colors cursor-pointer select-none',
                  isSelected
                    ? 'bg-indigo-50/90 font-medium text-indigo-700'
                    : isHighlighted
                    ? 'bg-slate-100 text-slate-900'
                    : 'text-slate-700 hover:bg-slate-50'
                )}
              >
                <span className="truncate">{option.label}</span>
                {isSelected ? (
                  <Check className="h-3.5 w-3.5 shrink-0 text-indigo-600" aria-hidden="true" />
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : null}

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
