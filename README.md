# NEXUS — Project Management Workspace

NEXUS is a local-first, keyboard-driven SaaS project management and team productivity workspace built with React, TypeScript, Tailwind CSS, Zustand, dnd-kit, and Recharts. Designed as a portfolio-grade application for engineering and product teams, NEXUS unifies project planning, issue tracking, drag-and-drop Kanban boards, inline-editable list tables, interactive calendars, global search, command palette navigation, and delivery analytics.

- **Live Deployment (Vercel):** https://nexus-project-management-two.vercel.app
- **Public Repository (GitHub):** https://github.com/flashvenkat/nexus-project-management

---

## Key Features

- **Authentication & Onboarding (Demo Mode):** Welcome screen, one-click demo access, persona sign-in, Zod-validated workspace sign-up, and guided onboarding flow. Clearly marked as a local-first browser session simulator.
- **Executive Dashboard:** KPI summary cards (total projects, open tasks, completed tasks, overdue tasks), 7-day throughput area chart, priority distribution bar chart, project completion bars, upcoming deadlines, and live workspace activity feed.
- **Project Management:** Create, edit, archive/restore, and delete projects with custom color accents, short keys (`NX`, `DS`, `EDG`, `SEC`), start/end timelines, lead assignment, and dedicated project detail views.
- **Rich Task Management:** Full task detail slide-over drawer with inline title/description editing, status/priority/assignee/due-date controls, labels, effort estimates, interactive subtasks checklist, comment threads, task duplication, and deletion with one-click Undo.
- **Drag-and-Drop Kanban Board:** Five-column workflow (`Backlog`, `Todo`, `In Progress`, `In Review`, `Done`) powered by `@dnd-kit`, automatic status updates with Undo toast, column quick-add, and live search/project/priority/assignee filtering.
- **Advanced List View:** Sortable table with inline status, priority, assignee, and due-date editing, multi-select checkboxes, and bulk status/priority/delete actions.
- **Interactive Project Calendar:** Monthly and weekly views showing task deadlines and project kickoff/deadline milestones, date navigation, and click-to-schedule task creation.
- **Command Palette (`Ctrl+K` / `Cmd+K`) & Global Search (`/`):** Keyboard-navigable command runner and cross-entity search across projects, tasks, members, and labels.
- **Team Workspace:** Member directory, availability indicators, role controls, per-member task/activity inspection, and a clearly labelled demo invitation simulator.
- **Workspace Analytics:** Interactive Recharts visualizations for 14-day throughput, task status donut distribution, priority breakdown, project completion percentages, team productivity, and overdue risk triage.
- **Settings, Persistence & Accessibility:** Dark charcoal default + crisp light theme, reduced-motion toggle, notification preferences, JSON export/import backup, and one-click demo workspace reset backed by IndexedDB with `localStorage` fallback.

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend & Build** | React 18, TypeScript 5, Vite 6 |
| **Styling & UI** | Tailwind CSS, Radix UI primitives (`shadcn/ui` architecture), Lucide React |
| **State & Validation** | Zustand, React Hook Form, Zod, `date-fns` |
| **Interactions & Routing** | `@dnd-kit/core`, `@dnd-kit/sortable`, React Router v6 |
| **Charts** | Recharts |
| **Persistence** | IndexedDB (`nexus_workspace_db`) with `localStorage` fallback adapter |
| **Testing** | Vitest, React Testing Library, Playwright |
| **Deployment** | Vercel (`vercel.json` SPA rewrites configured) |

---

## Architecture Overview

```text
nexus-project-management/
├── e2e/                     # Playwright end-to-end tests
├── public/                  # Static SVG favicon & brand assets
├── src/
│   ├── components/
│   │   ├── common/          # BrandLogo, UserAvatar, Badges, ConfirmDialog, ToastContainer, ErrorBoundary
│   │   ├── layout/          # AppShell (responsive sidebar, topbar, shortcuts, notifications)
│   │   ├── modals/          # CommandPalette, GlobalSearchModal, CreateTaskModal, ProjectModal, TaskDetailDrawer
│   │   └── ui/              # Reusable Radix/Tailwind UI primitives (Button, Input, Dialog, Card, Switch, etc.)
│   ├── data/
│   │   └── seed.ts          # Pre-populated 4-project, 24-task workspace seed generator
│   ├── lib/
│   │   ├── storage.ts       # StorageAdapter abstraction (IndexedDB + localStorage sync + JSON export)
│   │   └── utils.ts         # Domain metadata, date helpers, and class merging
│   ├── pages/               # Route views (Auth, Onboarding, Dashboard, Projects, Kanban, List, Calendar, Team, Analytics, Settings)
│   ├── store/
│   │   └── useNexusStore.ts # Centralized Zustand store, undo callbacks, and persistence triggers
│   ├── test/                # Vitest unit & React Testing Library integration tests
│   └── types/
│       └── nexus.ts         # Core TypeScript domain models (User, Workspace, Project, Task, Subtask, Comment, Label, Activity, Notification)
├── vercel.json              # Vercel SPA routing fallback
└── vitest.config.ts         # Vitest + jsdom configuration
```

