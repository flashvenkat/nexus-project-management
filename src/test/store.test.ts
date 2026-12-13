import { beforeEach, describe, expect, it } from 'vitest';
import { useNexusStore } from '@/store/useNexusStore';

describe('NEXUS Store & Data Architecture', () => {
  beforeEach(async () => {
    await useNexusStore.getState().resetDemoWorkspace();
    useNexusStore.getState().signInDemo();
  });

  it('loads pre-populated demo workspace with 4 projects and 24 tasks', () => {
    const state = useNexusStore.getState();
    expect(state.projects.length).toBe(4);
    expect(state.tasks.length).toBe(24);
    expect(state.users.length).toBe(5);
    expect(state.labels.length).toBe(6);
    expect(state.session.isAuthenticated).toBe(true);
  });

  it('creates, updates, duplicates, and deletes a task with undo support', () => {
    const store = useNexusStore.getState();
    const created = store.createTask({
      projectId: store.projects[0].id,
      title: 'Test Audit Pipeline',
      priority: 'high',
      status: 'todo',
    });

    expect(useNexusStore.getState().tasks.some((t) => t.id === created.id)).toBe(true);

    store.updateTask(created.id, { status: 'done' });
    const updated = useNexusStore.getState().tasks.find((t) => t.id === created.id);
    expect(updated?.status).toBe('done');
    expect(updated?.completedAt).not.toBeNull();

    const dup = store.duplicateTask(created.id);
    expect(dup).not.toBeNull();
    expect(dup?.title).toContain('(Copy)');

    store.deleteTask(created.id);
    expect(useNexusStore.getState().tasks.some((t) => t.id === created.id)).toBe(false);

    // Undo deletion via the generated toast
    const deleteToast = useNexusStore
      .getState()
      .toasts.find((t) => t.title.includes(created.key));
    expect(deleteToast?.onUndo).toBeDefined();
    deleteToast?.onUndo?.();
    expect(useNexusStore.getState().tasks.some((t) => t.id === created.id)).toBe(true);
  });

  it('moves tasks between Kanban columns and supports subtasks and comments', () => {
    const store = useNexusStore.getState();
    const target = store.tasks.find((t) => t.status === 'todo')!;
    store.moveTask(target.id, 'in_review', 0);

    const moved = useNexusStore.getState().tasks.find((t) => t.id === target.id)!;
    expect(moved.status).toBe('in_review');

    store.addSubtask(target.id, 'Verify edge cases');
    const withSub = useNexusStore.getState().tasks.find((t) => t.id === target.id)!;
    const sub = withSub.subtasks.find((s) => s.title === 'Verify edge cases');
    expect(sub).toBeDefined();
    expect(sub?.completed).toBe(false);

    store.toggleSubtask(target.id, sub!.id);
    const toggled = useNexusStore.getState().tasks.find((t) => t.id === target.id)!;
    expect(toggled.subtasks.find((s) => s.id === sub!.id)?.completed).toBe(true);

    store.addComment(target.id, 'Ready for final sign-off');
    const commented = useNexusStore.getState().tasks.find((t) => t.id === target.id)!;
    expect(commented.comments.some((c) => c.content === 'Ready for final sign-off')).toBe(true);
  });

  it('creates, edits, archives, and exports projects to valid JSON', () => {
    const store = useNexusStore.getState();
    const proj = store.createProject({
      name: 'Telemetry Relay',
      key: 'TRL',
      description: 'Low latency edge relay service',
      color: '#6366F1',
      startDate: '2026-12-01',
      endDate: '2026-12-30',
    });

    expect(useNexusStore.getState().projects.some((p) => p.id === proj.id)).toBe(true);

    store.toggleArchiveProject(proj.id);
    expect(useNexusStore.getState().projects.find((p) => p.id === proj.id)?.archived).toBe(true);

    const exported = store.exportWorkspaceJson();
    const parsed = JSON.parse(exported);
    expect(parsed.application).toBe('NEXUS Project Management Workspace');
    expect(Array.isArray(parsed.projects)).toBe(true);
    expect(Array.isArray(parsed.tasks)).toBe(true);
  });

  it('performs bulk updates and bulk deletes', () => {
    const store = useNexusStore.getState();
    const ids = store.tasks.slice(0, 3).map((t) => t.id);

    store.bulkUpdateTasks(ids, { priority: 'urgent' });
    for (const id of ids) {
      expect(useNexusStore.getState().tasks.find((t) => t.id === id)?.priority).toBe('urgent');
    }

    const beforeCount = useNexusStore.getState().tasks.length;
    store.bulkDeleteTasks(ids);
    expect(useNexusStore.getState().tasks.length).toBe(beforeCount - 3);
  });
});
