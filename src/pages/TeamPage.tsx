import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Activity as ActivityIcon, Info, Mail, Shield, UserPlus } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { UserAvatar } from '@/components/common/UserAvatar';
import { formatRelativeTime } from '@/lib/utils';
import { useNexusStore } from '@/store/useNexusStore';
import type { UserRole } from '@/types/nexus';

const inviteSchema = z.object({
  name: z.string().min(2, 'Name is required'),
  email: z.string().email('Enter a valid email'),
  title: z.string().min(2, 'Job title is required'),
  role: z.enum(['admin', 'member', 'viewer']),
});

type InviteValues = z.infer<typeof inviteSchema>;

export function TeamPage() {
  const users = useNexusStore((s) => s.users);
  const tasks = useNexusStore((s) => s.tasks);
  const activities = useNexusStore((s) => s.activities);
  const inviteMemberDemo = useNexusStore((s) => s.inviteMemberDemo);
  const updateMemberRole = useNexusStore((s) => s.updateMemberRole);
  const setActiveTaskId = useNexusStore((s) => s.setActiveTaskId);

  const [inviteOpen, setInviteOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);

  const form = useForm<InviteValues>({
    resolver: zodResolver(inviteSchema),
    defaultValues: {
      name: '',
      email: '',
      title: 'Software Engineer',
      role: 'member',
    },
  });

  const onInvite = (values: InviteValues) => {
    inviteMemberDemo(values);
    form.reset();
    setInviteOpen(false);
  };

  const selectedMember = users.find((u) => u.id === selectedUserId) ?? users[0];
  const memberTasks = tasks.filter((t) => t.assigneeId === selectedMember?.id);
  const memberActivities = activities.filter((a) => a.actorId === selectedMember?.id);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
            Team Workspace
          </h1>
          <p className="text-sm text-muted-foreground">
            {users.length} active workspace collaborators, role assignments, and workload balance.
          </p>
        </div>
        <Button onClick={() => setInviteOpen(true)} data-testid="invite-member-btn">
          <UserPlus className="h-4 w-4" />
          Invite Member (Demo)
        </Button>
      </div>

      {/* Member Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {users.map((member) => {
          const assigned = tasks.filter((t) => t.assigneeId === member.id);
          const openCount = assigned.filter((t) => t.status !== 'done').length;
          const doneCount = assigned.filter((t) => t.status === 'done').length;
          const isSelected = selectedMember?.id === member.id;

          return (
            <Card
              key={member.id}
              onClick={() => setSelectedUserId(member.id)}
              className={`cursor-pointer transition-all hover:border-primary/40 ${
                isSelected ? 'border-primary/60 ring-1 ring-primary/30' : ''
              }`}
            >
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <UserAvatar user={member} size="lg" showStatus />
                    <div className="min-w-0">
                      <h2 className="truncate font-display text-sm font-bold text-foreground">
                        {member.name}
                      </h2>
                      <p className="truncate text-xs text-muted-foreground">{member.title}</p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-md border border-border bg-surface-elevated px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    <Shield className="h-2.5 w-2.5 text-primary" />
                    {member.role}
                  </span>
                </div>

                <p className="mt-3 line-clamp-2 text-xs text-muted-foreground">
                  {member.bio || 'Workspace contributor'}
                </p>

                <div className="mt-3 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <Mail className="h-3 w-3" />
                  <span className="truncate font-mono">{member.email}</span>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs">
                  <span>
                    <strong className="text-foreground">{openCount}</strong>{' '}
                    <span className="text-muted-foreground">open</span>
                  </span>
                  <span>
                    <strong className="text-emerald-400">{doneCount}</strong>{' '}
                    <span className="text-muted-foreground">completed</span>
                  </span>

                  <div onClick={(e) => e.stopPropagation()}>
                    <NativeSelect
                      aria-label={`Role for ${member.name}`}
                      value={member.role}
                      disabled={member.role === 'owner'}
                      onChange={(e) => updateMemberRole(member.id, e.target.value as UserRole)}
                      className="h-7 w-24 text-[11px]"
                    >
                      <option value="owner">Owner</option>
                      <option value="admin">Admin</option>
                      <option value="member">Member</option>
                      <option value="viewer">Viewer</option>
                    </NativeSelect>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Selected Member Profile & Activity */}
      {selectedMember && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>{selectedMember.name} — Assigned Tasks ({memberTasks.length})</CardTitle>
              <CardDescription>Click any task to inspect or reassign</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {memberTasks.length === 0 ? (
                <p className="py-4 text-xs text-muted-foreground">No tasks assigned yet.</p>
              ) : (
                memberTasks.slice(0, 8).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTaskId(t.id)}
                    className="flex w-full items-center justify-between rounded-lg border border-border bg-surface-elevated/40 px-3 py-2 text-left text-xs hover:border-primary/40"
                  >
                    <span className="truncate font-medium text-foreground">
                      <span className="mr-2 font-mono text-muted-foreground">{t.key}</span>
                      {t.title}
                    </span>
                    <span className="ml-2 shrink-0 capitalize text-muted-foreground">
                      {t.status.replace('_', ' ')}
                    </span>
                  </button>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-1.5">
                <ActivityIcon className="h-4 w-4 text-primary" />
                Recent Member Activity
              </CardTitle>
              <CardDescription>Latest logged actions by {selectedMember.name}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {memberActivities.length === 0 ? (
                <p className="py-4 text-xs text-muted-foreground">
                  No recent activity recorded for this member.
                </p>
              ) : (
                memberActivities.slice(0, 6).map((act) => (
                  <div key={act.id} className="rounded-lg border border-border bg-surface-elevated/35 p-3 text-xs">
                    <p className="text-foreground">
                      {act.action} <strong>{act.entityTitle}</strong>
                    </p>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      {formatRelativeTime(act.createdAt)}
                    </p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Demo Invitation Modal */}
      <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Invite Team Member</DialogTitle>
            <DialogDescription>
              Add a collaborator to assign tasks and track team velocity.
            </DialogDescription>
          </DialogHeader>

          <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200/90">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <span>
              <strong>Demo Feature:</strong> Invitations are simulated locally in your browser. No
              real email is dispatched.
            </span>
          </div>

          <form onSubmit={form.handleSubmit(onInvite)} className="mt-3 space-y-3.5">
            <div>
              <label htmlFor="inv-name" className="mb-1 block text-xs font-medium">
                Full Name
              </label>
              <Input id="inv-name" placeholder="Jordan Lee" {...form.register('name')} />
              {form.formState.errors.name && (
                <p className="mt-1 text-xs text-destructive">{form.formState.errors.name.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="inv-email" className="mb-1 block text-xs font-medium">
                Email Address
              </label>
              <Input
                id="inv-email"
                type="email"
                placeholder="jordan@nexus.demo"
                {...form.register('email')}
              />
              {form.formState.errors.email && (
                <p className="mt-1 text-xs text-destructive">{form.formState.errors.email.message}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="inv-title" className="mb-1 block text-xs font-medium">
                  Job Title
                </label>
                <Input id="inv-title" {...form.register('title')} />
              </div>
              <div>
                <label htmlFor="inv-role" className="mb-1 block text-xs font-medium">
                  Role
                </label>
                <NativeSelect id="inv-role" {...form.register('role')}>
                  <option value="admin">Admin</option>
                  <option value="member">Member</option>
                  <option value="viewer">Viewer</option>
                </NativeSelect>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setInviteOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Add Demo Member</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
