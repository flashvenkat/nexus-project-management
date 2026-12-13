import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  Calendar,
  Edit3,
  Kanban,
  ListTodo,
  Plus,
  Trash2,
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { UserAvatar } from '@/components/common/UserAvatar';
import { LabelPill, PriorityBadge, StatusBadge } from '@/components/common/StatusPriorityBadges';
import { EmptyState } from '@/components/common/EmptyState';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { ProjectModal } from '@/components/modals/ProjectModal';
import { formatDueDate, isTaskOverdue } from '@/lib/utils';
import { useNexusStore } from '@/store/useNexusStore';

export function ProjectDetailPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();

  const project = useNexusStore((s) => s.projects.find((p) => p.id === projectId));
  const allTasks = useNexusStore((s) => s.tasks);
  const tasks = useMemo(() => allTasks.filter((t) => t.projectId === projectId), [allTasks, projectId]);
  const users = useNexusStore((s) => s.users);
  const labels = useNexusStore((s) => s.labels);
  const openCreateTaskModal = useNexusStore((s) => s.openCreateTaskModal);
  const setActiveTaskId = useNexusStore((s) => s.setActiveTaskId);
  const toggleArchiveProject = useNexusStore((s) => s.toggleArchiveProject);
  const deleteProject = useNexusStore((s) => s.deleteProject);

  const [editOpen, setEditOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!project) {
    return (
      <EmptyState
        icon={ListTodo}
        title="Project not found"
        description="This project may have been deleted or the URL is invalid."
        actionLabel="Back to Projects"
        onAction={() => navigate('/projects')}
      />
    );
  }

  const lead = users.find((u) => u.id === project.leadId);
  const doneCount = tasks.filter((t) => t.status === 'done').length;
  const overdueCount = tasks.filter((t) => isTaskOverdue(t.dueDate, t.status)).length;
  const pct = tasks.length > 0 ? Math.round((doneCount / tasks.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Link to="/projects" className="inline-flex items-center gap-1 hover:text-foreground">
          <ArrowLeft className="h-3.5 w-3.5" />
          Projects
        </Link>
        <span>/</span>
        <span className="font-mono text-foreground">{project.key}</span>
      </div>

      {/* Header Card */}
      <Card className="overflow-hidden">
        <div className="h-2 w-full" style={{ backgroundColor: project.color }} />
        <CardContent className="p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded border border-border bg-surface-elevated px-2 py-0.5 font-mono text-xs font-semibold">
                  {project.key}
                </span>
                <span className="rounded-full border border-border px-2.5 py-0.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                  {project.status.replace('_', ' ')}
                </span>
              </div>
              <h1 className="font-display text-2xl font-bold text-foreground">{project.name}</h1>
              <p className="max-w-2xl text-sm text-muted-foreground">{project.description}</p>

              <div className="flex flex-wrap items-center gap-5 pt-2 text-xs text-muted-foreground">
                <span className="flex items-center gap-2">
                  <UserAvatar user={lead} size="xs" />
                  Lead: <strong className="text-foreground">{lead?.name ?? 'Unassigned'}</strong>
                </span>
                <span className="flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5" />
                  {format(parseISO(project.startDate), 'MMM d, yyyy')} →{' '}
                  {format(parseISO(project.endDate), 'MMM d, yyyy')}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm" onClick={() => openCreateTaskModal({ projectId: project.id })}>
                <Plus className="h-4 w-4" />
                Add Task
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => navigate(`/kanban?project=${project.id}`)}
              >
                <Kanban className="h-4 w-4" />
                Board
              </Button>
              <Button size="sm" variant="outline" onClick={() => setEditOpen(true)}>
                <Edit3 className="h-4 w-4" />
                Edit
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => toggleArchiveProject(project.id)}
              >
                {project.archived ? (
                  <>
                    <ArchiveRestore className="h-4 w-4" />
                    Restore
                  </>
                ) : (
                  <>
                    <Archive className="h-4 w-4" />
                    Archive
                  </>
                )}
              </Button>
              <Button
                size="icon-sm"
                variant="outline"
                aria-label="Delete project"
                className="text-rose-400 hover:bg-rose-500/10"
                onClick={() => setConfirmDelete(true)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Progress bar */}
          <div className="mt-6 grid grid-cols-1 gap-4 border-t border-border pt-5 sm:grid-cols-4">
            <div className="sm:col-span-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Overall Completion</span>
                <span className="font-mono font-semibold text-foreground">{pct}%</span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full transition-all"
                  style={{ width: `${pct}%`, backgroundColor: project.color }}
                />
              </div>
            </div>
            <div className="rounded-lg border border-border bg-surface-elevated/40 px-3 py-2">
              <p className="text-[11px] text-muted-foreground">Tasks Done</p>
              <p className="font-display text-lg font-bold text-foreground">
                {doneCount} / {tasks.length}
              </p>
            </div>
            <div className="rounded-lg border border-border bg-surface-elevated/40 px-3 py-2">
              <p className="text-[11px] text-muted-foreground">Overdue</p>
              <p className="font-display text-lg font-bold text-rose-400">{overdueCount}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tasks List */}
      <div className="space-y-3">
        <h2 className="font-display text-base font-semibold text-foreground">
          Project Tasks ({tasks.length})
        </h2>

        {tasks.length === 0 ? (
          <EmptyState
            icon={ListTodo}
            title="No tasks in this project yet"
            description="Create the first task to start tracking progress on the Kanban board and calendar."
            actionLabel="Create Task"
            onAction={() => openCreateTaskModal({ projectId: project.id })}
          />
        ) : (
          <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
            {tasks.map((task) => {
              const assignee = users.find((u) => u.id === task.assigneeId);
              const overdue = isTaskOverdue(task.dueDate, task.status);
              return (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => setActiveTaskId(task.id)}
                  className="flex w-full flex-col gap-2 px-4 py-3 text-left transition-colors hover:bg-surface-hover sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs text-muted-foreground">{task.key}</span>
                      <span className="truncate text-sm font-medium text-foreground">
                        {task.title}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {task.labelIds.map((lid) => {
                        const lbl = labels.find((l) => l.id === lid);
                        return lbl ? <LabelPill key={lid} label={lbl} /> : null;
                      })}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <StatusBadge status={task.status} />
                    <PriorityBadge priority={task.priority} />
                    <span
                      className={`w-20 text-right text-xs ${
                        overdue ? 'font-medium text-rose-400' : 'text-muted-foreground'
                      }`}
                    >
                      {formatDueDate(task.dueDate)}
                    </span>
                    <UserAvatar user={assignee} size="xs" />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <ProjectModal open={editOpen} onOpenChange={setEditOpen} editingProject={project} />
      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={`Delete "${project.name}"?`}
        description="This deletes the project and all of its tasks."
        confirmLabel="Delete Project"
        onConfirm={() => {
          deleteProject(project.id);
          navigate('/projects');
        }}
      />
    </div>
  );
}
