import { cn } from '@/lib/utils';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'elevated' | 'interactive';
}

export function Card({ className, children, variant = 'default', ...props }: CardProps) {
  return (
    <div
      className={cn(
        'rounded-2xl transition-all',
        {
          'bg-surface border border-border/20 shadow-card p-3': variant === 'default',
          'bg-surface shadow-elevated border border-border/10 p-3': variant === 'elevated',
          'bg-surface border border-border/20 shadow-card press-scale cursor-pointer hover:shadow-elevated p-3': variant === 'interactive',
        },
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
