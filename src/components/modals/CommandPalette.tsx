import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Calendar,
  Command,
  FolderKanban,
  FolderPlus,
  Kanban,
  LayoutDashboard,
  ListTodo,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
  Users,
} from 'lucide-react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { useNexusStore } from '@/store/useNexusStore';

interface CommandAction {
  id: string;
  label: string;
  group: 'Actions' | 'Navigation' | 'Projects' | 'Tasks';
  keywords: string;
  shortcut?: string;
  icon: React.ComponentType<{ className?: string }>;
  run: () => void;
}

export function CommandPalette() {
  const navigate = useNavigate();
  const open = useNexusStore((s) => s.commandPaletteOpen);
  const setOpen = useNexusStore((s) => s.setCommandPaletteOpen);
  const openCreateTaskModal = useNexusStore((s) => s.openCreateTaskModal);
  const setCreateProjectModalOpen = useNexusStore((s) => s.setCreateProjectModalOpen);
  const setGlobalSearchOpen = useNexusStore((s) => s.setGlobalSearchOpen);
  const setActiveTaskId = useNexusStore((s) => s.setActiveTaskId);
  const toggleTheme = useNexusStore((s) => s.toggleTheme);
  const theme = useNexusStore((s) => s.workspace.theme);
  const allProjects = useNexusStore((s) => s.projects);
  const projects = useMemo(() => allProjects.filter((p) => !p.archived), [allProjects]);
  const tasks = useNexusStore((s) => s.tasks);

  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIndex(0);
    }
  }, [open]);

  const commands = useMemo<CommandAction[]>(() => {
    const base: CommandAction[] = [
      {
        id: 'act-create-task',
        label: 'Create new task',
        group: 'Actions',
        keywords: 'new task issue add create',
        shortcut: 'C',
        icon: Plus,
        run: () => openCreateTaskModal(),
      },
      {
        id: 'act-create-project',
        label: 'Create new project',
        group: 'Actions',
        keywords: 'new project add create',
        icon: FolderPlus,
        run: () => setCreateProjectModalOpen(true),
      },
      {
        id: 'act-global-search',
        label: 'Open Global Search',
        group: 'Actions',
        keywords: 'find search projects tasks members labels',
        shortcut: '/',
        icon: Search,
        run: () => setGlobalSearchOpen(true),
      },
      {
        id: 'act-toggle-theme',
        label: `Switch to ${theme === 'dark' ? 'Light' : 'Dark'} theme`,
        group: 'Actions',
        keywords: 'theme dark light mode appearance',
        shortcut: 'T',
        icon: theme === 'dark' ? Sun : Moon,
        run: () => toggleTheme(),
      },
      {
        id: 'nav-dashboard',
        label: 'Go to Dashboard',
        group: 'Navigation',
        keywords: 'home overview dashboard metrics',
        shortcut: 'G D',
        icon: LayoutDashboard,
        run: () => navigate('/'),
      },
      {
        id: 'nav-projects',
        label: 'Go to Projects',
        group: 'Navigation',
        keywords: 'projects list portfolio',
        shortcut: 'G P',
        icon: FolderKanban,
        run: () => navigate('/projects'),
      },
      {
        id: 'nav-kanban',
        label: 'Go to Kanban Board',
        group: 'Navigation',
        keywords: 'kanban board columns drag drop',
        shortcut: 'G K',
        icon: Kanban,
        run: () => navigate('/kanban'),
      },
      {
        id: 'nav-list',
        label: 'Go to List View',
        group: 'Navigation',
        keywords: 'list table tasks filter sort',
        shortcut: 'G L',
        icon: ListTodo,
        run: () => navigate('/tasks'),
      },
      {
        id: 'nav-calendar',
        label: 'Go to Calendar',
        group: 'Navigation',
        keywords: 'calendar schedule dates deadlines',
        shortcut: 'G C',
        icon: Calendar,
        run: () => navigate('/calendar'),
      },
      {
        id: 'nav-team',
        label: 'Go to Team Workspace',
        group: 'Navigation',
        keywords: 'team members roles invite',
        icon: Users,
        run: () => navigate('/team'),
      },
      {
        id: 'nav-analytics',
        label: 'Go to Analytics',
        group: 'Navigation',
        keywords: 'analytics charts velocity metrics',
        shortcut: 'G A',
        icon: BarChart3,
        run: () => navigate('/analytics'),
      },
      {
        id: 'nav-settings',
        label: 'Go to Settings',
        group: 'Navigation',
        keywords: 'settings profile export reset theme',
        shortcut: 'G S',
        icon: Settings,
        run: () => navigate('/settings'),
      },
    ];

    const projectActions: CommandAction[] = projects.map((p) => ({
      id: `proj-${p.id}`,
      label: `Open Project: ${p.name}`,
      group: 'Projects',
      keywords: `${p.key} ${p.name}`,
      icon: FolderKanban,
      run: () => navigate(`/projects/${p.id}`),
    }));

    const taskActions: CommandAction[] = tasks.slice(0, 20).map((t) => ({
      id: `task-${t.id}`,
      label: `${t.key} · ${t.title}`,
      group: 'Tasks',
      keywords: `${t.key} ${t.title}`,
      icon: ListTodo,
      run: () => setActiveTaskId(t.id),
    }));

    return [...base, ...projectActions, ...taskActions];
  }, [
    navigate,
    openCreateTaskModal,
    setCreateProjectModalOpen,
    setGlobalSearchOpen,
    setActiveTaskId,
    toggleTheme,
    theme,
    projects,
    tasks,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands.slice(0, 14);
    return commands
      .filter(
        (c) =>
          c.label.toLowerCase().includes(q) || c.keywords.toLowerCase().includes(q)
      )
      .slice(0, 14);
  }, [commands, query]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  const execute = (action: CommandAction) => {
    setOpen(false);
    action.run();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (filtered.length > 0 ? (prev + 1) % filtered.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) =>
        filtered.length > 0 ? (prev - 1 + filtered.length) % filtered.length : 0
      );
    } else if (e.key === 'Enter' && filtered[selectedIndex]) {
      e.preventDefault();
      execute(filtered[selectedIndex]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent hideClose className="max-w-xl overflow-hidden p-0">
        <div className="flex items-center border-b border-border px-4 py-3">
          <Command className="mr-3 h-4 w-4 text-primary" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a command, page, project, or task key..."
            autoFocus
            aria-label="Command palette search"
            className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
          <kbd className="rounded border border-border bg-surface-elevated px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
            ESC
          </kbd>
        </div>

        <div className="max-h-80 overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-xs text-muted-foreground">
              No matching commands for "{query}"
            </div>
          ) : (
            filtered.map((item, idx) => {
              const Icon = item.icon;
              const active = idx === selectedIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onClick={() => execute(item)}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                    active
                      ? 'bg-primary/15 text-foreground'
                      : 'text-muted-foreground hover:bg-surface-hover'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-primary' : ''}`} />
                    <span className="truncate">{item.label}</span>
                  </span>
                  <span className="ml-3 flex shrink-0 items-center gap-2">
                    <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                      {item.group}
                    </span>
                    {item.shortcut && (
                      <kbd className="rounded border border-border bg-surface-elevated px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                        {item.shortcut}
                      </kbd>
                    )}
                  </span>
                </button>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between border-t border-border bg-surface-elevated/40 px-4 py-2 text-[11px] text-muted-foreground">
          <span>↑↓ Navigate · ↵ Run · ESC Close</span>
          <span className="font-mono">Ctrl+K / Cmd+K</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
