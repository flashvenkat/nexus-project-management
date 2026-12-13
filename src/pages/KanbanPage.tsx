import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Calendar, CheckSquare, FilterX, MessageSquare, Plus, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/select';
import { UserAvatar } from '@/components/common/UserAvatar';
import { LabelPill, PriorityBadge } from '@/components/common/StatusPriorityBadges';
import {
  cn,
  formatDueDate,
  isTaskOverdue,
  PRIORITY_META,
  STATUS_META,
  TASK_PRIORITIES,
  TASK_STATUSES,
} from '@/lib/utils';
import { useNexusStore } from '@/store/useNexusStore';
import type { Task, TaskStatus } from '@/types/nexus';

interface TaskCardProps {
  task: Task;
  isOverlay?: boolean;
  onOpen: (id: string) => void;
}

function KanbanCard({ task, isOverlay = false, onOpen }: TaskCardProps) {
  const projects = useNexusStore((s) => s.projects);
  const users = useNexusStore((s) => s.users);
  const labels = useNexusStore((s) => s.labels);

  const project = projects.find((p) => p.id === task.projectId);
  const assignee = users.find((u) => u.id === task.assigneeId);
  const overdue = isTaskOverdue(task.dueDate, task.status);
  const doneSubtasks = task.subtasks.filter((s) => s.completed).length;

  return (
    <div
      onClick={() => onOpen(task.id)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpen(task.id);
        }
      }}
      data-testid={`kanban-card-${task.key}`}
      className={cn(
        'group cursor-pointer rounded-xl border border-border bg-surface p-3.5 shadow-sm transition-all hover:border-primary/50 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        isOverlay && 'rotate-1 scale-[1.02] border-primary shadow-2xl'
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {project && (
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: project.color }}
              title={project.name}
            />
          )}
          <span className="font-mono text-[11px] font-medium text-muted-foreground">
            {task.key}
          </span>
        </div>
        <PriorityBadge priority={task.priority} />
      </div>

      <h3 className="mt-2 line-clamp-2 text-sm font-medium leading-snug text-foreground group-hover:text-primary">
        {task.title}
      </h3>

      {task.labelIds.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-1">
          {task.labelIds.slice(0, 3).map((lid) => {
            const lbl = labels.find((l) => l.id === lid);
            return lbl ? <LabelPill key={lid} label={lbl} /> : null;
          })}
        </div>
      )}

      <div className="mt-3 flex items-center justify-between border-t border-border/60 pt-2.5 text-[11px] text-muted-foreground">
        <div className="flex items-center gap-2.5">
          {task.dueDate && (
            <span
              className={cn(
                'inline-flex items-center gap-1',
                overdue && 'font-semibold text-rose-400'
              )}
            >
              <Calendar className="h-3 w-3" />
              {formatDueDate(task.dueDate)}
            </span>
          )}
          {task.subtasks.length > 0 && (
            <span className="inline-flex items-center gap-1">
              <CheckSquare className="h-3 w-3" />
              {doneSubtasks}/{task.subtasks.length}
            </span>
          )}
          {task.comments.length > 0 && (
            <span className="inline-flex items-center gap-1">
              <MessageSquare className="h-3 w-3" />
              {task.comments.length}
            </span>
          )}
        </div>
        <UserAvatar user={assignee} size="xs" />
      </div>
    </div>
  );
}

function SortableKanbanCard({ task, onOpen }: { task: Task; onOpen: (id: string) => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
    data: { type: 'task', task },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={cn(isDragging && 'opacity-35')}
    >
      <KanbanCard task={task} onOpen={onOpen} />
    </div>
  );
}

function KanbanColumn({
  status,
  tasks,
  onCreateInColumn,
  onOpenTask,
}: {
  status: TaskStatus;
  tasks: Task[];
  onCreateInColumn: (status: TaskStatus) => void;
  onOpenTask: (id: string) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: `col-${status}`,
    data: { type: 'column', status },
  });

  const meta = STATUS_META[status];

  return (
    <div
      ref={setNodeRef}
      data-testid={`kanban-col-${status}`}
      className={cn(
        'flex min-h-[480px] w-72 shrink-0 flex-col rounded-xl border border-border bg-surface-elevated/35 p-3 transition-colors xl:w-auto xl:min-w-[240px] xl:flex-1',
        isOver && 'border-primary/60 bg-primary/5'
      )}
    >
      <div className="mb-3 flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <span className={cn('h-2 w-2 rounded-full', meta.dotClass)} />
          <h2 className="font-display text-xs font-semibold uppercase tracking-wider text-foreground">
            {meta.label}
          </h2>
          <span className="rounded-full bg-surface-elevated px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
            {tasks.length}
          </span>
        </div>
        <button
          type="button"
          onClick={() => onCreateInColumn(status)}
          aria-label={`Add task to ${meta.label}`}
          className="rounded-md p-1 text-muted-foreground hover:bg-surface-hover hover:text-foreground"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>

      <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
        <div className="flex flex-1 flex-col gap-2.5">
          {tasks.map((t) => (
            <SortableKanbanCard key={t.id} task={t} onOpen={onOpenTask} />
          ))}

          {tasks.length === 0 && (
            <button
              type="button"
              onClick={() => onCreateInColumn(status)}
              className="flex flex-1 min-h-[120px] items-center justify-center rounded-xl border border-dashed border-border/70 p-4 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
            >
              Drop card here or + Add task
            </button>
          )}
        </div>
      </SortableContext>
    </div>
  );
}

