import { useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Copy,
  ListChecks,
  MessageSquare,
  Plus,
  RotateCcw,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { NativeSelect } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { UserAvatar } from '@/components/common/UserAvatar';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import {
  formatRelativeTime,
  isTaskOverdue,
  PRIORITY_META,
  STATUS_META,
  TASK_PRIORITIES,
  TASK_STATUSES,
} from '@/lib/utils';
import { useNexusStore } from '@/store/useNexusStore';
import type { TaskPriority, TaskStatus } from '@/types/nexus';

export function TaskDetailDrawer() {
  const activeTaskId = useNexusStore((s) => s.activeTaskId);
  const setActiveTaskId = useNexusStore((s) => s.setActiveTaskId);
  const task = useNexusStore((s) => s.tasks.find((t) => t.id === s.activeTaskId));
  const projects = useNexusStore((s) => s.projects);
  const users = useNexusStore((s) => s.users);
  const labels = useNexusStore((s) => s.labels);

  const updateTask = useNexusStore((s) => s.updateTask);
  const deleteTask = useNexusStore((s) => s.deleteTask);
  const duplicateTask = useNexusStore((s) => s.duplicateTask);
  const addSubtask = useNexusStore((s) => s.addSubtask);
  const toggleSubtask = useNexusStore((s) => s.toggleSubtask);
  const deleteSubtask = useNexusStore((s) => s.deleteSubtask);
  const addComment = useNexusStore((s) => s.addComment);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [newSubtask, setNewSubtask] = useState('');
  const [newComment, setNewComment] = useState('');
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  useEffect(() => {
    if (task) {
      setTitle(task.title);
      setDescription(task.description);
    }
  }, [task?.id, task?.title, task?.description]);

  useEffect(() => {
    if (!activeTaskId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !confirmDeleteOpen) {
        setActiveTaskId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTaskId, confirmDeleteOpen, setActiveTaskId]);

  if (!activeTaskId || !task) return null;

  const project = projects.find((p) => p.id === task.projectId);
  const overdue = isTaskOverdue(task.dueDate, task.status);
  const completedSubtasks = task.subtasks.filter((s) => s.completed).length;

  const commitTitle = () => {
    const clean = title.trim();
    if (clean && clean !== task.title) {
      updateTask(task.id, { title: clean });
    } else {
      setTitle(task.title);
    }
  };

  const commitDescription = () => {
    if (description !== task.description) {
      updateTask(task.id, { description });
    }
  };

  const toggleLabel = (labelId: string) => {
    const exists = task.labelIds.includes(labelId);
    const next = exists
      ? task.labelIds.filter((id) => id !== labelId)
      : [...task.labelIds, labelId];
    updateTask(task.id, { labelIds: next });
  };

  const handleAddSubtask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubtask.trim()) return;
    addSubtask(task.id, newSubtask);
    setNewSubtask('');
  };

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    addComment(task.id, newComment);
    setNewComment('');
  };

  return (
    <>
      <div
        className="fixed inset-0 z-40 bg-black/55 backdrop-blur-xs"
        onClick={() => setActiveTaskId(null)}
        aria-hidden="true"
      />
      <aside
        role="dialog"
        aria-label={`Task details for ${task.key}`}
        className="animate-slide-in-right fixed right-0 top-0 z-50 flex h-full w-full max-w-2xl flex-col border-l border-border bg-surface shadow-2xl"
      >
        {/* Top Action Bar */}
        <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            {project && (
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: project.color }}
              />
            )}
            <span className="font-mono text-xs font-semibold text-muted-foreground">
              {task.key}
            </span>
            {overdue && (
              <span className="rounded bg-rose-500/15 px-2 py-0.5 text-[11px] font-medium text-rose-400">
                Overdue
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              size="sm"
              variant={task.status === 'done' ? 'outline' : 'default'}
              onClick={() =>
                updateTask(
                  task.id,
                  { status: task.status === 'done' ? 'todo' : 'done' },
                  {
                    undoable: true,
                    label:
                      task.status === 'done'
                        ? `Reopened ${task.key}`
                        : `Marked ${task.key} complete`,
                  }
                )
              }
            >
              {task.status === 'done' ? (
                <>
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reopen
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Mark Complete
                </>
              )}
            </Button>

            <Button
              size="icon-sm"
              variant="ghost"
              title="Duplicate task"
              aria-label="Duplicate task"
              onClick={() => {
                const copy = duplicateTask(task.id);
                if (copy) setActiveTaskId(copy.id);
              }}
            >
              <Copy className="h-4 w-4" />
            </Button>

            <Button
              size="icon-sm"
              variant="ghost"
              title="Delete task"
              aria-label="Delete task"
              className="text-rose-400 hover:bg-rose-500/10 hover:text-rose-400"
              onClick={() => setConfirmDeleteOpen(true)}
            >
              <Trash2 className="h-4 w-4" />
            </Button>

            <Button
              size="icon-sm"
              variant="ghost"
              aria-label="Close panel"
              onClick={() => setActiveTaskId(null)}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Editable Title & Description */}
          <div className="space-y-3">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onBlur={commitTitle}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.currentTarget.blur();
                }
              }}
              aria-label="Task title"
              className="w-full rounded-lg border border-transparent bg-transparent px-2 py-1 font-display text-xl font-bold text-foreground transition-colors hover:border-border focus:border-primary focus:bg-surface-elevated focus:outline-none"
            />
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              onBlur={commitDescription}
              rows={3}
              placeholder="Add task context, technical specs, or acceptance criteria..."
              className="resize-y"
            />
          </div>

          {/* Metadata Grid */}
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-surface-elevated/40 p-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                Status
              </label>
              <NativeSelect
                value={task.status}
                onChange={(e) =>
                  updateTask(
                    task.id,
                    { status: e.target.value as TaskStatus },
                    { undoable: true, label: `Updated ${task.key} status` }
                  )
                }
              >
                {TASK_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_META[s].label}
                  </option>
                ))}
              </NativeSelect>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                Priority
              </label>
              <NativeSelect
                value={task.priority}
                onChange={(e) =>
                  updateTask(task.id, { priority: e.target.value as TaskPriority })
                }
              >
                {TASK_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {PRIORITY_META[p].label}
                  </option>
                ))}
              </NativeSelect>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                Assignee
              </label>
              <NativeSelect
                value={task.assigneeId ?? ''}
                onChange={(e) =>
                  updateTask(task.id, {
                    assigneeId: e.target.value ? e.target.value : null,
                  })
                }
              >
                <option value="">Unassigned</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </NativeSelect>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                Due Date
              </label>
              <div className="relative">
                <Input
                  type="date"
                  value={task.dueDate ?? ''}
                  onChange={(e) =>
                    updateTask(task.id, {
                      dueDate: e.target.value ? e.target.value : null,
                    })
                  }
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                Project
              </label>
              <NativeSelect
                value={task.projectId}
                onChange={(e) => updateTask(task.id, { projectId: e.target.value })}
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.key} · {p.name}
                  </option>
                ))}
              </NativeSelect>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                Estimate (Hours)
              </label>
              <Input
                type="number"
                min={0}
                max={500}
                value={task.estimateHours ?? ''}
                onChange={(e) =>
                  updateTask(task.id, {
                    estimateHours: e.target.value ? Number(e.target.value) : undefined,
                  })
                }
              />
            </div>
          </div>

          {/* Labels */}
          <div>
            <span className="mb-2 block text-xs font-semibold text-foreground">Labels</span>
            <div className="flex flex-wrap gap-1.5">
              {labels.map((lbl) => {
                const active = task.labelIds.includes(lbl.id);
                return (
                  <button
                    key={lbl.id}
                    type="button"
                    onClick={() => toggleLabel(lbl.id)}
                    className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-all ${
                      active ? 'opacity-100 ring-1 ring-primary' : 'opacity-55 hover:opacity-90'
                    }`}
                    style={{
                      backgroundColor: active ? `${lbl.color}22` : 'transparent',
                      borderColor: `${lbl.color}45`,
                      color: lbl.color,
                    }}
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: lbl.color }}
                    />
                    {lbl.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Subtasks */}
          <div className="space-y-3 rounded-xl border border-border bg-surface-elevated/30 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                <ListChecks className="h-4 w-4 text-primary" />
                Subtasks
              </div>
              <span className="font-mono text-xs text-muted-foreground">
                {completedSubtasks}/{task.subtasks.length} done
              </span>
            </div>

            {task.subtasks.length > 0 && (
              <div className="space-y-1.5">
                {task.subtasks.map((sub) => (
                  <div
                    key={sub.id}
                    className="group flex items-center justify-between rounded-lg border border-transparent px-2 py-1.5 hover:border-border hover:bg-surface-hover/50"
                  >
                    <label className="flex flex-1 cursor-pointer items-center gap-2.5 text-sm">
                      <Checkbox
                        checked={sub.completed}
                        onCheckedChange={() => toggleSubtask(task.id, sub.id)}
                      />
                      <span
                        className={
                          sub.completed
                            ? 'text-muted-foreground line-through'
                            : 'text-foreground'
                        }
                      >
                        {sub.title}
                      </span>
                    </label>
                    <button
                      type="button"
                      onClick={() => deleteSubtask(task.id, sub.id)}
                      aria-label="Remove subtask"
                      className="opacity-0 transition-opacity group-hover:opacity-100 text-muted-foreground hover:text-rose-400"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={handleAddSubtask} className="flex gap-2">
              <Input
                value={newSubtask}
                onChange={(e) => setNewSubtask(e.target.value)}
                placeholder="Add a subtask..."
                className="h-8 text-xs"
              />
              <Button type="submit" size="sm" variant="outline">
                <Plus className="h-3.5 w-3.5" />
                Add
              </Button>
            </form>
          </div>

          {/* Comments */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
              <MessageSquare className="h-4 w-4 text-primary" />
              Comments ({task.comments.length})
            </div>

            <div className="space-y-3">
              {task.comments.map((c) => {
                const author = users.find((u) => u.id === c.authorId);
                return (
                  <div
                    key={c.id}
                    className="flex gap-3 rounded-xl border border-border bg-surface-elevated/40 p-3.5"
                  >
                    <UserAvatar user={author} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-foreground">
                          {author?.name ?? 'Workspace Member'}
                        </span>
                        <span className="text-[11px] text-muted-foreground">
                          {formatRelativeTime(c.createdAt)}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-foreground/90">
                        {c.content}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <form onSubmit={handleAddComment} className="flex gap-2">
              <Input
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Write an update or mention..."
              />
              <Button type="submit" size="sm">
                <Send className="h-3.5 w-3.5" />
                Post
              </Button>
            </form>
          </div>

          {/* Audit Timestamps */}
          <div className="flex flex-wrap items-center gap-4 border-t border-border pt-4 text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              Created {formatRelativeTime(task.createdAt)}
            </span>
            <span>Updated {formatRelativeTime(task.updatedAt)}</span>
          </div>
        </div>
      </aside>

      <ConfirmDialog
        open={confirmDeleteOpen}
        onOpenChange={setConfirmDeleteOpen}
        title={`Delete ${task.key}?`}
        description="This removes the task from boards, lists, and calendars. You can undo immediately from the notification toast."
        confirmLabel="Delete Task"
        onConfirm={() => deleteTask(task.id)}
      />
    </>
  );
}
