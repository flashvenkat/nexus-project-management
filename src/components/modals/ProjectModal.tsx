import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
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
import { PROJECT_COLORS } from '@/lib/utils';
import { useNexusStore } from '@/store/useNexusStore';
import type { Project } from '@/types/nexus';

const projectSchema = z.object({
  name: z.string().min(2, 'Project name must be at least 2 characters'),
  key: z
    .string()
    .min(2, 'Key must be 2–4 letters')
    .max(4, 'Key max 4 letters')
    .regex(/^[A-Za-z]+$/, 'Letters only'),
  description: z.string().min(4, 'Add a brief project description'),
  color: z.string(),
  status: z.enum(['active', 'on_hold', 'completed', 'archived']),
  startDate: z.string().min(1, 'Start date required'),
  endDate: z.string().min(1, 'End date required'),
  leadId: z.string().min(1, 'Select a project lead'),
});

type ProjectFormValues = z.infer<typeof projectSchema>;

interface ProjectModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingProject?: Project | null;
}

export function ProjectModal({ open, onOpenChange, editingProject }: ProjectModalProps) {
  const users = useNexusStore((s) => s.users);
  const currentUserId = useNexusStore((s) => s.session.currentUserId);
  const createProject = useNexusStore((s) => s.createProject);
  const updateProject = useNexusStore((s) => s.updateProject);

  const today = new Date().toISOString().slice(0, 10);
  const nextMonth = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);

  const form = useForm<ProjectFormValues>({
    resolver: zodResolver(projectSchema),
    defaultValues: {
      name: '',
      key: 'NX',
      description: '',
      color: PROJECT_COLORS[0],
      status: 'active',
      startDate: today,
      endDate: nextMonth,
      leadId: currentUserId ?? users[0]?.id ?? '',
    },
  });

  useEffect(() => {
    if (!open) return;
    if (editingProject) {
      form.reset({
        name: editingProject.name,
        key: editingProject.key,
        description: editingProject.description,
        color: editingProject.color,
        status: editingProject.status,
        startDate: editingProject.startDate,
        endDate: editingProject.endDate,
        leadId: editingProject.leadId,
      });
    } else {
      form.reset({
        name: '',
        key: 'NX',
        description: '',
        color: PROJECT_COLORS[0],
        status: 'active',
        startDate: today,
        endDate: nextMonth,
        leadId: currentUserId ?? users[0]?.id ?? '',
      });
    }
  }, [open, editingProject, currentUserId, users, form, today, nextMonth]);

  const selectedColor = form.watch('color');

  const onSubmit = (values: ProjectFormValues) => {
    if (editingProject) {
      updateProject(editingProject.id, {
        ...values,
        key: values.key.toUpperCase(),
        archived: values.status === 'archived',
      });
    } else {
      createProject({
        ...values,
        key: values.key.toUpperCase(),
      });
    }
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{editingProject ? 'Edit Project' : 'Create New Project'}</DialogTitle>
          <DialogDescription>
            {editingProject
              ? 'Update project metadata, timeline, and accent color.'
              : 'Organize tasks, milestones, and team ownership in a dedicated project.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <div className="sm:col-span-3">
              <label htmlFor="proj-name" className="mb-1.5 block text-xs font-medium">
                Project Name
              </label>
              <Input
                id="proj-name"
                placeholder="e.g., Billing Engine v3"
                {...form.register('name')}
              />
              {form.formState.errors.name && (
                <p className="mt-1 text-xs text-destructive">{form.formState.errors.name.message}</p>
              )}
            </div>
            <div>
              <label htmlFor="proj-key" className="mb-1.5 block text-xs font-medium">
                Key
              </label>
              <Input
                id="proj-key"
                maxLength={4}
                className="font-mono uppercase"
                {...form.register('key')}
              />
              {form.formState.errors.key && (
                <p className="mt-1 text-xs text-destructive">{form.formState.errors.key.message}</p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="proj-desc" className="mb-1.5 block text-xs font-medium">
              Description
            </label>
            <Textarea
              id="proj-desc"
              rows={3}
              placeholder="Scope, goals, and key deliverables..."
              {...form.register('description')}
            />
            {form.formState.errors.description && (
              <p className="mt-1 text-xs text-destructive">
                {form.formState.errors.description.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="proj-lead" className="mb-1.5 block text-xs font-medium">
                Project Lead
              </label>
              <NativeSelect id="proj-lead" {...form.register('leadId')}>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <div>
              <label htmlFor="proj-status" className="mb-1.5 block text-xs font-medium">
                Status
              </label>
              <NativeSelect id="proj-status" {...form.register('status')}>
                <option value="active">Active</option>
                <option value="on_hold">On Hold</option>
                <option value="completed">Completed</option>
                <option value="archived">Archived</option>
              </NativeSelect>
            </div>

            <div>
              <label htmlFor="proj-start" className="mb-1.5 block text-xs font-medium">
                Start Date
              </label>
              <Input id="proj-start" type="date" {...form.register('startDate')} />
            </div>

            <div>
              <label htmlFor="proj-end" className="mb-1.5 block text-xs font-medium">
                Target End Date
              </label>
              <Input id="proj-end" type="date" {...form.register('endDate')} />
            </div>
          </div>

          <div>
            <span className="mb-2 block text-xs font-medium">Project Color</span>
            <div className="flex items-center gap-2">
              {PROJECT_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Color ${c}`}
                  onClick={() => form.setValue('color', c)}
                  className={`h-6 w-6 rounded-full transition-transform ${
                    selectedColor === c
                      ? 'scale-110 ring-2 ring-foreground ring-offset-2 ring-offset-popover'
                      : 'opacity-80 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit">{editingProject ? 'Save Changes' : 'Create Project'}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
