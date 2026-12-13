import { useEffect, useMemo, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  Calendar,
  Command,
  FolderKanban,
  Kanban,
  LayoutDashboard,
  ListTodo,
  LogOut,
  Menu,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { UserAvatar } from '@/components/common/UserAvatar';
import { ToastContainer } from '@/components/common/ToastContainer';
import { CommandPalette } from '@/components/modals/CommandPalette';
import { GlobalSearchModal } from '@/components/modals/GlobalSearchModal';
import { CreateTaskModal } from '@/components/modals/CreateTaskModal';
import { ProjectModal } from '@/components/modals/ProjectModal';
import { TaskDetailDrawer } from '@/components/modals/TaskDetailDrawer';
import { Button } from '@/components/ui/button';
import { cn, formatRelativeTime } from '@/lib/utils';
import { useNexusStore } from '@/store/useNexusStore';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/projects', label: 'Projects', icon: FolderKanban },
  { to: '/kanban', label: 'Kanban Board', icon: Kanban },
  { to: '/tasks', label: 'List View', icon: ListTodo },
  { to: '/calendar', label: 'Calendar', icon: Calendar },
  { to: '/team', label: 'Team', icon: Users },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function AppShell() {
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const lastGKeyTime = useRef<number>(0);

  const workspace = useNexusStore((s) => s.workspace);
  const allProjects = useNexusStore((s) => s.projects);
  const projects = useMemo(() => allProjects.filter((p) => !p.archived), [allProjects]);
  const tasks = useNexusStore((s) => s.tasks);
  const users = useNexusStore((s) => s.users);
  const currentUserId = useNexusStore((s) => s.session.currentUserId);
  const notifications = useNexusStore((s) => s.notifications);

  const toggleTheme = useNexusStore((s) => s.toggleTheme);
  const logout = useNexusStore((s) => s.logout);
  const setCommandPaletteOpen = useNexusStore((s) => s.setCommandPaletteOpen);
  const setGlobalSearchOpen = useNexusStore((s) => s.setGlobalSearchOpen);
  const openCreateTaskModal = useNexusStore((s) => s.openCreateTaskModal);
  const createProjectModalOpen = useNexusStore((s) => s.createProjectModalOpen);
  const setCreateProjectModalOpen = useNexusStore((s) => s.setCreateProjectModalOpen);
  const setActiveTaskId = useNexusStore((s) => s.setActiveTaskId);
  const markNotificationRead = useNexusStore((s) => s.markNotificationRead);
  const markAllNotificationsRead = useNexusStore((s) => s.markAllNotificationsRead);

  const currentUser = users.find((u) => u.id === currentUserId) ?? users[0];
  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen(true);
        return;
      }

      const target = e.target as HTMLElement | null;
      const isEditable =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (isEditable) return;

      if (e.key === '/') {
        e.preventDefault();
        setGlobalSearchOpen(true);
        return;
      }

      if (e.key.toLowerCase() === 'c' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        openCreateTaskModal();
        return;
      }

      if (e.key.toLowerCase() === 't' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        toggleTheme();
        return;
      }

      const now = Date.now();
      if (e.key.toLowerCase() === 'g' && !e.ctrlKey && !e.metaKey) {
        lastGKeyTime.current = now;
        return;
      }

      if (now - lastGKeyTime.current < 800) {
        lastGKeyTime.current = 0;
        const k = e.key.toLowerCase();
        if (k === 'd') navigate('/');
        else if (k === 'p') navigate('/projects');
        else if (k === 'k') navigate('/kanban');
        else if (k === 'l') navigate('/tasks');
        else if (k === 'c') navigate('/calendar');
        else if (k === 'a') navigate('/analytics');
        else if (k === 's') navigate('/settings');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [navigate, openCreateTaskModal, setCommandPaletteOpen, setGlobalSearchOpen, toggleTheme]);

  const renderSidebarContent = (isMobile: boolean) => (
    <div className="flex h-full flex-col justify-between">
      <div className="space-y-5">
        <div className="flex items-center justify-between px-2 pt-1">
          <BrandLogo />
          {isMobile && (
            <button
              type="button"
              className="rounded-md p-1 text-muted-foreground hover:text-foreground"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* Workspace Chip */}
        <div className="rounded-xl border border-border bg-surface-elevated/50 px-3 py-2.5">
          <p className="truncate text-xs font-semibold text-foreground">{workspace.name}</p>
          <p className="truncate text-[11px] text-muted-foreground">{workspace.plan}</p>
        </div>

        {/* Main Navigation */}
        <nav aria-label="Primary navigation" className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-primary/15 text-primary'
                      : 'text-muted-foreground hover:bg-surface-hover hover:text-foreground'
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Active Projects Quick Jump */}
        <div className="space-y-1.5 pt-2">
          <div className="flex items-center justify-between px-3">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Active Projects
            </span>
            <button
              type="button"
              onClick={() => setCreateProjectModalOpen(true)}
              aria-label="Create project"
              className="rounded p-0.5 text-muted-foreground hover:bg-surface-hover hover:text-foreground"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="space-y-0.5">
            {projects.slice(0, 6).map((proj) => {
              const openCount = tasks.filter(
                (t) => t.projectId === proj.id && t.status !== 'done'
              ).length;
              return (
                <NavLink
                  key={proj.id}
                  to={`/projects/${proj.id}`}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center justify-between rounded-lg px-3 py-1.5 text-xs transition-colors',
                      isActive
                        ? 'bg-surface-elevated font-medium text-foreground'
                        : 'text-muted-foreground hover:bg-surface-hover hover:text-foreground'
                    )
                  }
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: proj.color }}
                    />
                    <span className="truncate">{proj.name}</span>
                  </span>
                  <span className="ml-2 font-sans text-[11px] tabular-nums text-muted-foreground">
                    {openCount}
                  </span>
                </NavLink>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom User Card */}
      <div className="mt-6 border-t border-border pt-3">
        <div className="flex items-center justify-between gap-2 rounded-xl px-2 py-1.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <UserAvatar user={currentUser} size="sm" showStatus />
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-foreground">{currentUser?.name}</p>
              <p className="truncate text-[11px] text-muted-foreground">{currentUser?.title}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={logout}
            title="Sign out"
            aria-label="Sign out"
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-surface-hover hover:text-foreground"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-border bg-surface p-4 md:block">
        <div className="sticky top-4 h-[calc(100vh-2rem)]">{renderSidebarContent(false)}</div>
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 h-full w-72 border-r border-border bg-surface p-4 shadow-2xl">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-border bg-background/85 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg border border-border bg-surface p-2 text-muted-foreground hover:text-foreground md:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setGlobalSearchOpen(true)}
              className="flex h-9 w-44 items-center justify-between rounded-lg border border-border bg-surface px-3 text-xs text-muted-foreground transition-colors hover:border-border/80 hover:text-foreground sm:w-64"
            >
              <span className="flex items-center gap-2">
                <Search className="h-3.5 w-3.5" />
                <span>Search workspace...</span>
              </span>
              <kbd className="hidden rounded border border-border bg-surface-elevated px-1.5 py-0.5 font-mono text-[10px] sm:inline">
                /
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setCommandPaletteOpen(true)}
              className="hidden sm:inline-flex"
              aria-label="Open command palette"
            >
              <Command className="h-3.5 w-3.5 text-primary" />
              <span className="text-xs">Commands</span>
              <kbd className="ml-1 rounded border border-border bg-surface-elevated px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                ⌘K
              </kbd>
            </Button>

            <Button size="sm" onClick={() => openCreateTaskModal()} data-testid="topbar-new-task">
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">New Task</span>
            </Button>

            <Button
              size="icon"
              variant="outline"
              onClick={toggleTheme}
              aria-label={`Switch to ${workspace.theme === 'dark' ? 'light' : 'dark'} theme`}
              title="Toggle theme (T)"
            >
              {workspace.theme === 'dark' ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </Button>

            {/* Notifications Dropdown */}
            <div className="relative" ref={notifRef}>
              <Button
                size="icon"
                variant="outline"
                onClick={() => setNotifOpen((prev) => !prev)}
                aria-label="Open notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-background" />
                )}
              </Button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl border border-border bg-popover p-3 shadow-2xl">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-semibold text-foreground">
                      Notifications ({unreadCount} unread)
                    </span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        className="text-[11px] font-medium text-primary hover:underline"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-72 space-y-1.5 overflow-y-auto">
                    {notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          markNotificationRead(n.id);
                          if (n.entityType === 'task' && n.entityId) {
                            setActiveTaskId(n.entityId);
                          } else if (n.entityType === 'project' && n.entityId) {
                            navigate(`/projects/${n.entityId}`);
                          }
                          setNotifOpen(false);
                        }}
                        className={cn(
                          'w-full rounded-lg border p-2.5 text-left transition-colors',
                          n.read
                            ? 'border-transparent bg-transparent opacity-70 hover:bg-surface-hover'
                            : 'border-primary/20 bg-primary/5 hover:bg-primary/10'
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-semibold text-foreground">{n.title}</p>
                          {!n.read && <span className="h-1.5 w-1.5 rounded-full bg-primary" />}
                        </div>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">{n.message}</p>
                        <p className="mt-1 text-[10px] text-muted-foreground">
                          {formatRelativeTime(n.createdAt)}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Global Overlays */}
      <CommandPalette />
      <GlobalSearchModal />
      <CreateTaskModal />
      <ProjectModal
        open={createProjectModalOpen}
        onOpenChange={setCreateProjectModalOpen}
      />
      <TaskDetailDrawer />
      <ToastContainer />
    </div>
  );
}
