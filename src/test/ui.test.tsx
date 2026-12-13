import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import App from '@/App';
import { useNexusStore } from '@/store/useNexusStore';

describe('NEXUS UI Integration Workflows', () => {
  beforeEach(async () => {
    await useNexusStore.getState().resetDemoWorkspace();
    window.history.pushState({}, '', '/');
  });

  it('renders auth welcome screen and enters demo workspace', async () => {
    render(<App />);
    const demoBtn = await screen.findByTestId('demo-access-btn');
    expect(demoBtn).toBeInTheDocument();

    fireEvent.click(demoBtn);

    expect(await screen.findByText('Workspace Overview')).toBeInTheDocument();
    expect(screen.getByText('Total Projects')).toBeInTheDocument();
  });

  it('opens Command Palette with Ctrl+K and toggles theme', async () => {
    useNexusStore.getState().signInDemo();
    render(<App />);

    await screen.findByText('Workspace Overview');

    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    expect(await screen.findByLabelText('Command palette search')).toBeInTheDocument();

    const toggleCmd = screen.getByText(/Switch to Light theme/i);
    fireEvent.click(toggleCmd);

    expect(useNexusStore.getState().workspace.theme).toBe('light');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });

  it('navigates to Kanban Board and filters cards by search input', async () => {
    useNexusStore.getState().signInDemo();
    render(<App />);

    await screen.findByText('Workspace Overview');
    fireEvent.click(screen.getByRole('link', { name: 'Kanban Board' }));

    expect(await screen.findByTestId('kanban-col-todo')).toBeInTheDocument();
    expect(screen.getByTestId('kanban-col-in_progress')).toBeInTheDocument();

    const searchInput = screen.getByPlaceholderText('Search board tasks...');
    fireEvent.change(searchInput, { target: { value: 'NX-103' } });

    expect(screen.getByTestId('kanban-card-NX-103')).toBeInTheDocument();
    expect(screen.queryByTestId('kanban-card-EDG-302')).not.toBeInTheDocument();
  });

  it('opens Global Search with / shortcut and finds projects and tasks', async () => {
    useNexusStore.getState().signInDemo();
    render(<App />);

    await screen.findByText('Workspace Overview');
    fireEvent.keyDown(window, { key: '/' });

    const searchBox = await screen.findByLabelText('Global workspace search');
    fireEvent.change(searchBox, { target: { value: 'Prism' } });

    const matches = await screen.findAllByText('Prism Design System');
    expect(matches.length).toBeGreaterThanOrEqual(2); // Sidebar + Search Result modal
  });
});