### Data Layer Separation
All persistence logic is isolated behind `StorageAdapter` in `src/lib/storage.ts`, while business mutations live in `src/store/useNexusStore.ts`. Presentation components stay focused on rendering and dispatching store actions, making it straightforward to swap `localPersistenceAdapter` for a REST or GraphQL API client in a future multi-user backend release.

---

## Installation & Local Development

### Prerequisites
- Node.js 20+ (tested on Node v24.12.0)
- npm 10+

### Setup
```bash
git clone https://github.com/flashvenkat/nexus-project-management.git
cd nexus-project-management
npm install
```

### Run Development Server
```bash
npm run dev
```
Open the URL printed by Vite (typically `http://localhost:5173`).

### Run Type-Check & Production Build
```bash
npm run build
```

### Run Tests
```bash
# Unit and React Testing Library integration tests
npm test

# End-to-end Playwright suite (builds/previews automatically)
npm run test:e2e
```

---

## Testing Results

- **Production Build (`npm run build`):** Passed (`tsc --noEmit && vite build`, exit code `0`).
- **Unit & UI Integration Tests (`npm test`):** `2` test files (`src/test/store.test.ts`, `src/test/ui.test.tsx`), `9/9` tests passed covering store persistence, task/project CRUD, undo callbacks, bulk updates, auth entry, `Ctrl+K` command palette, theme switching, Kanban filtering, and `/` global search.
- **End-to-End Tests (`npx playwright test`):** `1/1` Chromium E2E workflow passed (`0` page errors, `0` console errors) verifying demo login, task creation, browser reload persistence, project creation, Kanban drag-and-drop, calendar, search, analytics, JSON export, theme switching, and mobile navigation.
- **Live Deployment Verification:** Verified `https://nexus-project-management-two.vercel.app` returns HTTP `200` on `/` and nested routes (`/kanban`, `/projects/proj_core`), reloads cleanly with SPA rewrites, and renders the mobile drawer (`390x844`) with zero horizontal overflow or console errors.

---

## Screenshots

| Welcome & Demo Auth | Workspace Dashboard (Dark) |
| --- | --- |
| ![Auth Welcome](docs/screenshots/01-auth-welcome.png) | ![Dashboard Dark](docs/screenshots/02-dashboard.png) |

| Drag-and-Drop Kanban Board | Inline-Editable List View |
| --- | --- |
| ![Kanban Board](docs/screenshots/03-kanban-board.png) | ![List View](docs/screenshots/04-list-view.png) |

| Project Calendar | Workspace Analytics |
| --- | --- |
| ![Calendar](docs/screenshots/05-calendar.png) | ![Analytics](docs/screenshots/06-analytics.png) |

| Command Palette (`Ctrl+K`) | Workspace Dashboard (Light) |
| --- | --- |
| ![Command Palette](docs/screenshots/07-command-palette.png) | ![Dashboard Light](docs/screenshots/08-dashboard-light.png) |

---

## Known Limitations

- **Local-First Persistence Only:** Data is persisted locally in the browser (`IndexedDB` + `localStorage`). Multi-device real-time sync and server-side storage are not included in this release.
- **Demo Authentication:** Sign-in and sign-up flows operate strictly in local demo mode without password hashing, JWT issuance, or remote OAuth verification.
- **Simulated Team Invitations:** Inviting a member in the Team page creates a local team member entry in browser storage and does not send emails.
- **Single-User Browser Context:** Notifications and activity logs reflect actions taken inside the local browser session plus seeded sample history.

---

## Deployment (Vercel)

1. Push this repository (`nexus-project-management`) to GitHub.
2. Import the repository in [Vercel](https://vercel.com/new).
3. Keep the default Vite preset settings:
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. `vercel.json` is pre-configured to rewrite all routes to `/index.html` so direct links such as `/kanban` or `/projects/proj_core` resolve cleanly without 404 errors.

Or deploy directly via the Vercel CLI:
```bash
npx vercel --prod
```

---

## AI Tools Disclosure

In accordance with transparent engineering and hackathon disclosure standards:
- **Google Antigravity (AI Coding Assistant):** Used for architecture scaffolding, TypeScript model/store implementation, UI component authoring, unit/E2E test generation, and README documentation. All generated code, builds, automated tests, and rendered UI screenshots were verified directly in the local toolchain.

---

## License

MIT License — see [LICENSE](./LICENSE).
