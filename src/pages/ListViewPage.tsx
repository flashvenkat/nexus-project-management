import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowDownUp,
  FilterX,
  ListTodo,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { EmptyState } from '@/components/common/EmptyState';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { LabelPill } from '@/components/common/StatusPriorityBadges';
import {
  isTaskOverdue,
  PRIORITY_META,
  STATUS_META,
  TASK_PRIORITIES,
  TASK_STATUSES,
} from '@/lib/utils';
import { useNexusStore } from '@/store/useNexusStore';
import type { TaskPriority, TaskStatus } from '@/types/nexus';

type SortField = 'key' | 'title' | 'status' | 'priority' | 'dueDate';

export function ListViewPage() {
  const [searchParams] = useSearchParams();
  const initialLabel = searchParams.get('label') ?? 'all';

  const tasks = useNexusStore((s) => s.tasks);
  const projects = useNexusStore((s) => s.projects);
  const users = useNexusStore((s) => s.users);
  const labels = useNexusStore((s) => s.labels);
  const updateTask = useNexusStore((s) => s.updateTask);
  const bulkUpdateTasks = useNexusStore((s) => s.bulkUpdateTasks);
  const bulkDeleteTasks = useNexusStore((s) => s.bulkDeleteTasks);
  const openCreateTaskModal = useNexusStore((s) => s.openCreateTaskModal);
  const setActiveTaskId = useNexusStore((s) => s.setActiveTaskId);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [assigneeFilter, setAssigneeFilter] = useState('all');
  const [labelFilter, setLabelFilter] = useState(initialLabel);
  const [sortField, setSortField] = useState<SortField>('priority');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);

  const filteredAndSorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = tasks.filter((t) => {
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
      if (assigneeFilter === 'unassigned' && t.assigneeId !== null) return false;
      if (assigneeFilter !== 'all' && assigneeFilter !== 'unassigned' && t.assigneeId !== assigneeFilter)
        return false;
      if (labelFilter !== 'all' && !t.labelIds.includes(labelFilter)) return false;
      if (q) {
        return (
          t.title.toLowerCase().includes(q) ||
          t.key.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q)
        );
      }
      return true;
    });

    const dir = sortDir === 'asc' ? 1 : -1;
    list.sort((a, b) => {
      if (sortField === 'priority') {
        return (PRIORITY_META[a.priority].weight - PRIORITY_META[b.priority].weight) * dir;
      }
      if (sortField === 'dueDate') {
        const da = a.dueDate ?? '9999-12-31';
        const db = b.dueDate ?? '9999-12-31';
        return da.localeCompare(db) * dir;
      }
      if (sortField === 'status') {
        return (
          (TASK_STATUSES.indexOf(a.status) - TASK_STATUSES.indexOf(b.status)) * dir
        );
      }
      return a[sortField].localeCompare(b[sortField]) * dir;
    });

    return list;
  }, [
    tasks,
    search,
    statusFilter,
    priorityFilter,
    assigneeFilter,
    labelFilter,
    sortField,
    sortDir,
  ]);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir('asc');
    }
  };

  const visibleIds = filteredAndSorted.map((t) => t.id);
  const allVisibleSelected =
    visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id));

  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedIds(Array.from(new Set([...selectedIds, ...visibleIds])));
    }
  };

  const toggleRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const hasFilters =
    search !== '' ||
    statusFilter !== 'all' ||
    priorityFilter !== 'all' ||
    assigneeFilter !== 'all' ||
    labelFilter !== 'all';

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
            List View
          </h1>
          <p className="text-sm text-muted-foreground">
            Inline editing, sorting, filtering, and bulk task operations across all projects.
          </p>
        </div>
        <Button size="sm" onClick={() => openCreateTaskModal()}>
          <Plus className="h-4 w-4" />
          New Task
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-border bg-surface p-3">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by key, title, or description..."
            className="pl-9"
          />
        </div>

        <NativeSelect
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="w-36"
        >
          <option value="all">All Statuses</option>
          {TASK_STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_META[s].label}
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

        <NativeSelect
          aria-label="Filter by label"
          value={labelFilter}
          onChange={(e) => setLabelFilter(e.target.value)}
          className="w-36"
        >
          <option value="all">All Labels</option>
          {labels.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </NativeSelect>

        {hasFilters && (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setSearch('');
              setStatusFilter('all');
              setPriorityFilter('all');
              setAssigneeFilter('all');
              setLabelFilter('all');
            }}
          >
            <FilterX className="h-3.5 w-3.5" />
            Clear
          </Button>
        )}
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="animate-fade-in flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/40 bg-primary/10 px-4 py-2.5">
          <span className="text-xs font-semibold text-foreground">
            {selectedIds.length} task{selectedIds.length > 1 ? 's' : ''} selected
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <NativeSelect
              aria-label="Bulk change status"
              defaultValue=""
              onChange={(e) => {
                if (!e.target.value) return;
                bulkUpdateTasks(selectedIds, { status: e.target.value as TaskStatus });
                setSelectedIds([]);
              }}
              className="h-8 w-36 text-xs"
            >
              <option value="">Set status...</option>
              {TASK_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_META[s].label}
                </option>
              ))}
            </NativeSelect>

            <NativeSelect
              aria-label="Bulk change priority"
              defaultValue=""
              onChange={(e) => {
                if (!e.target.value) return;
                bulkUpdateTasks(selectedIds, { priority: e.target.value as TaskPriority });
                setSelectedIds([]);
              }}
              className="h-8 w-36 text-xs"
            >
              <option value="">Set priority...</option>
              {TASK_PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {PRIORITY_META[p].label}
                </option>
              ))}
            </NativeSelect>

            <Button
              size="sm"
              variant="destructive"
              onClick={() => setConfirmBulkDelete(true)}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete Selected
            </Button>

            <Button size="sm" variant="ghost" onClick={() => setSelectedIds([])}>
              Cancel
            </Button>
          </div>
        </div>
      )}

      {/* Data Table */}
      {filteredAndSorted.length === 0 ? (
        <EmptyState
          icon={ListTodo}
          title="No tasks match your filters"
          description="Try clearing active filters or create a new task."
          actionLabel="Create Task"
          onAction={() => openCreateTaskModal()}
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-surface">
          <table className="w-full min-w-[820px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border bg-surface-elevated/50 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <th className="w-10 px-3 py-3">
                  <Checkbox
                    checked={allVisibleSelected}
                    onCheckedChange={toggleSelectAll}
                    aria-label="Select all visible tasks"
                  />
                </th>
                <th className="px-3 py-3">
                  <button
                    type="button"
                    onClick={() => toggleSort('key')}
                    className="inline-flex items-center gap-1 hover:text-foreground"
                  >
                    Key <ArrowDownUp className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-3 py-3">
                  <button
                    type="button"
                    onClick={() => toggleSort('title')}
                    className="inline-flex items-center gap-1 hover:text-foreground"
                  >
                    Title <ArrowDownUp className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-3 py-3">
                  <button
                    type="button"
                    onClick={() => toggleSort('status')}
                    className="inline-flex items-center gap-1 hover:text-foreground"
                  >
                    Status <ArrowDownUp className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-3 py-3">
                  <button
                    type="button"
                    onClick={() => toggleSort('priority')}
                    className="inline-flex items-center gap-1 hover:text-foreground"
                  >
                    Priority <ArrowDownUp className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-3 py-3">Assignee</th>
                <th className="px-3 py-3">
                  <button
                    type="button"
                    onClick={() => toggleSort('dueDate')}
                    className="inline-flex items-center gap-1 hover:text-foreground"
                  >
                    Due Date <ArrowDownUp className="h-3 w-3" />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredAndSorted.map((task) => {
                const project = projects.find((p) => p.id === task.projectId);
                const overdue = isTaskOverdue(task.dueDate, task.status);
                const selected = selectedIds.includes(task.id);

                return (
                  <tr
                    key={task.id}
                    className={`transition-colors hover:bg-surface-hover/60 ${
                      selected ? 'bg-primary/5' : ''
                    }`}
                  >
                    <td className="px-3 py-2.5">
                      <Checkbox
                        checked={selected}
                        onCheckedChange={() => toggleRow(task.id)}
                        aria-label={`Select ${task.key}`}
                      />
                    </td>
                    <td className="px-3 py-2.5 font-mono text-muted-foreground">
                      <div className="flex items-center gap-1.5">
                        {project && (
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: project.color }}
                          />
                        )}
                        {task.key}
                      </div>
                    </td>
                    <td className="max-w-xs px-3 py-2.5">
                      <button
                        type="button"
                        onClick={() => setActiveTaskId(task.id)}
                        className="block w-full truncate text-left text-sm font-medium text-foreground hover:text-primary"
                      >
                        {task.title}
                      </button>
                      {task.labelIds.length > 0 && (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {task.labelIds.map((lid) => {
                            const lbl = labels.find((l) => l.id === lid);
                            return lbl ? <LabelPill key={lid} label={lbl} /> : null;
                          })}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      <NativeSelect
                        aria-label={`Status for ${task.key}`}
                        value={task.status}
                        onChange={(e) =>
                          updateTask(
                            task.id,
                            { status: e.target.value as TaskStatus },
                            { undoable: true, label: `Updated ${task.key} status` }
                          )
                        }
                        className="h-8 w-32 text-xs"
                      >
                        {TASK_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {STATUS_META[s].label}
                          </option>
                        ))}
                      </NativeSelect>
                    </td>
                    <td className="px-3 py-2.5">
                      <NativeSelect
                        aria-label={`Priority for ${task.key}`}
                        value={task.priority}
                        onChange={(e) =>
                          updateTask(task.id, { priority: e.target.value as TaskPriority })
                        }
                        className="h-8 w-28 text-xs"
                      >
                        {TASK_PRIORITIES.map((p) => (
                          <option key={p} value={p}>
                            {PRIORITY_META[p].label}
                          </option>
                        ))}
                      </NativeSelect>
                    </td>
                    <td className="px-3 py-2.5">
                      <NativeSelect
                        aria-label={`Assignee for ${task.key}`}
                        value={task.assigneeId ?? ''}
                        onChange={(e) =>
                          updateTask(task.id, {
                            assigneeId: e.target.value ? e.target.value : null,
                          })
                        }
                        className="h-8 w-36 text-xs"
                      >
                        <option value="">Unassigned</option>
                        {users.map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.name}
                          </option>
                        ))}
                      </NativeSelect>
                    </td>
                    <td className="px-3 py-2.5">
                      <Input
                        type="date"
                        aria-label={`Due date for ${task.key}`}
                        value={task.dueDate ?? ''}
                        onChange={(e) =>
                          updateTask(task.id, {
                            dueDate: e.target.value ? e.target.value : null,
                          })
                        }
                        className={`h-8 w-36 text-xs ${overdue ? 'border-rose-500/50 text-rose-400' : ''}`}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={confirmBulkDelete}
        onOpenChange={setConfirmBulkDelete}
        title={`Delete ${selectedIds.length} selected tasks?`}
        description="You can restore all deleted tasks using the Undo button in the notification toast."
        confirmLabel="Delete Tasks"
        onConfirm={() => {
          bulkDeleteTasks(selectedIds);
          setSelectedIds([]);
        }}
      />
    </div>
  );
}
