import { useMemo, useState } from 'react';
import {
  addMonths,
  addWeeks,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  startOfMonth,
  startOfWeek,
  subMonths,
  subWeeks,
} from 'date-fns';
import { ChevronLeft, ChevronRight, Flag, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn, PRIORITY_META } from '@/lib/utils';
import { useNexusStore } from '@/store/useNexusStore';

export function CalendarPage() {
  const [viewMode, setViewMode] = useState<'month' | 'week'>('month');
  const [anchorDate, setAnchorDate] = useState<Date>(new Date());

  const tasks = useNexusStore((s) => s.tasks);
  const allProjects = useNexusStore((s) => s.projects);
  const projects = useMemo(() => allProjects.filter((p) => !p.archived), [allProjects]);
  const openCreateTaskModal = useNexusStore((s) => s.openCreateTaskModal);
  const setActiveTaskId = useNexusStore((s) => s.setActiveTaskId);

  const days = useMemo(() => {
    if (viewMode === 'week') {
      const start = startOfWeek(anchorDate, { weekStartsOn: 1 });
      const end = endOfWeek(anchorDate, { weekStartsOn: 1 });
      return eachDayOfInterval({ start, end });
    }
    const monthStart = startOfMonth(anchorDate);
    const monthEnd = endOfMonth(anchorDate);
    const gridStart = startOfWeek(monthStart, { weekStartsOn: 1 });
    const gridEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
    return eachDayOfInterval({ start: gridStart, end: gridEnd });
  }, [anchorDate, viewMode]);

  const navigatePrev = () => {
    setAnchorDate((prev) => (viewMode === 'month' ? subMonths(prev, 1) : subWeeks(prev, 1)));
  };

  const navigateNext = () => {
    setAnchorDate((prev) => (viewMode === 'month' ? addMonths(prev, 1) : addWeeks(prev, 1)));
  };

  const today = new Date();

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
            Project Calendar
          </h1>
          <p className="text-sm text-muted-foreground">
            Track task deadlines and project milestones. Click any day to schedule a task.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-border bg-surface p-1">
            {(['month', 'week'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setViewMode(m)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                  viewMode === m
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 rounded-xl border border-border bg-surface p-1">
            <Button size="icon-sm" variant="ghost" onClick={navigatePrev} aria-label="Previous period">
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setAnchorDate(new Date())}>
              Today
            </Button>
            <Button size="icon-sm" variant="ghost" onClick={navigateNext} aria-label="Next period">
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>

          <Button
            size="sm"
            onClick={() =>
              openCreateTaskModal({ dueDate: format(anchorDate, 'yyyy-MM-dd') })
            }
          >
            <Plus className="h-4 w-4" />
            Schedule Task
          </Button>
        </div>
      </div>

      {/* Month/Week Title */}
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-semibold text-foreground">
          {format(anchorDate, 'MMMM yyyy')}
        </h2>
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <Flag className="h-3.5 w-3.5 text-primary" />
            Project Milestone
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-rose-400" />
            Urgent Task
          </span>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="overflow-x-auto rounded-xl border border-border bg-surface">
        <div className="min-w-[700px]">
          <div className="grid grid-cols-7 border-b border-border bg-surface-elevated/50 text-center text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
              <div key={d} className="py-2.5">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 divide-x divide-y divide-border">
            {days.map((day) => {
              const iso = format(day, 'yyyy-MM-dd');
              const isToday = isSameDay(day, today);
              const inMonth = viewMode === 'week' || isSameMonth(day, anchorDate);

              const dayTasks = tasks.filter((t) => t.dueDate === iso);
              const milestones = projects.filter((p) => p.endDate === iso || p.startDate === iso);

              return (
                <div
                  key={iso}
                  className={cn(
                    'group flex flex-col p-2 transition-colors',
                    viewMode === 'week' ? 'min-h-[260px]' : 'min-h-[124px]',
                    !inMonth && 'bg-background/40 opacity-50',
                    isToday && 'bg-primary/5'
                  )}
                >
                  <div className="mb-1.5 flex items-center justify-between">
                    <span
                      className={cn(
                        'inline-flex h-6 w-6 items-center justify-center rounded-full font-mono text-xs',
                        isToday
                          ? 'bg-primary font-bold text-primary-foreground'
                          : 'text-muted-foreground'
                      )}
                    >
                      {format(day, 'd')}
                    </span>

                    <button
                      type="button"
                      onClick={() => openCreateTaskModal({ dueDate: iso })}
                      aria-label={`Add task on ${iso}`}
                      className="rounded p-0.5 text-muted-foreground opacity-0 transition-opacity hover:bg-surface-hover hover:text-foreground group-hover:opacity-100"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="space-y-1">
                    {milestones.map((m) => (
                      <div
                        key={`ms-${m.id}-${iso}`}
                        className="flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-medium"
                        style={{
                          backgroundColor: `${m.color}18`,
                          borderColor: `${m.color}40`,
                          color: m.color,
                        }}
                      >
                        <Flag className="h-2.5 w-2.5 shrink-0" />
                        <span className="truncate">
                          {m.key} {m.endDate === iso ? 'Deadline' : 'Kickoff'}
                        </span>
                      </div>
                    ))}

                    {dayTasks.slice(0, viewMode === 'week' ? 8 : 3).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setActiveTaskId(t.id)}
                        className={cn(
                          'flex w-full items-center gap-1.5 rounded border border-border bg-surface-elevated/80 px-1.5 py-1 text-left text-[11px] transition-colors hover:border-primary/50',
                          t.status === 'done' && 'opacity-60 line-through'
                        )}
                      >
                        <span
                          className="h-1.5 w-1.5 shrink-0 rounded-full"
                          style={{ backgroundColor: PRIORITY_META[t.priority].color }}
                        />
                        <span className="truncate font-medium text-foreground">
                          {t.key} {t.title}
                        </span>
                      </button>
                    ))}

                    {viewMode === 'month' && dayTasks.length > 3 && (
                      <p className="px-1 text-[10px] font-medium text-muted-foreground">
                        +{dayTasks.length - 3} more
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
