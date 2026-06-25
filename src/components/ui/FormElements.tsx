'use client';

import { cn } from '@/lib/utils';
import { forwardRef, useState, useRef, useEffect } from 'react';
import { ChevronDown, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, type, ...props }, ref) => (
    <div className="space-y-2">
      {label && <label className="text-[11px] font-semibold text-foreground/70">{label}</label>}
      <input
        ref={ref}
        type={type}
        className={cn(
          'flex h-11 w-full rounded-xl bg-surface-secondary px-4 text-[13px] font-medium',
          'transition-all duration-200 border border-border/50',
          'placeholder:text-muted-foreground/30',
          'focus:outline-none focus:bg-surface focus:border-primary/60 focus:ring-[3px] focus:ring-primary/8',
          'hover:border-border/80',
          type === 'date' && 'appearance-none max-w-full',
          className
        )}
        {...props}
      />
    </div>
  )
);
Input.displayName = 'Input';

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, label, ...props }, ref) => (
    <div className="space-y-2">
      {label && <label className="text-[11px] font-semibold text-foreground/70">{label}</label>}
      <textarea
        ref={ref}
        className={cn(
          'flex min-h-[80px] w-full rounded-xl bg-surface-secondary px-4 py-3 text-[13px] font-medium resize-none',
          'transition-all duration-200 border border-border/50',
          'placeholder:text-muted-foreground/30',
          'focus:outline-none focus:bg-surface focus:border-primary/60 focus:ring-[3px] focus:ring-primary/8',
          'hover:border-border/80',
          className
        )}
        {...props}
      />
    </div>
  )
);
Textarea.displayName = 'Textarea';

interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps {
  label?: string;
  options: SelectOption[];
  value?: string;
  onChange?: (e: { target: { value: string } }) => void;
  className?: string;
}

export const Select = forwardRef<HTMLDivElement, SelectProps>(
  ({ className, label, options, value, onChange }, ref) => {
    const [open, setOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);
    const selected = options.find(o => o.value === value);

    useEffect(() => {
      const handleClick = (e: MouseEvent) => {
        if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
          setOpen(false);
        }
      };
      document.addEventListener('mousedown', handleClick);
      return () => document.removeEventListener('mousedown', handleClick);
    }, []);

    return (
      <div className="space-y-2" ref={ref}>
        {label && <label className="text-[11px] font-semibold text-foreground/70">{label}</label>}
        <div className="relative" ref={containerRef}>
          <button
            type="button"
            onClick={() => setOpen(!open)}
            className={cn(
              'flex h-11 w-full items-center justify-between rounded-xl bg-surface-secondary px-4 text-[13px] font-medium',
              'transition-all duration-200 border border-border/50',
              'hover:border-border/80',
              open && 'border-primary/60 ring-[3px] ring-primary/8 bg-surface',
              className
            )}
          >
            <span className={selected ? 'text-foreground' : 'text-muted-foreground/30'}>
              {selected?.label || 'Pilih...'}
            </span>
            <ChevronDown className={cn('h-4 w-4 text-muted-foreground/40 transition-transform', open && 'rotate-180')} />
          </button>

          <AnimatePresence>
            {open && (
              <motion.div
                initial={{ opacity: 0, y: -4, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.97 }}
                transition={{ duration: 0.15 }}
                className="absolute z-50 mt-1.5 w-full rounded-xl bg-surface border border-border/40 shadow-float overflow-hidden"
              >
                {options.map((o) => (
                  <button
                    key={o.value}
                    type="button"
                    onClick={() => {
                      onChange?.({ target: { value: o.value } });
                      setOpen(false);
                    }}
                    className={cn(
                      'flex w-full items-center gap-2 px-4 py-2.5 text-[12px] font-medium transition-colors',
                      'hover:bg-surface-secondary',
                      o.value === value && 'bg-primary/5 text-primary'
                    )}
                  >
                    <span className="flex-1 text-left">{o.label}</span>
                    {o.value === value && <Check className="h-3.5 w-3.5 text-primary" />}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    );
  }
);
Select.displayName = 'Select';
