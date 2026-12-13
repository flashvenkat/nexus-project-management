import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  ArrowRight,
  CheckCircle2,
  Command,
  Layers,
  ShieldAlert,
  Sparkles,
  Zap,
} from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useNexusStore } from '@/store/useNexusStore';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
});

const signUpSchema = z.object({
  name: z.string().min(2, 'Full name must be at least 2 characters'),
  email: z.string().email('Enter a valid email address'),
  title: z.string().min(2, 'Role or job title is required'),
  workspaceName: z.string().min(2, 'Workspace name must be at least 2 characters'),
});

type LoginValues = z.infer<typeof loginSchema>;
type SignUpValues = z.infer<typeof signUpSchema>;

export function AuthPage() {
  const [mode, setMode] = useState<'welcome' | 'login' | 'signup'>('welcome');
  const [authError, setAuthError] = useState<string | null>(null);

  const users = useNexusStore((s) => s.users);
  const signInDemo = useNexusStore((s) => s.signInDemo);
  const loginWithEmail = useNexusStore((s) => s.loginWithEmail);
  const signUpUser = useNexusStore((s) => s.signUpUser);

  const loginForm = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: 'maya.lin@nexus.demo' },
  });

  const signUpForm = useForm<SignUpValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      name: '',
      email: '',
      title: 'Engineering Lead',
      workspaceName: 'Orion Labs',
    },
  });

  const handleLogin = (values: LoginValues) => {
    setAuthError(null);
    const res = loginWithEmail(values.email);
    if (!res.ok && res.error) {
      setAuthError(res.error);
    }
  };

  const handleSignUp = (values: SignUpValues) => {
    setAuthError(null);
    signUpUser(values);
  };

  return (
    <div className="relative flex min-h-screen flex-col bg-background text-foreground lg:flex-row">
      {/* Left Brand Showcase */}
      <div className="relative flex flex-col justify-between overflow-hidden border-b border-border bg-surface p-6 lg:w-[48%] lg:border-b-0 lg:border-r lg:p-10">
        <div
          className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 rounded-full bg-primary/15 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 right-0 h-80 w-80 rounded-full bg-cyan-500/10 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative z-10">
          <BrandLogo size="lg" />
          <div className="mt-6 max-w-lg">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
              <Sparkles className="h-3.5 w-3.5" />
              Local-First SaaS Workspace
            </div>
            <h1 className="mt-5 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Ship high-velocity software with clarity and precision.
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground sm:text-base">
              NEXUS unifies issue tracking, drag-and-drop Kanban boards, structured list views,
              project calendars, and team analytics inside a keyboard-first workspace.
            </p>
          </div>

          <div className="mt-7 grid gap-3.5 sm:grid-cols-2">
            {[
              {
                icon: Command,
                title: 'Keyboard-Driven',
                desc: 'Ctrl+K command palette, instant search, and zero-latency views.',
              },
              {
                icon: Layers,
                title: 'Multi-View Planning',
                desc: 'Switch effortlessly between Kanban, inline-editable Table, and Calendar.',
              },
              {
                icon: Zap,
                title: 'Persistent Local Engine',
                desc: 'IndexedDB + localStorage sync with JSON backup and undo support.',
              },
              {
                icon: CheckCircle2,
                title: 'Actionable Analytics',
                desc: 'Track velocity, priority balance, overdue risk, and project progress.',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-xl border border-border bg-surface-elevated/50 p-4"
              >
                <item.icon className="h-4 w-4 text-primary" />
                <h3 className="mt-2.5 text-sm font-semibold text-foreground">{item.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 mt-8 flex items-start gap-2.5 rounded-xl border border-amber-500/25 bg-amber-500/10 p-3.5 text-xs text-amber-200/90">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <div>
            <span className="font-semibold text-amber-300">Demo Authentication Notice:</span> This
            local-first portfolio edition simulates workspace sessions locally in your browser
            (IndexedDB / localStorage) and does not transmit credentials to a remote auth server.
          </div>
        </div>
      </div>

      {/* Right Interactive Auth Panel */}
      <div className="flex flex-1 items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-6">
          <div className="flex items-center gap-1 rounded-xl border border-border bg-surface p-1">
            {(['welcome', 'login', 'signup'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => {
                  setMode(tab);
                  setAuthError(null);
                }}
                className={`flex-1 rounded-lg px-3 py-2 text-xs font-medium capitalize transition-colors ${
                  mode === tab
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {tab === 'welcome' ? 'Quick Demo' : tab === 'login' ? 'Sign In' : 'Create Workspace'}
              </button>
            ))}
          </div>

          {mode === 'welcome' && (
            <div className="rounded-2xl border border-border bg-surface p-6 shadow-xl">
              <h2 className="font-display text-xl font-bold text-foreground">
                Explore the Pre-Populated Workspace
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Launch straight into <strong className="text-foreground">Apex Product Studio</strong>{' '}
                with 4 active projects, 24 realistic tasks, Kanban board, calendar milestones, and
                live charts.
              </p>

              <div className="mt-5 space-y-2.5 rounded-xl border border-border bg-surface-elevated/60 p-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Demo Account</span>
                  <span className="font-medium text-foreground">Maya Lin (Owner)</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Email</span>
                  <span className="font-mono text-foreground">maya.lin@nexus.demo</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Persistence</span>
                  <span className="text-emerald-400">IndexedDB + localStorage</span>
                </div>
              </div>

              <Button
                size="lg"
                className="mt-6 w-full"
                onClick={signInDemo}
                data-testid="demo-access-btn"
              >
                Enter Demo Workspace
                <ArrowRight className="h-4 w-4" />
              </Button>

              <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
                <button
                  type="button"
                  onClick={() => setMode('signup')}
                  className="hover:text-foreground hover:underline"
                >
                  Create custom workspace →
                </button>
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className="hover:text-foreground hover:underline"
                >
                  Sign in as another member
                </button>
              </div>
            </div>
          )}

          {mode === 'login' && (
            <form
              onSubmit={loginForm.handleSubmit(handleLogin)}
              className="rounded-2xl border border-border bg-surface p-6 shadow-xl space-y-4"
            >
              <div>
                <h2 className="font-display text-xl font-bold text-foreground">
                  Sign in (Local Demo Mode)
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Switch between local workspace personas or enter a registered demo email.
                </p>
              </div>

              <div>
                <label htmlFor="login-email" className="mb-1.5 block text-xs font-medium text-foreground">
                  Work Email
                </label>
                <Input
                  id="login-email"
                  type="email"
                  placeholder="maya.lin@nexus.demo"
                  {...loginForm.register('email')}
                />
                {loginForm.formState.errors.email && (
                  <p className="mt-1 text-xs text-destructive">
                    {loginForm.formState.errors.email.message}
                  </p>
                )}
              </div>

              <div>
                <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                  Quick-fill Demo Personas
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {users.slice(0, 4).map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => loginForm.setValue('email', u.email)}
                      className="rounded-md border border-border bg-surface-elevated px-2.5 py-1 text-[11px] text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                    >
                      {u.name}
                    </button>
                  ))}
                </div>
              </div>

              {authError && (
                <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive">
                  {authError}
                </div>
              )}

              <Button type="submit" className="w-full" size="lg">
                Continue to Workspace
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>
          )}

          {mode === 'signup' && (
            <form
              onSubmit={signUpForm.handleSubmit(handleSignUp)}
              className="rounded-2xl border border-border bg-surface p-6 shadow-xl space-y-4"
            >
              <div>
                <h2 className="font-display text-xl font-bold text-foreground">
                  Create Your Workspace
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Set up your local profile and customize your workspace during onboarding.
                </p>
              </div>

              <div className="grid gap-3">
                <div>
                  <label htmlFor="signup-name" className="mb-1 block text-xs font-medium">
                    Full Name
                  </label>
                  <Input
                    id="signup-name"
                    placeholder="Alex Rivera"
                    {...signUpForm.register('name')}
                  />
                  {signUpForm.formState.errors.name && (
                    <p className="mt-1 text-xs text-destructive">
                      {signUpForm.formState.errors.name.message}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="signup-email" className="mb-1 block text-xs font-medium">
                    Work Email
                  </label>
                  <Input
                    id="signup-email"
                    type="email"
                    placeholder="alex@orion.dev"
                    {...signUpForm.register('email')}
                  />
                  {signUpForm.formState.errors.email && (
                    <p className="mt-1 text-xs text-destructive">
                      {signUpForm.formState.errors.email.message}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="signup-title" className="mb-1 block text-xs font-medium">
                    Role / Title
                  </label>
                  <Input
                    id="signup-title"
                    placeholder="Staff Product Engineer"
                    {...signUpForm.register('title')}
                  />
                  {signUpForm.formState.errors.title && (
                    <p className="mt-1 text-xs text-destructive">
                      {signUpForm.formState.errors.title.message}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="signup-ws" className="mb-1 block text-xs font-medium">
                    Workspace Name
                  </label>
                  <Input
                    id="signup-ws"
                    placeholder="Orion Labs"
                    {...signUpForm.register('workspaceName')}
                  />
                  {signUpForm.formState.errors.workspaceName && (
                    <p className="mt-1 text-xs text-destructive">
                      {signUpForm.formState.errors.workspaceName.message}
                    </p>
                  )}
                </div>
              </div>

              <Button type="submit" className="w-full" size="lg">
                Create & Continue to Onboarding
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
