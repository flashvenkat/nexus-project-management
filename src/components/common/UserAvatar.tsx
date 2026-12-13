import type { User } from '@/types/nexus';
import { cn } from '@/lib/utils';

interface UserAvatarProps {
  user?: User | null;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  showStatus?: boolean;
  className?: string;
}

export function UserAvatar({ user, size = 'sm', showStatus = false, className }: UserAvatarProps) {
  const sizeClass =
    size === 'xs'
      ? 'h-5 w-5 text-[9px]'
      : size === 'sm'
        ? 'h-7 w-7 text-[11px]'
        : size === 'lg'
          ? 'h-11 w-11 text-sm'
          : 'h-8 w-8 text-xs';

  if (!user) {
    return (
      <span
        className={cn(
          'inline-flex shrink-0 items-center justify-center rounded-full border border-dashed border-border bg-surface-elevated font-medium text-muted-foreground',
          sizeClass,
          className
        )}
        title="Unassigned"
      >
        ?
      </span>
    );
  }

  return (
    <span className={cn('relative inline-flex shrink-0', className)} title={`${user.name} (${user.title})`}>
      <span
        className={cn(
          'inline-flex items-center justify-center rounded-full font-semibold text-white ring-1 ring-white/10',
          sizeClass
        )}
        style={{ backgroundColor: user.avatarColor }}
      >
        {user.initials}
      </span>
      {showStatus && (
        <span
          className={cn(
            'absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full ring-2 ring-surface',
            user.status === 'online' && 'bg-emerald-400',
            user.status === 'busy' && 'bg-amber-400',
            user.status === 'offline' && 'bg-slate-500'
          )}
        />
      )}
    </span>
  );
}
