import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format, formatDistanceToNow, isBefore, isToday, isTomorrow, parseISO, startOfDay } from 'date-fns';
import type { TaskPriority, TaskStatus } from '@/types/nexus';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function generateId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'NX';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function isTaskOverdue(dueDate: string | null, status: TaskStatus): boolean {
  if (!dueDate || status === 'done') return false;
  const due = startOfDay(parseISO(dueDate));
  const today = startOfDay(new Date());
  return isBefore(due, today);
}

export function formatDueDate(dueDate: string | null): string {
  if (!dueDate) return 'No due date';
  const parsed = parseISO(dueDate);
  if (isToday(parsed)) return 'Today';
  if (isTomorrow(parsed)) return 'Tomorrow';
  return format(parsed, 'MMM d');
}

export function formatRelativeTime(isoDate: string): string {
  try {
    return formatDistanceToNow(parseISO(isoDate), { addSuffix: true });
  } catch {
    return 'just now';
  }
}

export const STATUS_META: Record<
  TaskStatus,
  { label: string; color: string; dotClass: string; badgeClass: string }
> = {
  backlog: {
    label: 'Backlog',
    color: '#64748B',
    dotClass: 'bg-slate-400',
    badgeClass: 'bg-slate-500/15 text-slate-400 border-slate-500/25',
  },
  todo: {
    label: 'Todo',
    color: '#3B82F6',
    dotClass: 'bg-blue-400',
    badgeClass: 'bg-blue-500/15 text-blue-400 border-blue-500/25',
  },
  in_progress: {
    label: 'In Progress',
    color: '#6366F1',
    dotClass: 'bg-indigo-400',
    badgeClass: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/25',
  },
  in_review: {
    label: 'In Review',
    color: '#F59E0B',
    dotClass: 'bg-amber-400',
    badgeClass: 'bg-amber-500/15 text-amber-400 border-amber-500/25',
  },
  done: {
    label: 'Done',
    color: '#10B981',
    dotClass: 'bg-emerald-400',
    badgeClass: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/25',
  },
};

export const TASK_STATUSES: TaskStatus[] = ['backlog', 'todo', 'in_progress', 'in_review', 'done'];

export const PRIORITY_META: Record<
  TaskPriority,
  { label: string; weight: number; color: string; badgeClass: string }
> = {
  urgent: {
    label: 'Urgent',
    weight: 4,
    color: '#F43F5E',
    badgeClass: 'bg-rose-500/15 text-rose-400 border-rose-500/25',
  },
  high: {
    label: 'High',
    weight: 3,
    color: '#F97316',
    badgeClass: 'bg-orange-500/15 text-orange-400 border-orange-500/25',
  },
  medium: {
    label: 'Medium',
    weight: 2,
    color: '#EAB308',
    badgeClass: 'bg-yellow-500/15 text-yellow-400 border-yellow-500/25',
  },
  low: {
    label: 'Low',
    weight: 1,
    color: '#64748B',
    badgeClass: 'bg-slate-500/15 text-slate-400 border-slate-500/25',
  },
};

export const TASK_PRIORITIES: TaskPriority[] = ['urgent', 'high', 'medium', 'low'];

export const PROJECT_COLORS = [
  '#6366F1', // Indigo
  '#06B6D4', // Cyan
  '#10B981', // Emerald
  '#F59E0B', // Amber
  '#F43F5E', // Rose
  '#8B5CF6', // Violet
  '#3B82F6', // Blue
  '#EC4899', // Pink
];
