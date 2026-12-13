import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';

const screenshotsDir = path.resolve(process.cwd(), 'docs', 'screenshots');

test.describe('NEXUS End-to-End Critical Workflows', () => {
  test('full SaaS user journey: auth, dashboard, projects, tasks, kanban, calendar, search, palette, analytics, settings, persistence & screenshots', async ({
    page,
  }) => {
    fs.mkdirSync(screenshotsDir, { recursive: true });

    const pageErrors: string[] = [];
    const consoleErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });

    await page.goto('/');
    await expect(page.getByTestId('demo-access-btn')).toBeVisible();
    await page.screenshot({ path: path.join(screenshotsDir, '01-auth-welcome.png') });

    // 1. Demo Auth -> Dashboard
    await page.getByTestId('demo-access-btn').click();
    await expect(page.getByRole('heading', { name: 'Workspace Overview' })).toBeVisible();
    await page.waitForTimeout(400); // allow Recharts animation to settle
    await page.screenshot({ path: path.join(screenshotsDir, '02-dashboard.png') });

    // 2. Create Task from Topbar and verify persistence across browser refresh
    await page.getByTestId('topbar-new-task').click();
    await page.getByLabel('Title').fill('Verify E2E IndexedDB Sync');
    await page.getByRole('button', { name: 'Create Task' }).click();

    await page.getByRole('link', { name: 'List View' }).click();
    await expect(page.getByRole('button', { name: 'Verify E2E IndexedDB Sync' })).toBeVisible();
    await page.screenshot({ path: path.join(screenshotsDir, '04-list-view.png') });

    await page.reload();
    await expect(page.getByRole('button', { name: 'Verify E2E IndexedDB Sync' })).toBeVisible();

    // 3. Projects CRUD
    await page.getByRole('link', { name: 'Projects' }).click();
    await page.getByTestId('create-project-btn').click();
    await page.getByLabel('Project Name').fill('Quantum Billing');
    await page.getByLabel('Key').fill('QBL');
    await page.getByLabel('Description').fill('Automated usage metering and invoice generation.');
    await page.getByRole('button', { name: 'Create Project' }).click();
    await expect(page.getByRole('heading', { name: 'Quantum Billing' })).toBeVisible();

    // 4. Kanban Board + Drag & Drop
    await page.getByRole('link', { name: 'Kanban Board' }).click();
    await expect(page.getByTestId('kanban-col-backlog')).toBeVisible();
    await expect(page.getByTestId('kanban-col-done')).toBeVisible();

    const card = page.getByTestId('kanban-card-NX-105');
    const inProgressCol = page.getByTestId('kanban-col-in_progress');
    const cardBox = await card.boundingBox();
    const colBox = await inProgressCol.boundingBox();
    if (cardBox && colBox) {
      await page.mouse.move(cardBox.x + cardBox.width / 2, cardBox.y + cardBox.height / 2);
      await page.mouse.down();
      await page.mouse.move(colBox.x + colBox.width / 2, colBox.y + 160, { steps: 12 });
      await page.mouse.up();
    }
    await expect(inProgressCol.getByTestId('kanban-card-NX-105')).toBeVisible();
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(screenshotsDir, '03-kanban-board.png') });

    // 5. Calendar
    await page.getByRole('link', { name: 'Calendar' }).click();
    await expect(page.getByRole('heading', { name: 'Project Calendar' })).toBeVisible();
    await page.screenshot({ path: path.join(screenshotsDir, '05-calendar.png') });

    // 6. Global Search & Command Palette
    await page.keyboard.press('/');
    const globalSearch = page.getByLabel('Global workspace search');
    await expect(globalSearch).toBeVisible();
    await globalSearch.fill('Prism');
    await expect(page.getByRole('dialog').getByText('Prism Design System')).toBeVisible();
    await page.keyboard.press('Escape');

    await page.keyboard.press('Control+k');
    await expect(page.getByLabel('Command palette search')).toBeVisible();
    await page.screenshot({ path: path.join(screenshotsDir, '07-command-palette.png') });
    await page.keyboard.press('Escape');

    // 7. Team & Analytics
    await page.getByRole('link', { name: 'Team' }).click();
    await expect(page.getByRole('heading', { name: 'Team Workspace' })).toBeVisible();

    await page.getByRole('link', { name: 'Analytics' }).click();
    await expect(page.getByRole('heading', { name: 'Workspace Analytics' })).toBeVisible();
    await page.waitForTimeout(450);
    await page.screenshot({ path: path.join(screenshotsDir, '06-analytics.png') });

    // 8. Settings: JSON Export + Theme Toggle
    await page.getByRole('link', { name: 'Settings' }).click();
    const downloadPromise = page.waitForEvent('download');
    await page.getByTestId('export-json-btn').click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toContain('nexus-workspace-backup-');

    await page.getByRole('button', { name: /Crisp Light/i }).click();
    await expect(page.locator('html')).not.toHaveClass(/dark/);
    await page.getByRole('link', { name: 'Dashboard' }).click();
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(screenshotsDir, '08-dashboard-light.png') });

    // Restore dark mode
    await page.keyboard.press('t');
    await expect(page.locator('html')).toHaveClass(/dark/);

    // 9. Mobile viewport navigation
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByLabel('Open navigation menu').click();
    await expect(page.getByLabel('Close navigation menu')).toBeVisible();

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });
});
