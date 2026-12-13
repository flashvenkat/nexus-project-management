import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Archive,
  ArchiveRestore,
  Calendar,
  Edit3,
  FolderKanban,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { UserAvatar } from '@/components/common/UserAvatar';
import { EmptyState } from '@/components/common/EmptyState';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { ProjectModal } from '@/components/modals/ProjectModal';
import { useNexusStore } from '@/store/useNexusStore';
import type { Project } from '@/types/nexus';

export function ProjectsPage() {
  const projects = useNexusStore((s) => s.projects);
  const tasks = useNexusStore((s) => s.tasks);
  const users = useNexusStore((s) => s.users);
  const toggleArchiveProject = useNexusStore((s) => s.toggleArchiveProject);
  const deleteProject = useNexusStore((s) => s.deleteProject);

  const [filter, setFilter] = useState<'active' | 'archived' | 'all'>('active');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [deletingProject, setDeletingProject] = useState<Project | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((p) => {
      if (filter === 'active' && p.archived) return false;
      if (filter === 'archived' && !p.archived) return false;
      if (q) {
        return (
          p.name.toLowerCase().includes(q) ||
          p.key.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [projects, filter, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
            Projects
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage roadmaps, timelines, ownership, and delivery progress.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditingProject(null);
            setModalOpen(true);
          }}
          data-testid="create-project-btn"
        >
          <Plus className="h-4 w-4" />
          New Project
        </Button>
      </div>

      {/* Controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex rounded-xl border border-border bg-surface p-1">
          {(['active', 'archived', 'all'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                filter === tab
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter projects..."
            className="pl-9"
          />
        </div>
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No projects match this filter"
          description="Create a new project or adjust your search query to view archived initiatives."
          actionLabel="Create Project"
          onAction={() => {
            setEditingProject(null);
            setModalOpen(true);
          }}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((proj) => {
            const projTasks = tasks.filter((t) => t.projectId === proj.id);
            const doneCount = projTasks.filter((t) => t.status === 'done').length;
            const progress =
              projTasks.length > 0 ? Math.round((doneCount / projTasks.length) * 100) : 0;
            const lead = users.find((u) => u.id === proj.leadId);

            return (
              <Card
                key={proj.id}
                className="group overflow-hidden transition-colors hover:border-primary/40"
              >
                <div className="h-1.5 w-full" style={{ backgroundColor: proj.color }} />
                <CardContent className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <Link to={`/projects/${proj.id}`} className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="rounded border border-border bg-surface-elevated px-2 py-0.5 font-mono text-[11px] font-semibold text-foreground">
                          {proj.key}
                        </span>
                        <span className="rounded-full border border-border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                          {proj.status.replace('_', ' ')}
                        </span>
                      </div>
                      <h2 className="mt-2.5 truncate font-display text-lg font-bold text-foreground group-hover:text-primary">
                        {proj.name}
                      </h2>
                    </Link>

                    <div className="flex shrink-0 items-center gap-1">
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        title="Edit project"
                        aria-label={`Edit ${proj.name}`}
                        onClick={() => {
                          setEditingProject(proj);
                          setModalOpen(true);
                        }}
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        title={proj.archived ? 'Restore project' : 'Archive project'}
                        aria-label={proj.archived ? `Restore ${proj.name}` : `Archive ${proj.name}`}
                        onClick={() => toggleArchiveProject(proj.id)}
                      >
                        {proj.archived ? (
                          <ArchiveRestore className="h-3.5 w-3.5" />
                        ) : (
                          <Archive className="h-3.5 w-3.5" />
                        )}
                      </Button>
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        title="Delete project"
                        aria-label={`Delete ${proj.name}`}
                        className="text-rose-400 hover:bg-rose-500/10 hover:text-rose-400"
                        onClick={() => setDeletingProject(proj)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>

                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                    {proj.description}
                  </p>

                  <div className="mt-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">
                        {doneCount} of {projTasks.length} tasks complete
                      </span>
                      <span className="font-mono font-semibold text-foreground">{progress}%</span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${progress}%`, backgroundColor: proj.color }}
                      />
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground">
                    <div className="flex items-center gap-2">
                      <UserAvatar user={lead} size="xs" />
                      <span>{lead?.name ?? 'Unassigned'}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5" />
                      <span>
                        {format(parseISO(proj.startDate), 'MMM d')} –{' '}
                        {format(parseISO(proj.endDate), 'MMM d, yyyy')}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <ProjectModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        editingProject={editingProject}
      />

      <ConfirmDialog
        open={Boolean(deletingProject)}
        onOpenChange={(open) => !open && setDeletingProject(null)}
        title={`Delete "${deletingProject?.name}"?`}
        description="Deleting this project will also remove all tasks assigned to it. You can undo from the toast immediately."
        confirmLabel="Delete Project"
        onConfirm={() => {
          if (deletingProject) deleteProject(deletingProject.id);
        }}
      />
    </div>
  );
}
