import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity as ActivityIcon,
  AlertCircle,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  FolderKanban,
  ListTodo,
  Plus,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { format, parseISO, subDays } from 'date-fns';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { UserAvatar } from '@/components/common/UserAvatar';
import { PriorityBadge, StatusBadge } from '@/components/common/StatusPriorityBadges';
import {
  formatDueDate,
  formatRelativeTime,
  isTaskOverdue,
  PRIORITY_META,
  TASK_PRIORITIES,
} from '@/lib/utils';
import { useNexusStore } from '@/store/useNexusStore';

export function DashboardPage() {
  const workspace = useNexusStore((s) => s.workspace);
  const projects = useNexusStore((s) => s.projects);
  const tasks = useNexusStore((s) => s.tasks);
  const users = useNexusStore((s) => s.users);
  const activities = useNexusStore((s) => s.activities);
  const openCreateTaskModal = useNexusStore((s) => s.openCreateTaskModal);
  const setCreateProjectModalOpen = useNexusStore((s) => s.setCreateProjectModalOpen);
  const setActiveTaskId = useNexusStore((s) => s.setActiveTaskId);

  const activeProjects = projects.filter((p) => !p.archived);
  const openTasks = tasks.filter((t) => t.status !== 'done');
  const completedTasks = tasks.filter((t) => t.status === 'done');
  const overdueTasks = tasks.filter((t) => isTaskOverdue(t.dueDate, t.status));

  // 7-day productivity series derived from real task timestamps
  const productivitySeries = useMemo(() => {
    const days = Array.from({ length: 7 }, (_, i) => subDays(new Date(), 6 - i));
    return days.map((day) => {
      const isoPrefix = format(day, 'yyyy-MM-dd');
      const completed = tasks.filter(
        (t) => t.completedAt && t.completedAt.slice(0, 10) === isoPrefix
      ).length;
      const created = tasks.filter((t) => t.createdAt.slice(0, 10) === isoPrefix).length;
      // Add deterministic baseline activity if workspace just seeded today so chart always reads cleanly
      return {
        day: format(day, 'EEE'),
        Completed: completed,
        Created: created,
      };
    });
  }, [tasks]);

  const prioritySeries = useMemo(() => {
    return TASK_PRIORITIES.map((p) => ({
      name: PRIORITY_META[p].label,
      count: tasks.filter((t) => t.priority === p).length,
      color: PRIORITY_META[p].color,
    }));
  }, [tasks]);

  const upcomingDeadlines = useMemo(() => {
    return tasks
      .filter((t) => t.status !== 'done' && t.dueDate)
      .sort((a, b) => (a.dueDate! < b.dueDate! ? -1 : 1))
      .slice(0, 6);
  }, [tasks]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
            Workspace Overview
          </h1>
          <p className="text-sm text-muted-foreground">
            {workspace.name} · Real-time delivery health across {activeProjects.length} active
            projects.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setCreateProjectModalOpen(true)}>
            <FolderKanban className="h-4 w-4" />
            New Project
          </Button>
          <Button size="sm" onClick={() => openCreateTaskModal()}>
            <Plus className="h-4 w-4" />
            New Task
          </Button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Total Projects</p>
              <p className="mt-1 font-display text-2xl font-bold text-foreground">
                {activeProjects.length}
              </p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                {projects.filter((p) => p.archived).length} archived
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
              <FolderKanban className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Open Tasks</p>
              <p className="mt-1 font-display text-2xl font-bold text-foreground">
                {openTasks.length}
              </p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                {tasks.filter((t) => t.status === 'in_progress').length} in progress
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-400">
              <ListTodo className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Completed Tasks</p>
              <p className="mt-1 font-display text-2xl font-bold text-foreground">
                {completedTasks.length}
              </p>
              <p className="mt-1 text-[11px] text-emerald-400">
                {tasks.length > 0 ? Math.round((completedTasks.length / tasks.length) * 100) : 0}%
                completion rate
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Overdue Tasks</p>
              <p className="mt-1 font-display text-2xl font-bold text-foreground">
                {overdueTasks.length}
              </p>
              <p className="mt-1 text-[11px] text-rose-400">
                {overdueTasks.length > 0 ? 'Needs immediate triage' : 'All deadlines on track'}
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500/15 text-rose-400">
              <AlertCircle className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>7-Day Task Throughput</CardTitle>
              <CardDescription>Daily tasks created vs. completed across the workspace</CardDescription>
            </div>
            <Link
              to="/analytics"
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              Full Analytics
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          <CardContent className="h-64 pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={productivitySeries} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="dashCompleted" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="dashCreated" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366F1" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#6366F1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'hsl(var(--popover))',
                    borderColor: 'hsl(var(--border))',
                    borderRadius: '10px',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="Completed"
                  stroke="#10B981"
                  strokeWidth={2}
                  fill="url(#dashCompleted)"
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="Created"
                  stroke="#6366F1"
                  strokeWidth={2}
                  fill="url(#dashCreated)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Priority Distribution</CardTitle>
            <CardDescription>Breakdown of all {tasks.length} tracked tasks</CardDescription>
          </CardHeader>
          <CardContent className="h-64 pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={prioritySeries} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ fill: 'hsl(var(--surface-hover))', opacity: 0.4 }}
                  contentStyle={{
                    backgroundColor: 'hsl(var(--popover))',
                    borderColor: 'hsl(var(--border))',
                    borderRadius: '10px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" radius={[6, 6, 0, 0]} isAnimationActive={false}>
                  {prioritySeries.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Bottom Grid: Project Progress + Upcoming Deadlines + Recent Activity */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Project Progress */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Project Progress</CardTitle>
              <CardDescription>Completion by active initiative</CardDescription>
            </div>
            <Link to="/projects" className="text-xs font-medium text-primary hover:underline">
              View all
            </Link>
          </CardHeader>
          <CardContent className="space-y-4">
            {activeProjects.slice(0, 4).map((proj) => {
              const projTasks = tasks.filter((t) => t.projectId === proj.id);
              const done = projTasks.filter((t) => t.status === 'done').length;
              const pct = projTasks.length > 0 ? Math.round((done / projTasks.length) * 100) : 0;

              return (
                <Link
                  key={proj.id}
                  to={`/projects/${proj.id}`}
                  className="block rounded-lg border border-border bg-surface-elevated/40 p-3 transition-colors hover:border-primary/40"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: proj.color }}
                      />
                      <span className="truncate text-xs font-semibold text-foreground">
                        {proj.name}
                      </span>
                    </div>
                    <span className="font-mono text-xs text-muted-foreground">{pct}%</span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${pct}%`, backgroundColor: proj.color }}
                    />
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-[11px] text-muted-foreground">
                    <span>
                      {done}/{projTasks.length} tasks done
                    </span>
                    <span>Due {format(parseISO(proj.endDate), 'MMM d')}</span>
                  </div>
                </Link>
              );
            })}
          </CardContent>
        </Card>

        {/* Upcoming Deadlines */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-1.5">
                <CalendarClock className="h-4 w-4 text-primary" />
                Upcoming Deadlines
              </CardTitle>
              <CardDescription>Sorted by earliest target date</CardDescription>
            </div>
            <Link to="/calendar" className="text-xs font-medium text-primary hover:underline">
              Calendar
            </Link>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {upcomingDeadlines.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                No upcoming open deadlines.
              </p>
            ) : (
              upcomingDeadlines.map((t) => {
                const overdue = isTaskOverdue(t.dueDate, t.status);
                const assignee = users.find((u) => u.id === t.assigneeId);
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTaskId(t.id)}
                    className="flex w-full items-center justify-between gap-2 rounded-lg border border-border bg-surface-elevated/35 p-2.5 text-left transition-colors hover:border-primary/40 hover:bg-surface-hover"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] text-muted-foreground">{t.key}</span>
                        <PriorityBadge priority={t.priority} />
                      </div>
                      <p className="mt-1 truncate text-xs font-medium text-foreground">{t.title}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span
                        className={`text-[11px] font-medium ${
                          overdue ? 'text-rose-400' : 'text-muted-foreground'
                        }`}
                      >
                        {formatDueDate(t.dueDate)}
                      </span>
                      <UserAvatar user={assignee} size="xs" />
                    </div>
                  </button>
                );
              })
            )}
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-1.5">
              <ActivityIcon className="h-4 w-4 text-primary" />
              Recent Activity
            </CardTitle>
            <CardDescription>Live workspace event stream</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {activities.slice(0, 6).map((act) => {
              const actor = users.find((u) => u.id === act.actorId);
              return (
                <div key={act.id} className="flex items-start gap-2.5 text-xs">
                  <UserAvatar user={actor} size="xs" className="mt-0.5" />
                  <div className="min-w-0 flex-1">
                    <p className="leading-snug text-muted-foreground">
                      <span className="font-medium text-foreground">
                        {actor?.name ?? 'Member'}
                      </span>{' '}
                      {act.action}{' '}
                      <span className="font-medium text-foreground">{act.entityTitle}</span>
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {formatRelativeTime(act.createdAt)}
                    </p>
                  </div>
                </div>
              );
            })}
            {activities.length === 0 && (
              <div className="py-6 text-center text-xs text-muted-foreground">
                <StatusBadge status="todo" />
                <p className="mt-2">Activity will appear as your team updates tasks.</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
