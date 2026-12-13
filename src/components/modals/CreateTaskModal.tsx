import { useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Check, Plus } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { NativeSelect } from '@/components/ui/select';
import { PRIORITY_META, STATUS_META, TASK_PRIORITIES, TASK_STATUSES } from '@/lib/utils';
import { useNexusStore } from '@/store/useNexusStore';
import type { TaskPriority, TaskStatus } from '@/types/nexus';

const taskSchema = z.object({
  title: z.string().min(2, 'Task title must be at least 2 characters'),
  description: z.string().optional(),
  projectId: z.string().min(1, 'Select a project'),
  status: z.enum(['backlog', 'todo', 'in_progress', 'in_review', 'done']),
  priority: z.enum(['urgent', 'high', 'medium', 'low']),
  assigneeId: z.string().optional(),
  dueDate: z.string().optional(),
  estimateHours: z.coerce.number().min(0).max(500).optional(),
  labelIds: z.array(z.string()).default([]),
});

type TaskFormValues = z.infer<typeof taskSchema>;

export function CreateTaskModal() {
  const open = useNexusStore((s) => s.createTaskModalOpen);
  const defaults = useNexusStore((s) => s.createTaskDefaults);
  const close = useNexusStore((s) => s.closeCreateTaskModal);
  const allProjects = useNexusStore((s) => s.projects);
  const projects = useMemo(() => allProjects.filter((p) => !p.archived), [allProjects]);
  const users = useNexusStore((s) => s.users);
  const labels = useNexusStore((s) => s.labels);
  const createTask = useNexusStore((s) => s.createTask);

  const form = useForm<TaskFormValues>({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      title: '',
      description: '',
      projectId: projects[0]?.id ?? '',
      status: 'todo',
      priority: 'medium',
      assigneeId: '',
      dueDate: '',
      estimateHours: 4,
      labelIds: [],
    },
  });

  useEffect(() => {
    if (open) {
      form.reset({
        title: defaults.title ?? '',
        description: defaults.description ?? '',
        projectId: defaults.projectId ?? projects[0]?.id ?? '',
        status: defaults.status ?? 'todo',
        priority: defaults.priority ?? 'medium',
        assigneeId: defaults.assigneeId ?? '',
        dueDate: defaults.dueDate ?? '',
        estimateHours: defaults.estimateHours ?? 4,
        labelIds: defaults.labelIds ?? [],
      });
    }
  }, [open, defaults, projects, form]);

  const selectedLabels = form.watch('labelIds');

  const toggleLabel = (labelId: string) => {
    const next = selectedLabels.includes(labelId)
      ? selectedLabels.filter((id) => id !== labelId)
      : [...selectedLabels, labelId];
    form.setValue('labelIds', next);
  };

  const onSubmit = (values: TaskFormValues) => {
    createTask({
      projectId: values.projectId,
      title: values.title,
      description: values.description ?? '',
      status: values.status as TaskStatus,
      priority: values.priority as TaskPriority,
      assigneeId: values.assigneeId ? values.assigneeId : null,
      dueDate: values.dueDate ? values.dueDate : null,
      estimateHours: values.estimateHours || undefined,
      labelIds: values.labelIds,
    });
    close();
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && close()}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Create New Task</DialogTitle>
          <DialogDescription>
            Add a tracked issue with priority, deadline, assignee, and labels.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="mt-4 space-y-4">
          <div>
            <label htmlFor="task-title" className="mb-1.5 block text-xs font-medium">
              Title
            </label>
            <Input
              id="task-title"
              placeholder="e.g., Implement webhook signature verification"
              autoFocus
              {...form.register('title')}
            />
            {form.formState.errors.title && (
              <p className="mt-1 text-xs text-destructive">
                {form.formState.errors.title.message}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="task-desc" className="mb-1.5 block text-xs font-medium">
              Description
            </label>
            <Textarea
              id="task-desc"
              rows={3}
              placeholder="Acceptance criteria, technical notes, or edge cases..."
              {...form.register('description')}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="task-project" className="mb-1.5 block text-xs font-medium">
                Project
              </label>
              <NativeSelect id="task-project" {...form.register('projectId')}>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.key} · {p.name}
                  </option>
                ))}
              </NativeSelect>
            </div>

            <div>
              <label htmlFor="task-assignee" className="mb-1.5 block text-xs font-medium">
                Assignee
              </label>
              <NativeSelect id="task-assignee" {...form.register('assigneeId')}>
                <option value="">Unassigned</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </NativeSelect>
            </div>

            <div>
              <label htmlFor="task-status" className="mb-1.5 block text-xs font-medium">
                Status
              </label>
              <NativeSelect id="task-status" {...form.register('status')}>
                {TASK_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_META[s].label}
                  </option>
                ))}
              </NativeSelect>
            </div>

            <div>
              <label htmlFor="task-priority" className="mb-1.5 block text-xs font-medium">
                Priority
              </label>
              <NativeSelect id="task-priority" {...form.register('priority')}>
                {TASK_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {PRIORITY_META[p].label}
                  </option>
                ))}
              </NativeSelect>
            </div>

            <div>
              <label htmlFor="task-due" className="mb-1.5 block text-xs font-medium">
                Due Date
              </label>
              <Input id="task-due" type="date" {...form.register('dueDate')} />
            </div>

            <div>
              <label htmlFor="task-est" className="mb-1.5 block text-xs font-medium">
                Estimate (hours)
              </label>
              <Input id="task-est" type="number" min={0} max={500} {...form.register('estimateHours')} />
            </div>
          </div>

          <div>
            <span className="mb-2 block text-xs font-medium">Labels</span>
            <div className="flex flex-wrap gap-1.5">
              {labels.map((lbl) => {
                const active = selectedLabels.includes(lbl.id);
                return (
                  <button
                    key={lbl.id}
                    type="button"
                    onClick={() => toggleLabel(lbl.id)}
                    className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-all ${
                      active ? 'ring-1 ring-primary' : 'opacity-70 hover:opacity-100'
                    }`}
                    style={{
                      backgroundColor: active ? `${lbl.color}25` : 'transparent',
                      borderColor: `${lbl.color}45`,
                      color: lbl.color,
                    }}
                  >
                    {active && <Check className="h-3 w-3" />}
                    {lbl.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={close}>
              Cancel
            </Button>
            <Button type="submit">
              <Plus className="h-4 w-4" />
              Create Task
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
