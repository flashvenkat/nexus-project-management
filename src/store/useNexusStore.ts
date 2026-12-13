import { create } from 'zustand';
import type {
  Activity,
  AuthSession,
  Comment,
  Label,
  Notification,
  NotificationPreferences,
  Project,
  ProjectStatus,
  Task,
  TaskPriority,
  TaskStatus,
  ThemeMode,
  ToastItem,
  User,
  UserRole,
  Workspace,
  WorkspaceSnapshot,
} from '@/types/nexus';
import { createDemoSeed } from '@/data/seed';
import { localPersistenceAdapter, readSyncSnapshot } from '@/lib/storage';
import { generateId, getInitials, PROJECT_COLORS } from '@/lib/utils';

export interface CreateProjectInput {
  name: string;
  key?: string;
  description: string;
  color: string;
  startDate: string;
  endDate: string;
  status?: ProjectStatus;
  leadId?: string;
}

export interface CreateTaskInput {
  projectId: string;
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  assigneeId?: string | null;
  labelIds?: string[];
  dueDate?: string | null;
  estimateHours?: number;
}

interface NexusState {
  hydrated: boolean;
  workspace: Workspace;
  users: User[];
  projects: Project[];
  tasks: Task[];
  labels: Label[];
  activities: Activity[];
  notifications: Notification[];
  session: AuthSession;
  nextTaskNumber: number;

  // Ephemeral UI State
  toasts: ToastItem[];
  commandPaletteOpen: boolean;
  globalSearchOpen: boolean;
  activeTaskId: string | null;
  createTaskModalOpen: boolean;
  createTaskDefaults: Partial<CreateTaskInput>;
  createProjectModalOpen: boolean;

  // Lifecycle & Persistence
  hydrate: () => Promise<void>;
  exportWorkspaceJson: () => string;
  importWorkspaceJson: (jsonText: string) => { ok: boolean; error?: string };
  resetDemoWorkspace: () => Promise<void>;

  // Auth & Onboarding
  signInDemo: () => void;
  loginWithEmail: (email: string) => { ok: boolean; error?: string };
  signUpUser: (payload: {
    name: string;
    email: string;
    title: string;
    workspaceName: string;
  }) => void;
  completeOnboarding: (payload: {
    workspaceName: string;
    workspaceDescription: string;
    starterProjectName?: string;
    starterProjectColor?: string;
  }) => void;
  logout: () => void;

  // Workspace & User Settings
  updateWorkspace: (patch: Partial<Workspace>) => void;
  updateProfile: (patch: Partial<Pick<User, 'name' | 'title' | 'bio' | 'status'>>) => void;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  toggleReducedMotion: () => void;
  updateNotificationPreferences: (patch: Partial<NotificationPreferences>) => void;

  // Projects
  createProject: (input: CreateProjectInput) => Project;
  updateProject: (id: string, patch: Partial<Project>) => void;
  deleteProject: (id: string) => void;
  toggleArchiveProject: (id: string) => void;

  // Tasks
  createTask: (input: CreateTaskInput) => Task;
  updateTask: (id: string, patch: Partial<Task>, options?: { undoable?: boolean; label?: string }) => void;
  deleteTask: (id: string) => void;
  duplicateTask: (id: string) => Task | null;
  moveTask: (taskId: string, targetStatus: TaskStatus, targetIndex?: number) => void;
  bulkUpdateTasks: (ids: string[], patch: Partial<Task>) => void;
  bulkDeleteTasks: (ids: string[]) => void;

  // Subtasks & Comments
  addSubtask: (taskId: string, title: string) => void;
  toggleSubtask: (taskId: string, subtaskId: string) => void;
  deleteSubtask: (taskId: string, subtaskId: string) => void;
  addComment: (taskId: string, content: string) => void;

  // Labels & Team
  createLabel: (name: string, color: string) => Label;
  inviteMemberDemo: (input: { name: string; email: string; role: UserRole; title: string }) => User;
  updateMemberRole: (userId: string, role: UserRole) => void;

