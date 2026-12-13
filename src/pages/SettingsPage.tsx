import { useRef, useState } from 'react';
import {
  Bell,
  Database,
  Download,
  Keyboard,
  Moon,
  Palette,
  RotateCcw,
  Save,
  Sun,
  Upload,
  User as UserIcon,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { NativeSelect } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { useNexusStore } from '@/store/useNexusStore';
import type { User } from '@/types/nexus';

export function SettingsPage() {
  const workspace = useNexusStore((s) => s.workspace);
  const currentUser = useNexusStore((s) =>
    s.users.find((u) => u.id === s.session.currentUserId) ?? s.users[0]
  );

  const updateProfile = useNexusStore((s) => s.updateProfile);
  const updateWorkspace = useNexusStore((s) => s.updateWorkspace);
  const setTheme = useNexusStore((s) => s.setTheme);
  const toggleReducedMotion = useNexusStore((s) => s.toggleReducedMotion);
  const updateNotificationPreferences = useNexusStore((s) => s.updateNotificationPreferences);
  const exportWorkspaceJson = useNexusStore((s) => s.exportWorkspaceJson);
  const importWorkspaceJson = useNexusStore((s) => s.importWorkspaceJson);
  const resetDemoWorkspace = useNexusStore((s) => s.resetDemoWorkspace);
  const addToast = useNexusStore((s) => s.addToast);

  const [name, setName] = useState(currentUser.name);
  const [title, setTitle] = useState(currentUser.title);
  const [bio, setBio] = useState(currentUser.bio ?? '');
  const [status, setStatus] = useState<User['status']>(currentUser.status);

  const [wsName, setWsName] = useState(workspace.name);
  const [wsDesc, setWsDesc] = useState(workspace.description);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) return;
    updateProfile({ name: name.trim(), title: title.trim(), bio: bio.trim(), status });
  };

  const handleSaveWorkspace = (e: React.FormEvent) => {
    e.preventDefault();
    if (wsName.trim().length < 2) return;
    updateWorkspace({ name: wsName.trim(), description: wsDesc.trim() });
  };

  const handleExportJson = () => {
    const json = exportWorkspaceJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `nexus-workspace-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    addToast({
      title: 'Workspace exported',
      description: 'Downloaded full JSON snapshot.',
      variant: 'success',
    });
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = importWorkspaceJson(text);
    if (!res.ok) {
      addToast({
        title: 'Import failed',
        description: res.error,
        variant: 'destructive',
      });
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
          Settings
        </h1>
        <p className="text-sm text-muted-foreground">
          Configure your profile, workspace preferences, appearance, notifications, and local data.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Profile Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserIcon className="h-4 w-4 text-primary" />
              Profile Settings
            </CardTitle>
            <CardDescription>Personalize how teammates see you across tasks</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveProfile} className="space-y-3.5">
              <div>
                <label htmlFor="prof-name" className="mb-1 block text-xs font-medium">
                  Full Name
                </label>
                <Input id="prof-name" value={name} onChange={(e) => setName(e.target.value)} />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="prof-title" className="mb-1 block text-xs font-medium">
                    Job Title
                  </label>
                  <Input id="prof-title" value={title} onChange={(e) => setTitle(e.target.value)} />
                </div>
                <div>
                  <label htmlFor="prof-status" className="mb-1 block text-xs font-medium">
                    Availability
                  </label>
                  <NativeSelect
                    id="prof-status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as User['status'])}
                  >
                    <option value="online">Online</option>
                    <option value="busy">Busy</option>
                    <option value="offline">Offline</option>
                  </NativeSelect>
                </div>
              </div>

              <div>
                <label htmlFor="prof-bio" className="mb-1 block text-xs font-medium">
                  Bio
                </label>
                <Textarea
                  id="prof-bio"
                  rows={2}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                />
              </div>

              <Button type="submit" size="sm">
                <Save className="h-3.5 w-3.5" />
                Save Profile
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Workspace Settings */}
        <Card>
          <CardHeader>
            <CardTitle>Workspace Settings</CardTitle>
            <CardDescription>Identity and description for {workspace.name}</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveWorkspace} className="space-y-3.5">
              <div>
                <label htmlFor="ws-name" className="mb-1 block text-xs font-medium">
                  Workspace Name
                </label>
                <Input id="ws-name" value={wsName} onChange={(e) => setWsName(e.target.value)} />
              </div>
              <div>
                <label htmlFor="ws-desc" className="mb-1 block text-xs font-medium">
                  Description
                </label>
                <Textarea
                  id="ws-desc"
                  rows={4}
                  value={wsDesc}
                  onChange={(e) => setWsDesc(e.target.value)}
                />
              </div>
              <Button type="submit" size="sm">
                <Save className="h-3.5 w-3.5" />
                Save Workspace
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Appearance Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Palette className="h-4 w-4 text-primary" />
              Appearance & Accessibility
            </CardTitle>
            <CardDescription>Theme mode and motion preferences</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <span className="mb-2 block text-xs font-medium">Interface Theme</span>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setTheme('dark')}
                  className={`flex items-center gap-2.5 rounded-xl border p-3 text-left text-xs font-medium transition-colors ${
                    workspace.theme === 'dark'
                      ? 'border-primary bg-primary/10 text-foreground'
                      : 'border-border bg-surface-elevated/40 text-muted-foreground'
                  }`}
                >
                  <Moon className="h-4 w-4 text-primary" />
                  <div>
                    <p className="font-semibold">Dark Charcoal</p>
                    <p className="text-[11px] text-muted-foreground">Default SaaS theme</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setTheme('light')}
                  className={`flex items-center gap-2.5 rounded-xl border p-3 text-left text-xs font-medium transition-colors ${
                    workspace.theme === 'light'
                      ? 'border-primary bg-primary/10 text-foreground'
                      : 'border-border bg-surface-elevated/40 text-muted-foreground'
                  }`}
                >
                  <Sun className="h-4 w-4 text-amber-400" />
                  <div>
                    <p className="font-semibold">Crisp Light</p>
                    <p className="text-[11px] text-muted-foreground">High-daylight contrast</p>
                  </div>
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-border bg-surface-elevated/35 p-3">
              <div>
                <p className="text-xs font-semibold text-foreground">Reduced Motion</p>
                <p className="text-[11px] text-muted-foreground">
                  Minimize slide and fade transitions
                </p>
              </div>
              <Switch
                checked={workspace.reducedMotion}
                onCheckedChange={toggleReducedMotion}
                aria-label="Toggle reduced motion"
              />
            </div>
          </CardContent>
        </Card>

        {/* Notification Preferences */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-primary" />
              Notification Preferences
            </CardTitle>
            <CardDescription>Choose which workspace alerts appear</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              {
                key: 'taskAssigned' as const,
                title: 'Task assignments',
                desc: 'Notify when a task is assigned to you',
              },
              {
                key: 'taskMentioned' as const,
                title: 'Comment mentions',
                desc: 'Notify when someone comments on your tracked tasks',
              },
              {
                key: 'dueSoon' as const,
                title: 'Upcoming deadlines',
                desc: 'Highlight tasks approaching their target date',
              },
              {
                key: 'projectUpdates' as const,
                title: 'Project milestones',
                desc: 'Notify on project status or archive updates',
              },
            ].map((item) => (
              <div
                key={item.key}
                className="flex items-center justify-between rounded-xl border border-border bg-surface-elevated/35 p-3"
              >
                <div>
                  <p className="text-xs font-semibold text-foreground">{item.title}</p>
                  <p className="text-[11px] text-muted-foreground">{item.desc}</p>
                </div>
                <Switch
                  checked={workspace.notificationPreferences[item.key]}
                  onCheckedChange={(checked) =>
                    updateNotificationPreferences({ [item.key]: checked })
                  }
                  aria-label={item.title}
                />
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Data Management */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="h-4 w-4 text-primary" />
              Data Management & Backup
            </CardTitle>
            <CardDescription>
              Export local IndexedDB/localStorage data, restore a JSON backup, or reset demo state.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap gap-2.5">
              <Button variant="outline" size="sm" onClick={handleExportJson} data-testid="export-json-btn">
                <Download className="h-4 w-4" />
                Export JSON
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="h-4 w-4" />
                Import JSON
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                onChange={handleImportFile}
                className="hidden"
              />

              <Button
                variant="destructive"
                size="sm"
                onClick={() => setResetConfirmOpen(true)}
                data-testid="reset-demo-btn"
              >
                <RotateCcw className="h-4 w-4" />
                Reset Demo Workspace
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Keyboard Shortcuts Reference */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Keyboard className="h-4 w-4 text-primary" />
              Keyboard Shortcuts
            </CardTitle>
            <CardDescription>Navigate NEXUS without touching your mouse</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {[
                ['Ctrl / Cmd + K', 'Command Palette'],
                ['/', 'Global Search'],
                ['C', 'Create New Task'],
                ['T', 'Toggle Dark / Light'],
                ['G then D', 'Go to Dashboard'],
                ['G then K', 'Go to Kanban'],
                ['G then L', 'Go to List View'],
                ['G then C', 'Go to Calendar'],
              ].map(([key, desc]) => (
                <div
                  key={key}
                  className="flex items-center justify-between rounded-lg border border-border bg-surface-elevated/35 px-3 py-2"
                >
                  <span className="text-muted-foreground">{desc}</span>
                  <kbd className="rounded border border-border bg-surface px-1.5 py-0.5 font-mono text-[10px] text-foreground">
                    {key}
                  </kbd>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <ConfirmDialog
        open={resetConfirmOpen}
        onOpenChange={setResetConfirmOpen}
        title="Reset Demo Workspace?"
        description="This restores the original 4 projects, 24 sample tasks, and team data, overwriting local edits."
        confirmLabel="Reset Workspace"
        onConfirm={() => {
          void resetDemoWorkspace();
        }}
      />
    </div>
  );
}
