import * as React from 'react';
import { cn } from '@/lib/utils';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'secondary' | 'outline' | 'destructive';
}

export function Badge({ className, variant = 'default', ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium leading-4 transition-colors',
        variant === 'default' && 'border-primary/25 bg-primary/15 text-primary',
        variant === 'secondary' && 'border-border bg-secondary text-secondary-foreground',
        variant === 'outline' && 'border-border bg-transparent text-muted-foreground',
        variant === 'destructive' && 'border-destructive/30 bg-destructive/15 text-destructive',
        className
      )}
      {...props}
    />
  );
}
