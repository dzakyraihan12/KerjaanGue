'use client';

import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';

interface ProgressBarProps {
  value: number;
  className?: string;
  variant?: 'default' | 'success';
  size?: 'xs' | 'sm' | 'md';
}

export function ProgressBar({ value, className, variant = 'default', size = 'sm' }: ProgressBarProps) {
  const clamped = Math.min(Math.max(value, 0), 100);
  return (
    <div className={cn(
      'w-full rounded-full overflow-hidden',
      size === 'xs' ? 'h-[3px]' : size === 'sm' ? 'h-1.5' : 'h-2',
      'bg-surface-secondary',
      className
    )}>
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${clamped}%` }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className={cn(
          'h-full rounded-full',
          variant === 'success' ? 'bg-success' : 'bg-primary',
        )}
      />
    </div>
  );
}
