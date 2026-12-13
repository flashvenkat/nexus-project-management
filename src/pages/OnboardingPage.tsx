import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowRight, CheckCircle2, FolderPlus, Rocket } from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { PROJECT_COLORS } from '@/lib/utils';
import { useNexusStore } from '@/store/useNexusStore';

const onboardingSchema = z.object({
  workspaceName: z.string().min(2, 'Workspace name is required'),
  workspaceDescription: z.string().min(4, 'Add a short description for your team'),
  starterProjectName: z.string().optional(),
});

type OnboardingValues = z.infer<typeof onboardingSchema>;

export function OnboardingPage() {
  const workspace = useNexusStore((s) => s.workspace);
  const currentUser = useNexusStore((s) =>
    s.users.find((u) => u.id === s.session.currentUserId)
  );
  const completeOnboarding = useNexusStore((s) => s.completeOnboarding);
  const [selectedColor, setSelectedColor] = useState(PROJECT_COLORS[0]);

  const form = useForm<OnboardingValues>({
    resolver: zodResolver(onboardingSchema),
    defaultValues: {
      workspaceName: workspace.name,
      workspaceDescription: workspace.description,
      starterProjectName: 'Q1 Launch Roadmap',
    },
  });

  const onSubmit = (values: OnboardingValues) => {
    completeOnboarding({
      ...values,
      starterProjectColor: selectedColor,
    });
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-6">
      <div className="w-full max-w-xl rounded-2xl border border-border bg-surface p-8 shadow-2xl">
        <div className="flex items-center justify-between">
          <BrandLogo />
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-400">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Step 2 of 2 · Setup
          </span>
        </div>

        <div className="mt-6">
          <h1 className="font-display text-2xl font-bold text-foreground">
            Welcome, {currentUser?.name ?? 'Builder'}
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Confirm your workspace details and optionally launch your first project alongside the
            sample dataset.
          </p>
        </div>

        <form onSubmit={form.handleSubmit(onSubmit)} className="mt-6 space-y-5">
          <div>
            <label htmlFor="onboard-ws-name" className="mb-1.5 block text-xs font-medium">
              Workspace Name
            </label>
            <Input id="onboard-ws-name" {...form.register('workspaceName')} />
            {form.formState.errors.workspaceName && (
              <p className="mt-1 text-xs text-destructive">
                {form.formState.errors.workspaceName.message}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="onboard-ws-desc" className="mb-1.5 block text-xs font-medium">
              Workspace Mission / Description
            </label>
            <Textarea id="onboard-ws-desc" rows={3} {...form.register('workspaceDescription')} />
            {form.formState.errors.workspaceDescription && (
              <p className="mt-1 text-xs text-destructive">
                {form.formState.errors.workspaceDescription.message}
              </p>
            )}
          </div>

          <div className="rounded-xl border border-border bg-surface-elevated/50 p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
              <FolderPlus className="h-4 w-4 text-primary" />
              Optional Starter Project
            </div>
            <Input
              placeholder="e.g., Mobile App v2"
              {...form.register('starterProjectName')}
            />
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Accent Color:</span>
              <div className="flex items-center gap-1.5">
                {PROJECT_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={`Select color ${c}`}
                    onClick={() => setSelectedColor(c)}
                    className={`h-5 w-5 rounded-full transition-transform ${
                      selectedColor === c ? 'scale-110 ring-2 ring-white ring-offset-2 ring-offset-surface' : ''
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
          </div>

          <Button type="submit" size="lg" className="w-full">
            <Rocket className="h-4 w-4" />
            Launch Workspace
            <ArrowRight className="h-4 w-4" />
          </Button>
        </form>
      </div>
    </div>
  );
}