  // Notifications
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;

  // UI Controls
  addToast: (toast: Omit<ToastItem, 'id'>) => string;
  dismissToast: (id: string) => void;
  setCommandPaletteOpen: (open: boolean) => void;
  setGlobalSearchOpen: (open: boolean) => void;
  setActiveTaskId: (id: string | null) => void;
  openCreateTaskModal: (defaults?: Partial<CreateTaskInput>) => void;
  closeCreateTaskModal: () => void;
  setCreateProjectModalOpen: (open: boolean) => void;
}

function snapshotFromState(state: NexusState): WorkspaceSnapshot {
  return {
    version: 1,
    workspace: state.workspace,
    users: state.users,
    projects: state.projects,
    tasks: state.tasks,
    labels: state.labels,
    activities: state.activities,
    notifications: state.notifications,
    session: state.session,
    nextTaskNumber: state.nextTaskNumber,
  };
}

function persistState(state: NexusState): void {
  void localPersistenceAdapter.save(snapshotFromState(state));
}

function makeActivity(
  actorId: string,
  action: string,
  entityType: Activity['entityType'],
  entityId: string,
  entityTitle: string
): Activity {
  return {
    id: generateId('act'),
    actorId,
    action,
    entityType,
    entityId,
    entityTitle,
    createdAt: new Date().toISOString(),
  };
}

const initialSeed = (() => {
  if (typeof window !== 'undefined') {
    return readSyncSnapshot() ?? createDemoSeed();
  }
  return createDemoSeed();
})();

