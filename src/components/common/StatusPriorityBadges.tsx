import { AlertTriangle, ArrowDown, ArrowUp, CheckCircle2, Circle, Clock, Eye, Flame } from 'lucide-react';
import { cn, PRIORITY_META, STATUS_META } from '@/lib/utils';
import type { Label, TaskPriority, TaskStatus } from '@/types/nexus';

export function StatusBadge({ status, className }: { status: TaskStatus; className?: string }) {
  const meta = STATUS_META[status];
  const Icon =
    status === 'done'
      ? CheckCircle2
      : status === 'in_progress'
        ? Clock
        : status === 'in_review'
          ? Eye
          : Circle;

  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-0.5 text-[11px] font-medium',
        meta.badgeClass,
        className
      )}
    >
      <Icon className="h-3 w-3" />
      {meta.label}
    </span>
  );
}

export function PriorityBadge({ priority, className }: { priority: TaskPriority; className?: string }) {
  const meta = PRIORITY_META[priority];
  const Icon =
    priority === 'urgent'
      ? Flame
      : priority === 'high'
        ? ArrowUp
        : priority === 'medium'
          ? AlertTriangle
          : ArrowDown;

  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md border px-2 py-0.5 text-[11px] font-medium',
        meta.badgeClass,
        className
      )}
    >
      <Icon className="h-3 w-3" />
      {meta.label}
    </span>
  );
}

export function LabelPill({ label, className }: { label: Label; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-0.5 text-[11px] font-medium',
        className
      )}
      style={{
        backgroundColor: `${label.color}18`,
        borderColor: `${label.color}38`,
        color: label.color,
      }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: label.color }} />
      {label.name}
    </span>
  );
}