export function KanbanPage() {
  const [searchParams] = useSearchParams();
  const initialProj = searchParams.get('project') ?? 'all';

  const tasks = useNexusStore((s) => s.tasks);
  const allProjects = useNexusStore((s) => s.projects);
  const projects = useMemo(() => allProjects.filter((p) => !p.archived), [allProjects]);
  const users = useNexusStore((s) => s.users);
  const moveTask = useNexusStore((s) => s.moveTask);
  const openCreateTaskModal = useNexusStore((s) => s.openCreateTaskModal);
  const setActiveTaskId = useNexusStore((s) => s.setActiveTaskId);

  const [search, setSearch] = useState('');
  const [projectFilter, setProjectFilter] = useState(initialProj);
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [assigneeFilter, setAssigneeFilter] = useState('all');
  const [activeDragId, setActiveDragId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks.filter((t) => {
      if (projectFilter !== 'all' && t.projectId !== projectFilter) return false;
      if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
      if (assigneeFilter === 'unassigned' && t.assigneeId !== null) return false;
      if (assigneeFilter !== 'all' && assigneeFilter !== 'unassigned' && t.assigneeId !== assigneeFilter)
        return false;
      if (q) {
        return (
          t.title.toLowerCase().includes(q) ||
          t.key.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [tasks, search, projectFilter, priorityFilter, assigneeFilter]);

  const tasksByStatus = useMemo(() => {
    const map: Record<TaskStatus, Task[]> = {
      backlog: [],
      todo: [],
      in_progress: [],
      in_review: [],
      done: [],
    };
    for (const t of filteredTasks) {
      map[t.status].push(t);
    }
    for (const status of TASK_STATUSES) {
      map[status].sort((a, b) => a.order - b.order);
    }
    return map;
  }, [filteredTasks]);

  const activeTask = activeDragId ? tasks.find((t) => t.id === activeDragId) ?? null : null;

  const handleDragStart = (event: DragStartEvent) => {
    setActiveDragId(String(event.active.id));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveDragId(null);
    const { active, over } = event;
    if (!over) return;

    const activeId = String(active.id);
    const overId = String(over.id);
    if (activeId === overId) return;

    // Determine target status & optional index
    if (overId.startsWith('col-')) {
      const targetStatus = overId.replace('col-', '') as TaskStatus;
      moveTask(activeId, targetStatus);
      return;
    }

    const overTask = tasks.find((t) => t.id === overId);
    if (overTask) {
      const colTasks = tasksByStatus[overTask.status];
      const idx = colTasks.findIndex((t) => t.id === overId);
      moveTask(activeId, overTask.status, idx >= 0 ? idx : undefined);
    }
  };

  const hasFilters =
    search !== '' ||
    projectFilter !== 'all' ||
    priorityFilter !== 'all' ||
    assigneeFilter !== 'all';

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
            Kanban Board
          </h1>
          <p className="text-sm text-muted-foreground">
            Drag cards across columns to update task status automatically.
          </p>
        </div>
        <Button
          size="sm"
          onClick={() =>
            openCreateTaskModal({
              projectId: projectFilter !== 'all' ? projectFilter : undefined,
            })
          }
        >
          <Plus className="h-4 w-4" />
          New Task
        </Button>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-border bg-surface p-3">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search board tasks..."
            className="pl-9"
          />
        </div>

        <NativeSelect
          aria-label="Filter by project"
          value={projectFilter}
          onChange={(e) => setProjectFilter(e.target.value)}
          className="w-40"
        >
          <option value="all">All Projects</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.key} · {p.name}
            </option>
          ))}
        </NativeSelect>

        <NativeSelect
          aria-label="Filter by priority"
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="w-36"
        >
          <option value="all">All Priorities</option>
          {TASK_PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {PRIORITY_META[p].label}
            </option>
          ))}
        </NativeSelect>

        <NativeSelect
          aria-label="Filter by assignee"
          value={assigneeFilter}
          onChange={(e) => setAssigneeFilter(e.target.value)}
          className="w-40"
        >
          <option value="all">All Members</option>
          <option value="unassigned">Unassigned</option>
          {users.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name}
            </option>
          ))}
        </NativeSelect>

        {hasFilters && (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setSearch('');
              setProjectFilter('all');
              setPriorityFilter('all');
              setAssigneeFilter('all');
            }}
          >
            <FilterX className="h-3.5 w-3.5" />
            Reset
          </Button>
        )}
      </div>

      {/* Board Columns */}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div className="flex gap-3.5 overflow-x-auto pb-4">
          {TASK_STATUSES.map((status) => (
            <KanbanColumn
              key={status}
              status={status}
              tasks={tasksByStatus[status]}
              onCreateInColumn={(s) =>
                openCreateTaskModal({
                  status: s,
                  projectId: projectFilter !== 'all' ? projectFilter : undefined,
                })
              }
              onOpenTask={(id) => setActiveTaskId(id)}
            />
          ))}
        </div>

        <DragOverlay>
          {activeTask ? <KanbanCard task={activeTask} isOverlay onOpen={() => {}} /> : null}
        </DragOverlay>
      </DndContext>
    </div>
  );
}
