import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { WorkspaceLoadingSkeleton } from '@/components/common/LoadingSkeleton';
import { AuthPage } from '@/pages/AuthPage';
import { OnboardingPage } from '@/pages/OnboardingPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { ProjectsPage } from '@/pages/ProjectsPage';
import { ProjectDetailPage } from '@/pages/ProjectDetailPage';
import { KanbanPage } from '@/pages/KanbanPage';
import { ListViewPage } from '@/pages/ListViewPage';
import { CalendarPage } from '@/pages/CalendarPage';
import { TeamPage } from '@/pages/TeamPage';
import { AnalyticsPage } from '@/pages/AnalyticsPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { useNexusStore } from '@/store/useNexusStore';

export function AppRoutes() {
  const hydrated = useNexusStore((s) => s.hydrated);
  const session = useNexusStore((s) => s.session);
  const theme = useNexusStore((s) => s.workspace.theme);
  const reducedMotion = useNexusStore((s) => s.workspace.reducedMotion);
  const hydrate = useNexusStore((s) => s.hydrate);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  useEffect(() => {
    const root = document.documentElement;
    if (reducedMotion) {
      root.classList.add('reduce-motion');
    } else {
      root.classList.remove('reduce-motion');
    }
  }, [reducedMotion]);

  if (!hydrated) {
    return <WorkspaceLoadingSkeleton />;
  }

  if (!session.isAuthenticated) {
    return <AuthPage />;
  }

  if (!session.onboarded) {
    return <OnboardingPage />;
  }

  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/projects" element={<ProjectsPage />} />
        <Route path="/projects/:projectId" element={<ProjectDetailPage />} />
        <Route path="/kanban" element={<KanbanPage />} />
        <Route path="/tasks" element={<ListViewPage />} />
        <Route path="/calendar" element={<CalendarPage />} />
        <Route path="/team" element={<TeamPage />} />
        <Route path="/analytics" element={<AnalyticsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </ErrorBoundary>
  );
}
