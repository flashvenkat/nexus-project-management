import { useMemo } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { format, subDays } from 'date-fns';
import { AlertTriangle, CheckCircle2, Clock, TrendingUp } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { PriorityBadge } from '@/components/common/StatusPriorityBadges';
import { UserAvatar } from '@/components/common/UserAvatar';
import {
  formatDueDate,
  isTaskOverdue,
  PRIORITY_META,
  STATUS_META,
  TASK_PRIORITIES,
  TASK_STATUSES,
} from '@/lib/utils';
import { useNexusStore } from '@/store/useNexusStore';

const tooltipStyle = {
  backgroundColor: 'hsl(var(--popover))',
  borderColor: 'hsl(var(--border))',
  borderRadius: '10px',
  fontSize: '12px',
};

export function AnalyticsPage() {
  const tasks = useNexusStore((s) => s.tasks);
  const allProjects = useNexusStore((s) => s.projects);
  const projects = useMemo(() => allProjects.filter((p) => !p.archived), [allProjects]);
  const users = useNexusStore((s) => s.users);
  const setActiveTaskId = useNexusStore((s) => s.setActiveTaskId);

  const overdueTasks = useMemo(
    () => tasks.filter((t) => isTaskOverdue(t.dueDate, t.status)),
    [tasks]
  );

  const completedOverTime = useMemo(() => {
    const days = Array.from({ length: 14 }, (_, i) => subDays(new Date(), 13 - i));
    return days.map((d) => {
      const iso = format(d, 'yyyy-MM-dd');
      return {
        date: format(d, 'MMM d'),
        Completed: tasks.filter((t) => t.completedAt && t.completedAt.slice(0, 10) === iso).length,
        Created: tasks.filter((t) => t.createdAt.slice(0, 10) === iso).length,
      };
    });
  }, [tasks]);

  const statusDistribution = useMemo(
    () =>
      TASK_STATUSES.map((s) => ({
        name: STATUS_META[s].label,
        value: tasks.filter((t) => t.status === s).length,
        color: STATUS_META[s].color,
      })),
    [tasks]
  );

  const priorityDistribution = useMemo(
    () =>
      TASK_PRIORITIES.map((p) => ({
        name: PRIORITY_META[p].label,
        count: tasks.filter((t) => t.priority === p).length,
        color: PRIORITY_META[p].color,
      })),
    [tasks]
  );

  const projectCompletion = useMemo(
    () =>
      projects.map((p) => {
        const pt = tasks.filter((t) => t.projectId === p.id);
        const done = pt.filter((t) => t.status === 'done').length;
        const pct = pt.length > 0 ? Math.round((done / pt.length) * 100) : 0;
        return {
          name: p.key,
          fullName: p.name,
          Completion: pct,
          color: p.color,
        };
      }),
    [projects, tasks]
  );

  const teamProductivity = useMemo(
    () =>
      users.map((u) => ({
        name: u.name.split(' ')[0],
        Completed: tasks.filter((t) => t.assigneeId === u.id && t.status === 'done').length,
        Active: tasks.filter((t) => t.assigneeId === u.id && t.status !== 'done').length,
      })),
    [users, tasks]
  );

  const totalHours = tasks.reduce((acc, t) => acc + (t.estimateHours ?? 0), 0);
  const doneCount = tasks.filter((t) => t.status === 'done').length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
          Workspace Analytics
        </h1>
        <p className="text-sm text-muted-foreground">
          Throughput, status distribution, project completion, and team workload metrics.
        </p>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs text-muted-foreground">Overall Completion</p>
              <p className="mt-1 font-display text-2xl font-bold">
                {tasks.length > 0 ? Math.round((doneCount / tasks.length) * 100) : 0}%
              </p>
            </div>
            <CheckCircle2 className="h-5 w-5 text-emerald-400" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs text-muted-foreground">Estimated Effort Tracked</p>
              <p className="mt-1 font-display text-2xl font-bold">{totalHours}h</p>
            </div>
            <Clock className="h-5 w-5 text-primary" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs text-muted-foreground">Overdue Risk</p>
              <p className="mt-1 font-display text-2xl font-bold text-rose-400">
                {overdueTasks.length} tasks
              </p>
            </div>
            <TrendingUp className="h-5 w-5 text-rose-400" />
          </CardContent>
        </Card>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Completed vs. Created Tasks (14 Days)</CardTitle>
            <CardDescription>Rolling two-week delivery cadence</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={completedOverTime} margin={{ top: 10, right: 16, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="anComp" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="anCreate" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366F1" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#6366F1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Area type="monotone" dataKey="Completed" stroke="#10B981" strokeWidth={2} fill="url(#anComp)" isAnimationActive={false} />
                <Area type="monotone" dataKey="Created" stroke="#6366F1" strokeWidth={2} fill="url(#anCreate)" isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Task Status Distribution</CardTitle>
            <CardDescription>Current pipeline stage breakdown</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusDistribution}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={56}
                  outerRadius={88}
                  paddingAngle={3}
                  isAnimationActive={false}
                >
                  {statusDistribution.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Priority Distribution</CardTitle>
            <CardDescription>Urgency spread across tracked issues</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={priorityDistribution} margin={{ top: 10, right: 12, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="count" radius={[6, 6, 0, 0]} isAnimationActive={false}>
                  {priorityDistribution.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Project Completion (%)</CardTitle>
            <CardDescription>Percentage of tasks marked Done per project</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={projectCompletion} layout="vertical" margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="Completion" radius={[0, 6, 6, 0]} isAnimationActive={false}>
                  {projectCompletion.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Team Productivity</CardTitle>
            <CardDescription>Completed vs. active tasks per member</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={teamProductivity} margin={{ top: 10, right: 12, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="Completed" stackId="a" fill="#10B981" radius={[0, 0, 0, 0]} isAnimationActive={false} />
                <Bar dataKey="Active" stackId="a" fill="#6366F1" radius={[6, 6, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Overdue Tasks Spotlight */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-rose-400">
            <AlertTriangle className="h-4 w-4" />
            Overdue Tasks ({overdueTasks.length})
          </CardTitle>
          <CardDescription>Open tasks whose target deadline has passed</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {overdueTasks.length === 0 ? (
            <p className="py-4 text-xs text-muted-foreground">Zero overdue tasks right now.</p>
          ) : (
            overdueTasks.map((t) => {
              const assignee = users.find((u) => u.id === t.assigneeId);
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTaskId(t.id)}
                  className="flex w-full items-center justify-between gap-3 rounded-lg border border-rose-500/25 bg-rose-500/5 px-3.5 py-2.5 text-left transition-colors hover:border-rose-500/50"
                >
                  <div className="min-w-0 flex-1">
                    <span className="mr-2 font-mono text-xs text-muted-foreground">{t.key}</span>
                    <span className="text-sm font-medium text-foreground">{t.title}</span>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <PriorityBadge priority={t.priority} />
                    <span className="text-xs font-semibold text-rose-400">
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
    </div>
  );
}