export const useNexusStore = create<NexusState>((set, get) => ({
  hydrated: false,
  workspace: initialSeed.workspace,
  users: initialSeed.users,
  projects: initialSeed.projects,
  tasks: initialSeed.tasks,
  labels: initialSeed.labels,
  activities: initialSeed.activities,
  notifications: initialSeed.notifications,
  session: initialSeed.session,
  nextTaskNumber: initialSeed.nextTaskNumber,

  toasts: [],
  commandPaletteOpen: false,
  globalSearchOpen: false,
  activeTaskId: null,
  createTaskModalOpen: false,
  createTaskDefaults: {},
  createProjectModalOpen: false,

  hydrate: async () => {
    const loaded = await localPersistenceAdapter.load();
    set({
      hydrated: true,
      workspace: loaded.workspace,
      users: loaded.users,
      projects: loaded.projects,
      tasks: loaded.tasks,
      labels: loaded.labels,
      activities: loaded.activities,
      notifications: loaded.notifications,
      session: loaded.session,
      nextTaskNumber: loaded.nextTaskNumber,
    });
  },

  exportWorkspaceJson: () => {
    return localPersistenceAdapter.exportJson(snapshotFromState(get()));
  },

  importWorkspaceJson: (jsonText: string) => {
    try {
      const parsed = JSON.parse(jsonText) as Partial<WorkspaceSnapshot>;
      if (!parsed.workspace || !Array.isArray(parsed.projects) || !Array.isArray(parsed.tasks)) {
        return { ok: false, error: 'Invalid NEXUS workspace backup format.' };
      }
      set((state) => {
        const next: NexusState = {
          ...state,
          workspace: parsed.workspace!,
          users: Array.isArray(parsed.users) ? parsed.users : state.users,
          projects: parsed.projects!,
          tasks: parsed.tasks!,
          labels: Array.isArray(parsed.labels) ? parsed.labels : state.labels,
          activities: Array.isArray(parsed.activities) ? parsed.activities : state.activities,
          notifications: Array.isArray(parsed.notifications)
            ? parsed.notifications
            : state.notifications,
          nextTaskNumber:
            typeof parsed.nextTaskNumber === 'number' ? parsed.nextTaskNumber : state.nextTaskNumber,
        };
        persistState(next);
        return next;
      });
      get().addToast({
        title: 'Workspace imported',
        description: 'All projects and tasks restored from JSON backup.',
        variant: 'success',
      });
      return { ok: true };
    } catch {
      return { ok: false, error: 'Could not parse JSON file.' };
    }
  },

  resetDemoWorkspace: async () => {
    const fresh = await localPersistenceAdapter.reset();
    const currentSession = get().session;
    const restoredSession: AuthSession = currentSession.isAuthenticated
      ? {
          isAuthenticated: true,
          currentUserId: fresh.users[0].id,
          onboarded: true,
          isDemoMode: true,
          lastSignedInAt: new Date().toISOString(),
        }
      : fresh.session;

    set((state) => {
      const next: NexusState = {
        ...state,
        workspace: fresh.workspace,
        users: fresh.users,
        projects: fresh.projects,
        tasks: fresh.tasks,
        labels: fresh.labels,
        activities: fresh.activities,
        notifications: fresh.notifications,
        session: restoredSession,
        nextTaskNumber: fresh.nextTaskNumber,
        activeTaskId: null,
      };
      persistState(next);
      return next;
    });

    get().addToast({
      title: 'Demo workspace reset',
      description: 'Restored 4 sample projects and 24 demo tasks.',
      variant: 'success',
    });
  },

  signInDemo: () => {
    set((state) => {
      const demoUser = state.users[0];
      const next: NexusState = {
        ...state,
        session: {
          isAuthenticated: true,
          currentUserId: demoUser.id,
          onboarded: true,
          isDemoMode: true,
          lastSignedInAt: new Date().toISOString(),
        },
      };
      persistState(next);
      return next;
    });
  },

  loginWithEmail: (email: string) => {
    const normalized = email.trim().toLowerCase();
    if (!normalized) {
      return { ok: false, error: 'Please enter an email address.' };
    }
    const existing = get().users.find((u) => u.email.toLowerCase() === normalized);
    if (!existing) {
      return {
        ok: false,
        error: 'No local demo account matches that email. Try maya.lin@nexus.demo or click One-Click Demo Access.',
      };
    }
    set((state) => {
      const next: NexusState = {
        ...state,
        session: {
          isAuthenticated: true,
          currentUserId: existing.id,
          onboarded: true,
          isDemoMode: true,
          lastSignedInAt: new Date().toISOString(),
        },
      };
      persistState(next);
      return next;
    });
    return { ok: true };
  },

  signUpUser: ({ name, email, title, workspaceName }) => {
    const newUser: User = {
      id: generateId('usr'),
      name: name.trim(),
      email: email.trim().toLowerCase(),
      role: 'owner',
      title: title.trim() || 'Product Lead',
      avatarColor: PROJECT_COLORS[Math.floor(Math.random() * PROJECT_COLORS.length)],
      initials: getInitials(name),
      bio: 'Workspace creator (Local Demo Mode)',
      status: 'online',
      joinedAt: new Date().toISOString(),
    };

    set((state) => {
      const next: NexusState = {
        ...state,
        users: [newUser, ...state.users],
        workspace: {
          ...state.workspace,
          name: workspaceName.trim() || state.workspace.name,
          slug: (workspaceName.trim() || state.workspace.name)
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)/g, ''),
        },
        session: {
          isAuthenticated: true,
          currentUserId: newUser.id,
          onboarded: false,
          isDemoMode: true,
          lastSignedInAt: new Date().toISOString(),
        },
      };
      persistState(next);
      return next;
    });
  },

  completeOnboarding: ({
    workspaceName,
    workspaceDescription,
    starterProjectName,
    starterProjectColor,
  }) => {
    const actorId = get().session.currentUserId ?? get().users[0].id;
    set((state) => {
      let updatedProjects = state.projects;
      let updatedActivities = state.activities;

      if (starterProjectName && starterProjectName.trim().length > 0) {
        const cleanName = starterProjectName.trim();
        const key = cleanName
          .replace(/[^A-Za-z]/g, '')
          .slice(0, 3)
          .toUpperCase() || 'PRJ';
        const now = new Date().toISOString();
        const newProj: Project = {
          id: generateId('proj'),
          key,
          name: cleanName,
          description: 'Created during workspace onboarding.',
          color: starterProjectColor || '#6366F1',
          status: 'active',
          startDate: now.slice(0, 10),
          endDate: new Date(Date.now() + 21 * 86400000).toISOString().slice(0, 10),
          leadId: actorId,
          archived: false,
          createdAt: now,
          updatedAt: now,
        };
        updatedProjects = [newProj, ...state.projects];
        updatedActivities = [
          makeActivity(actorId, 'created project', 'project', newProj.id, newProj.name),
          ...state.activities,
        ];
      }

      const next: NexusState = {
        ...state,
        workspace: {
          ...state.workspace,
          name: workspaceName.trim() || state.workspace.name,
          description: workspaceDescription.trim() || state.workspace.description,
        },
        projects: updatedProjects,
        activities: updatedActivities.slice(0, 50),
        session: {
          ...state.session,
          onboarded: true,
        },
      };
      persistState(next);
      return next;
    });
  },

  logout: () => {
    set((state) => {
      const next: NexusState = {
        ...state,
        session: {
          ...state.session,
          isAuthenticated: false,
        },
      };
      persistState(next);
      return next;
    });
  },

  updateWorkspace: (patch) => {
    set((state) => {
      const next: NexusState = {
        ...state,
        workspace: { ...state.workspace, ...patch },
      };
      persistState(next);
      return next;
    });
    get().addToast({ title: 'Workspace settings saved', variant: 'success' });
  },

  updateProfile: (patch) => {
    const uid = get().session.currentUserId;
    if (!uid) return;
    set((state) => {
      const users = state.users.map((u) =>
        u.id === uid
          ? {
              ...u,
              ...patch,
              initials: patch.name ? getInitials(patch.name) : u.initials,
            }
          : u
      );
      const next: NexusState = { ...state, users };
      persistState(next);
      return next;
    });
    get().addToast({ title: 'Profile updated', variant: 'success' });
  },

  setTheme: (theme) => {
    set((state) => {
      const next: NexusState = {
        ...state,
        workspace: { ...state.workspace, theme },
      };
      persistState(next);
      return next;
    });
  },

  toggleTheme: () => {
    const current = get().workspace.theme;
    get().setTheme(current === 'dark' ? 'light' : 'dark');
  },

  toggleReducedMotion: () => {
    set((state) => {
      const next: NexusState = {
        ...state,
        workspace: {
          ...state.workspace,
          reducedMotion: !state.workspace.reducedMotion,
        },
      };
      persistState(next);
      return next;
    });
  },

  updateNotificationPreferences: (patch) => {
    set((state) => {
      const next: NexusState = {
        ...state,
        workspace: {
          ...state.workspace,
          notificationPreferences: {
            ...state.workspace.notificationPreferences,
            ...patch,
          },
        },
      };
      persistState(next);
      return next;
    });
  },

  createProject: (input) => {
    const actorId = get().session.currentUserId ?? get().users[0].id;
    const now = new Date().toISOString();
    const rawKey =
      input.key?.trim().toUpperCase() ||
      input.name
        .replace(/[^A-Za-z]/g, '')
        .slice(0, 3)
        .toUpperCase() ||
      'NX';

    const project: Project = {
      id: generateId('proj'),
      key: rawKey,
      name: input.name.trim(),
      description: input.description.trim(),
      color: input.color,
      status: input.status ?? 'active',
      startDate: input.startDate,
      endDate: input.endDate,
      leadId: input.leadId ?? actorId,
      archived: false,
      createdAt: now,
      updatedAt: now,
    };

    set((state) => {
      const next: NexusState = {
        ...state,
        projects: [project, ...state.projects],
        activities: [
          makeActivity(actorId, 'created project', 'project', project.id, project.name),
          ...state.activities,
        ].slice(0, 50),
      };
      persistState(next);
      return next;
    });

    get().addToast({
      title: 'Project created',
      description: `${project.name} (${project.key}) is ready.`,
      variant: 'success',
    });

    return project;
  },

  updateProject: (id, patch) => {
    const actorId = get().session.currentUserId ?? get().users[0].id;
    set((state) => {
      let updatedName = '';
      const projects = state.projects.map((p) => {
        if (p.id !== id) return p;
        const merged = { ...p, ...patch, updatedAt: new Date().toISOString() };
        updatedName = merged.name;
        return merged;
      });
      const next: NexusState = {
        ...state,
        projects,
        activities: updatedName
          ? [makeActivity(actorId, 'updated project', 'project', id, updatedName), ...state.activities].slice(0, 50)
          : state.activities,
      };
      persistState(next);
      return next;
    });
    get().addToast({ title: 'Project updated', variant: 'success' });
  },

  deleteProject: (id) => {
    const prevProject = get().projects.find((p) => p.id === id);
    if (!prevProject) return;
    const prevTasks = get().tasks.filter((t) => t.projectId === id);

    set((state) => {
      const next: NexusState = {
        ...state,
        projects: state.projects.filter((p) => p.id !== id),
        tasks: state.tasks.filter((t) => t.projectId !== id),
        activeTaskId:
          state.activeTaskId && prevTasks.some((t) => t.id === state.activeTaskId)
            ? null
            : state.activeTaskId,
      };
      persistState(next);
      return next;
    });

    get().addToast({
      title: `Deleted "${prevProject.name}"`,
      description: `${prevTasks.length} linked tasks removed.`,
      variant: 'destructive',
      undoLabel: 'Undo',
      onUndo: () => {
        set((state) => {
          const next: NexusState = {
            ...state,
            projects: [prevProject, ...state.projects],
            tasks: [...prevTasks, ...state.tasks],
          };
          persistState(next);
          return next;
        });
      },
    });
  },

  toggleArchiveProject: (id) => {
    const target = get().projects.find((p) => p.id === id);
    if (!target) return;
    const archived = !target.archived;
    get().updateProject(id, {
      archived,
      status: archived ? 'archived' : 'active',
    });
  },

  createTask: (input) => {
    const actorId = get().session.currentUserId ?? get().users[0].id;
    const state = get();
    const project = state.projects.find((p) => p.id === input.projectId) ?? state.projects[0];
    const num = state.nextTaskNumber;
    const now = new Date().toISOString();
    const status: TaskStatus = input.status ?? 'todo';
    const columnCount = state.tasks.filter((t) => t.status === status).length;

    const newTask: Task = {
      id: generateId('tsk'),
      key: `${project?.key ?? 'NX'}-${num}`,
      projectId: project?.id ?? input.projectId,
      title: input.title.trim(),
      description: input.description?.trim() ?? '',
      status,
      priority: input.priority ?? 'medium',
      assigneeId: input.assigneeId ?? null,
      labelIds: input.labelIds ?? [],
      dueDate: input.dueDate ?? null,
      estimateHours: input.estimateHours,
      order: columnCount,
      subtasks: [],
      comments: [],
      createdAt: now,
      updatedAt: now,
      completedAt: status === 'done' ? now : null,
    };

    set((s) => {
      const next: NexusState = {
        ...s,
        tasks: [newTask, ...s.tasks],
        nextTaskNumber: s.nextTaskNumber + 1,
        activities: [
          makeActivity(actorId, 'created task', 'task', newTask.id, `${newTask.key} ${newTask.title}`),
          ...s.activities,
        ].slice(0, 50),
      };
      persistState(next);
      return next;
    });

    get().addToast({
      title: 'Task created',
      description: `${newTask.key} — ${newTask.title}`,
      variant: 'success',
    });

    return newTask;
  },

  updateTask: (id, patch, options) => {
    const prevTask = get().tasks.find((t) => t.id === id);
    if (!prevTask) return;
    const actorId = get().session.currentUserId ?? get().users[0].id;
    const now = new Date().toISOString();

    const nextStatus = patch.status ?? prevTask.status;
    const completedAt =
      nextStatus === 'done'
        ? prevTask.completedAt ?? now
        : patch.status !== undefined
          ? null
          : prevTask.completedAt;

    const updatedTask: Task = {
      ...prevTask,
      ...patch,
      updatedAt: now,
      completedAt,
    };

    set((state) => {
      const actionVerb =
        patch.status === 'done' && prevTask.status !== 'done'
          ? 'completed task'
          : patch.status && patch.status !== prevTask.status
            ? 'changed status on'
            : 'updated task';

      const next: NexusState = {
        ...state,
        tasks: state.tasks.map((t) => (t.id === id ? updatedTask : t)),
        activities: [
          makeActivity(actorId, actionVerb, 'task', id, `${updatedTask.key} ${updatedTask.title}`),
          ...state.activities,
        ].slice(0, 50),
      };
      persistState(next);
      return next;
    });

    if (options?.undoable) {
      get().addToast({
        title: options.label ?? `Updated ${prevTask.key}`,
        variant: 'success',
        undoLabel: 'Undo',
        onUndo: () => {
          set((state) => {
            const next: NexusState = {
              ...state,
              tasks: state.tasks.map((t) => (t.id === id ? prevTask : t)),
            };
            persistState(next);
            return next;
          });
        },
      });
    }
  },

  deleteTask: (id) => {
    const prevTask = get().tasks.find((t) => t.id === id);
    if (!prevTask) return;
    const actorId = get().session.currentUserId ?? get().users[0].id;

    set((state) => {
      const next: NexusState = {
        ...state,
        tasks: state.tasks.filter((t) => t.id !== id),
        activeTaskId: state.activeTaskId === id ? null : state.activeTaskId,
        activities: [
          makeActivity(actorId, 'deleted task', 'task', id, `${prevTask.key} ${prevTask.title}`),
          ...state.activities,
        ].slice(0, 50),
      };
      persistState(next);
      return next;
    });

    get().addToast({
      title: `Deleted ${prevTask.key}`,
      description: prevTask.title,
      variant: 'destructive',
      undoLabel: 'Undo',
      onUndo: () => {
        set((state) => {
          const next: NexusState = {
            ...state,
            tasks: [prevTask, ...state.tasks],
          };
          persistState(next);
          return next;
        });
      },
    });
  },

  duplicateTask: (id) => {
    const original = get().tasks.find((t) => t.id === id);
    if (!original) return null;
    const state = get();
    const project = state.projects.find((p) => p.id === original.projectId);
    const now = new Date().toISOString();

    const copy: Task = {
      ...original,
      id: generateId('tsk'),
      key: `${project?.key ?? 'NX'}-${state.nextTaskNumber}`,
      title: `${original.title} (Copy)`,
      subtasks: original.subtasks.map((s) => ({ ...s, id: generateId('sub') })),
      comments: [],
      createdAt: now,
      updatedAt: now,
      completedAt: original.status === 'done' ? now : null,
    };

    set((s) => {
      const next: NexusState = {
        ...s,
        tasks: [copy, ...s.tasks],
        nextTaskNumber: s.nextTaskNumber + 1,
      };
      persistState(next);
      return next;
    });

    get().addToast({
      title: 'Task duplicated',
      description: `Created ${copy.key}`,
      variant: 'success',
    });

    return copy;
  },

  moveTask: (taskId, targetStatus, targetIndex) => {
    const prevTasks = get().tasks;
    const moving = prevTasks.find((t) => t.id === taskId);
    if (!moving) return;

    const actorId = get().session.currentUserId ?? get().users[0].id;
    const now = new Date().toISOString();
    const statusChanged = moving.status !== targetStatus;

    const remaining = prevTasks.filter((t) => t.id !== taskId);
    const targetColumn = remaining
      .filter((t) => t.status === targetStatus)
      .sort((a, b) => a.order - b.order);

    const updatedMoving: Task = {
      ...moving,
      status: targetStatus,
      updatedAt: now,
      completedAt:
        targetStatus === 'done' ? moving.completedAt ?? now : statusChanged ? null : moving.completedAt,
    };

    const insertIdx =
      typeof targetIndex === 'number'
        ? Math.max(0, Math.min(targetIndex, targetColumn.length))
        : targetColumn.length;
    targetColumn.splice(insertIdx, 0, updatedMoving);

    const reindexedTarget = targetColumn.map((t, idx) => ({ ...t, order: idx }));
    const otherTasks = remaining.filter((t) => t.status !== targetStatus);
    const nextTasks = [...otherTasks, ...reindexedTarget];

    set((state) => {
      const next: NexusState = {
        ...state,
        tasks: nextTasks,
        activities: statusChanged
          ? [
              makeActivity(
                actorId,
                `moved to ${targetStatus.replace('_', ' ')}`,
                'task',
                taskId,
                `${moving.key} ${moving.title}`
              ),
              ...state.activities,
            ].slice(0, 50)
          : state.activities,
      };
      persistState(next);
      return next;
    });

    if (statusChanged) {
      get().addToast({
        title: `Moved ${moving.key}`,
        description: `Status changed to ${targetStatus.replace('_', ' ')}`,
        undoLabel: 'Undo',
        onUndo: () => {
          set((state) => {
            const next: NexusState = { ...state, tasks: prevTasks };
            persistState(next);
            return next;
          });
        },
      });
    }
  },

  bulkUpdateTasks: (ids, patch) => {
    if (ids.length === 0) return;
    const prevTasks = get().tasks;
    const idSet = new Set(ids);
    const now = new Date().toISOString();

    set((state) => {
      const nextTasks = state.tasks.map((t) => {
        if (!idSet.has(t.id)) return t;
        const nextStatus = patch.status ?? t.status;
        return {
          ...t,
          ...patch,
          updatedAt: now,
          completedAt:
            nextStatus === 'done'
              ? t.completedAt ?? now
              : patch.status !== undefined
                ? null
                : t.completedAt,
        };
      });
      const next: NexusState = { ...state, tasks: nextTasks };
      persistState(next);
      return next;
    });

    get().addToast({
      title: `Updated ${ids.length} tasks`,
      variant: 'success',
      undoLabel: 'Undo',
      onUndo: () => {
        set((state) => {
          const next: NexusState = { ...state, tasks: prevTasks };
          persistState(next);
          return next;
        });
      },
    });
  },

  bulkDeleteTasks: (ids) => {
    if (ids.length === 0) return;
    const prevTasks = get().tasks;
    const idSet = new Set(ids);

    set((state) => {
      const next: NexusState = {
        ...state,
        tasks: state.tasks.filter((t) => !idSet.has(t.id)),
        activeTaskId: state.activeTaskId && idSet.has(state.activeTaskId) ? null : state.activeTaskId,
      };
      persistState(next);
      return next;
    });

    get().addToast({
      title: `Deleted ${ids.length} tasks`,
      variant: 'destructive',
      undoLabel: 'Undo',
      onUndo: () => {
        set((state) => {
          const next: NexusState = { ...state, tasks: prevTasks };
          persistState(next);
          return next;
        });
      },
    });
  },

  addSubtask: (taskId, title) => {
    const clean = title.trim();
    if (!clean) return;
    set((state) => {
      const tasks = state.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              subtasks: [...t.subtasks, { id: generateId('sub'), title: clean, completed: false }],
              updatedAt: new Date().toISOString(),
            }
          : t
      );
      const next: NexusState = { ...state, tasks };
      persistState(next);
      return next;
    });
  },

  toggleSubtask: (taskId, subtaskId) => {
    set((state) => {
      const tasks = state.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              subtasks: t.subtasks.map((s) =>
                s.id === subtaskId ? { ...s, completed: !s.completed } : s
              ),
              updatedAt: new Date().toISOString(),
            }
          : t
      );
      const next: NexusState = { ...state, tasks };
      persistState(next);
      return next;
    });
  },

  deleteSubtask: (taskId, subtaskId) => {
    set((state) => {
      const tasks = state.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              subtasks: t.subtasks.filter((s) => s.id !== subtaskId),
              updatedAt: new Date().toISOString(),
            }
          : t
      );
      const next: NexusState = { ...state, tasks };
      persistState(next);
      return next;
    });
  },

  addComment: (taskId, content) => {
    const clean = content.trim();
    if (!clean) return;
    const authorId = get().session.currentUserId ?? get().users[0].id;
    const comment: Comment = {
      id: generateId('cmt'),
      taskId,
      authorId,
      content: clean,
      createdAt: new Date().toISOString(),
    };

    set((state) => {
      const target = state.tasks.find((t) => t.id === taskId);
      const tasks = state.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              comments: [...t.comments, comment],
              updatedAt: new Date().toISOString(),
            }
          : t
      );
      const next: NexusState = {
        ...state,
        tasks,
        activities: target
          ? [
              makeActivity(authorId, 'commented on', 'task', taskId, `${target.key} ${target.title}`),
              ...state.activities,
            ].slice(0, 50)
          : state.activities,
      };
      persistState(next);
      return next;
    });
  },

  createLabel: (name, color) => {
    const label: Label = {
      id: generateId('lbl'),
      name: name.trim(),
      color,
    };
    set((state) => {
      const next: NexusState = { ...state, labels: [...state.labels, label] };
      persistState(next);
      return next;
    });
    return label;
  },

  inviteMemberDemo: ({ name, email, role, title }) => {
    const actorId = get().session.currentUserId ?? get().users[0].id;
    const newMember: User = {
      id: generateId('usr'),
      name: name.trim(),
      email: email.trim().toLowerCase(),
      role,
      title: title.trim() || 'Team Member',
      avatarColor: PROJECT_COLORS[get().users.length % PROJECT_COLORS.length],
      initials: getInitials(name),
      bio: 'Added via Demo Workspace Invitation simulator.',
      status: 'online',
      joinedAt: new Date().toISOString(),
    };

    set((state) => {
      const next: NexusState = {
        ...state,
        users: [...state.users, newMember],
        activities: [
          makeActivity(actorId, 'invited (demo)', 'member', newMember.id, newMember.name),
          ...state.activities,
        ].slice(0, 50),
      };
      persistState(next);
      return next;
    });

    get().addToast({
      title: 'Demo invitation simulated',
      description: `${newMember.name} added locally to the workspace team.`,
      variant: 'success',
    });

    return newMember;
  },

  updateMemberRole: (userId, role) => {
    set((state) => {
      const next: NexusState = {
        ...state,
        users: state.users.map((u) => (u.id === userId ? { ...u, role } : u)),
      };
      persistState(next);
      return next;
    });
    get().addToast({ title: 'Member role updated', variant: 'success' });
  },

  markNotificationRead: (id) => {
    set((state) => {
      const next: NexusState = {
        ...state,
        notifications: state.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
      };
      persistState(next);
      return next;
    });
  },

  markAllNotificationsRead: () => {
    set((state) => {
      const next: NexusState = {
        ...state,
        notifications: state.notifications.map((n) => ({ ...n, read: true })),
      };
      persistState(next);
      return next;
    });
  },

  addToast: (toast) => {
    const id = generateId('tst');
    set((state) => ({
      toasts: [...state.toasts.slice(-3), { ...toast, id }],
    }));
    setTimeout(() => {
      get().dismissToast(id);
    }, 5000);
    return id;
  },

  dismissToast: (id) => {
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    }));
  },

  setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),
  setGlobalSearchOpen: (open) => set({ globalSearchOpen: open }),
  setActiveTaskId: (id) => set({ activeTaskId: id }),
  openCreateTaskModal: (defaults = {}) =>
    set({ createTaskModalOpen: true, createTaskDefaults: defaults }),
  closeCreateTaskModal: () => set({ createTaskModalOpen: false, createTaskDefaults: {} }),
  setCreateProjectModalOpen: (open) => set({ createProjectModalOpen: open }),
}));
