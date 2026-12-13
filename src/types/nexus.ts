export type TaskStatus = 'backlog' | 'todo' | 'in_progress' | 'in_review' | 'done';

export type TaskPriority = 'urgent' | 'high' | 'medium' | 'low';

export type UserRole = 'owner' | 'admin' | 'member' | 'viewer';

export type ThemeMode = 'dark' | 'light';

export type ProjectStatus = 'active' | 'on_hold' | 'completed' | 'archived';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  title: string;
  avatarColor: string;
  initials: string;
  bio?: string;
  status: 'online' | 'busy' | 'offline';
  joinedAt: string;
}

export interface NotificationPreferences {
  taskAssigned: boolean;
  taskMentioned: boolean;
  dueSoon: boolean;
  projectUpdates: boolean;
  soundEnabled: boolean;
}

export interface Workspace {
  id: string;
  name: string;
  slug: string;
  description: string;
  plan: 'Pro Workspace (Local Demo)';
  createdAt: string;
  theme: ThemeMode;
  reducedMotion: boolean;
  compactMode: boolean;
  notificationPreferences: NotificationPreferences;
}

export interface Project {
  id: string;
  key: string; // e.g., "NX", "INF", "DSN", "SEC"
  name: string;
  description: string;
  color: string;
  status: ProjectStatus;
  startDate: string;
  endDate: string;
  leadId: string;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface Comment {
  id: string;
  taskId: string;
  authorId: string;
  content: string;
  createdAt: string;
}

export interface Label {
  id: string;
  name: string;
  color: string;
}

export interface Task {
  id: string;
  key: string; // e.g., "NX-101"
  projectId: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  assigneeId: string | null;
  labelIds: string[];
  dueDate: string | null;
  subtasks: Subtask[];
  comments: Comment[];
  estimateHours?: number;
  order: number;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
}

export type ActivityEntityType = 'project' | 'task' | 'workspace' | 'member';

export interface Activity {
  id: string;
  actorId: string;
  action: string;
  entityType: ActivityEntityType;
  entityId: string;
  entityTitle: string;
  createdAt: string;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  read: boolean;
  entityType?: ActivityEntityType;
  entityId?: string;
  createdAt: string;
}

export interface AuthSession {
  isAuthenticated: boolean;
  currentUserId: string | null;
  onboarded: boolean;
  isDemoMode: boolean;
  lastSignedInAt: string | null;
}

export interface WorkspaceSnapshot {
  version: number;
  workspace: Workspace;
  users: User[];
  projects: Project[];
  tasks: Task[];
  labels: Label[];
  activities: Activity[];
  notifications: Notification[];
  session: AuthSession;
  nextTaskNumber: number;
}

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant?: 'default' | 'success' | 'destructive';
  undoLabel?: string;
  onUndo?: () => void;
}
