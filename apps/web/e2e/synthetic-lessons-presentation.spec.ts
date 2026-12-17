import { expect, test } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

const route = '/t04-lessons-presentation';

test('renders booking status, schedule and minimal lesson fields within the viewport', async ({
  page,
}, testInfo) => {
  await page.goto(route);
  const workspace = page.getByRole('region', { name: 'Lessons workspace' });
  await expect(workspace.getByRole('heading', { name: 'Lessons', exact: true })).toBeVisible();
  const list = workspace.getByRole('list', { name: 'Your lessons' });
  const cards = list.getByRole('listitem');
  await expect(cards).toHaveCount(3);
  const alex = cards.filter({ has: page.getByRole('heading', { name: 'Example Alex' }) });
  const sam = cards.filter({ has: page.getByRole('heading', { name: 'Example Sam' }) });
  const riley = cards.filter({ has: page.getByRole('heading', { name: 'Example Riley' }) });
  await expect(alex).toContainText('Mathematics');
  await expect(alex).toContainText(/16 Dec.*3:00\s*pm/i);
  await expect(alex).toContainText('Pacific/Auckland');
  await expect(alex.getByText('Upcoming', { exact: true })).toBeVisible();
  await expect(sam.getByText('Confirmed', { exact: true })).toBeVisible();
  await expect(sam.getByText('Elapsed — still confirmed', { exact: true })).toBeVisible();
  await expect(sam.getByText('In person', { exact: true })).toBeVisible();
  await expect(riley.getByText('Completed', { exact: true })).toBeVisible();
  await expect(list).not.toContainText(
    /guardian|school|date of birth|family account|payment amount/i,
  );
  await expect(workspace.getByRole('button')).toHaveCount(0);
  const geometry = await list.evaluate((root) => {
    const boxes = Array.from(root.children, (child) => child.getBoundingClientRect());
    return {
      fits: boxes.every((box) => box.left >= 0 && box.right <= innerWidth + 1),
      columns: new Set(boxes.map((box) => Math.round(box.left))).size,
      overflow: document.documentElement.scrollWidth > innerWidth + 1,
    };
  });
  expect(geometry.fits).toBe(true);
  expect(geometry.overflow).toBe(false);
  expect(geometry.columns).toBe(testInfo.project.name === 'mobile-chromium' ? 1 : 2);
  await mkdir('test-results/screens', { recursive: true });
  await page.screenshot({
    path: `test-results/screens/lessons-${testInfo.project.name}.png`,
    fullPage: true,
  });
});

test('supports keyboard state navigation and hides records during empty, loading and error states', async ({
  page,
}) => {
  await page.goto(route);
  const workspace = page.getByRole('region', { name: 'Lessons workspace' });
  const nav = page.getByRole('navigation', { name: 'Fixture states' });
  const empty = nav.getByRole('link', { name: 'Empty', exact: true });
  await empty.focus();
  await expect(empty).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(workspace.getByRole('heading', { name: 'No lessons yet' })).toBeVisible();
  await expect(workspace.getByRole('list')).toHaveCount(0);
  await nav.getByRole('link', { name: 'Loading', exact: true }).click();
  await expect(workspace.getByRole('status')).toContainText('Loading lessons');
  await expect(workspace.getByRole('list')).toHaveCount(0);
  await nav.getByRole('link', { name: 'Error', exact: true }).click();
  await expect(workspace.getByRole('alert')).toContainText('Lessons could not be loaded');
  await expect(workspace).not.toContainText('Example Alex');
  await nav.getByRole('link', { name: 'Lessons', exact: true }).click();
  await expect(workspace.getByRole('list', { name: 'Your lessons' })).toBeVisible();
});

test('rejects non-loopback hosts and unapproved fixture parameters', async ({ request }) => {
  const remote = await request.get(route, { headers: { Host: 'example.invalid' } });
  expect(remote.status()).toBe(404);
  for (const query of [
    'view=unknown',
    'view=empty&view=loading',
    'lesson=SYNTHETIC-OTHER-TUTOR-01',
    'tutor=another',
  ]) {
    const response = await request.get(`${route}?${query}`);
    expect(response.status()).toBe(404);
    expect(await response.text()).not.toContain('Example Alex');
  }
});
