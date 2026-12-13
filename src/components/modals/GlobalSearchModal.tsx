import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FolderKanban, ListTodo, Search, Tag, User as UserIcon } from 'lucide-react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { useNexusStore } from '@/store/useNexusStore';

interface SearchResult {
  id: string;
  category: 'Project' | 'Task' | 'Member' | 'Label';
  title: string;
  subtitle: string;
  color?: string;
  onSelect: () => void;
}

export function GlobalSearchModal() {
  const navigate = useNavigate();
  const open = useNexusStore((s) => s.globalSearchOpen);
  const setOpen = useNexusStore((s) => s.setGlobalSearchOpen);
  const setActiveTaskId = useNexusStore((s) => s.setActiveTaskId);

  const projects = useNexusStore((s) => s.projects);
  const tasks = useNexusStore((s) => s.tasks);
  const users = useNexusStore((s) => s.users);
  const labels = useNexusStore((s) => s.labels);

  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIndex(0);
    }
  }, [open]);

  const results = useMemo<SearchResult[]>(() => {
    const q = query.trim().toLowerCase();
    const out: SearchResult[] = [];

    projects
      .filter(
        (p) =>
          !q ||
          p.name.toLowerCase().includes(q) ||
          p.key.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)
      )
      .slice(0, 5)
      .forEach((p) => {
        out.push({
          id: `res-p-${p.id}`,
          category: 'Project',
          title: p.name,
          subtitle: `${p.key} · ${p.status}`,
          color: p.color,
          onSelect: () => navigate(`/projects/${p.id}`),
        });
      });

    tasks
      .filter(
        (t) =>
          !q ||
          t.title.toLowerCase().includes(q) ||
          t.key.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q)
      )
      .slice(0, 8)
      .forEach((t) => {
        out.push({
          id: `res-t-${t.id}`,
          category: 'Task',
          title: `${t.key} · ${t.title}`,
          subtitle: `${t.status.replace('_', ' ')} · ${t.priority} priority`,
          onSelect: () => setActiveTaskId(t.id),
        });
      });

    users
      .filter(
        (u) =>
          !q ||
          u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.title.toLowerCase().includes(q)
      )
      .slice(0, 4)
      .forEach((u) => {
        out.push({
          id: `res-u-${u.id}`,
          category: 'Member',
          title: u.name,
          subtitle: `${u.title} · ${u.role}`,
          color: u.avatarColor,
          onSelect: () => navigate('/team'),
        });
      });

    labels
      .filter((l) => !q || l.name.toLowerCase().includes(q))
      .slice(0, 4)
      .forEach((l) => {
        out.push({
          id: `res-l-${l.id}`,
          category: 'Label',
          title: l.name,
          subtitle: 'Filter tasks by this label in List View',
          color: l.color,
          onSelect: () => navigate(`/tasks?label=${l.id}`),
        });
      });

    return out;
  }, [query, projects, tasks, users, labels, navigate, setActiveTaskId]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  const handleSelect = (item: SearchResult) => {
    setOpen(false);
    item.onSelect();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (results.length > 0 ? (prev + 1) % results.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) =>
        results.length > 0 ? (prev - 1 + results.length) % results.length : 0
      );
    } else if (e.key === 'Enter' && results[selectedIndex]) {
      e.preventDefault();
      handleSelect(results[selectedIndex]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent hideClose className="max-w-2xl overflow-hidden p-0">
        <div className="flex items-center border-b border-border px-4 py-3.5">
          <Search className="mr-3 h-4 w-4 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search projects, tasks, team members, or labels..."
            autoFocus
            aria-label="Global workspace search"
            className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="mr-2 text-xs text-muted-foreground hover:text-foreground"
            >
              Clear
            </button>
          )}
          <kbd className="rounded border border-border bg-surface-elevated px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
            ESC
          </kbd>
        </div>

        <div className="max-h-96 overflow-y-auto p-2">
          {results.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Search className="h-8 w-8 text-muted-foreground/50" />
              <p className="mt-3 text-sm font-medium text-foreground">No results found</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Try searching by task key (e.g., NX-103), project name, member, or label.
              </p>
            </div>
          ) : (
            results.map((item, idx) => {
              const Icon =
                item.category === 'Project'
                  ? FolderKanban
                  : item.category === 'Task'
                    ? ListTodo
                    : item.category === 'Member'
                      ? UserIcon
                      : Tag;
              const active = idx === selectedIndex;

              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onClick={() => handleSelect(item)}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left transition-colors ${
                    active ? 'bg-primary/15' : 'hover:bg-surface-hover'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-border bg-surface-elevated"
                      style={item.color ? { color: item.color } : undefined}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">{item.title}</p>
                      <p className="truncate text-xs text-muted-foreground">{item.subtitle}</p>
                    </div>
                  </div>
                  <span className="ml-3 shrink-0 rounded border border-border bg-surface-elevated px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                    {item.category}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
