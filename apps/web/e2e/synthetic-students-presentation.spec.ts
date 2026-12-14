import { expect, test } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

const route = '/t03-students-presentation';

test('renders minimal student cards and fits the viewport', async ({ page }, testInfo) => {
  await page.goto(route);
  await expect(page.getByRole('heading', { name: 'Students', exact: true })).toBeVisible();
  const list = page.getByRole('list', { name: 'Your students' });
  const cards = list.getByRole('listitem');
  await expect(cards).toHaveCount(2);
  await expect(cards.nth(0)).toContainText('Example Alex');
  await expect(cards.nth(0)).toContainText('Mathematics, Science');
  await expect(cards.nth(0)).toContainText(/16 Dec.*3:00\s*pm/i);
  await expect(cards.nth(1)).toContainText('No upcoming confirmed lesson');
  await expect(list.getByRole('link')).toHaveCount(0);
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
    path: `test-results/screens/students-${testInfo.project.name}.png`,
    fullPage: true,
  });
});

test('renders empty, loading and error states without exposing student records', async ({
  page,
}) => {
  await page.goto(route);
  await page.getByRole('link', { name: 'Empty', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'No students yet' })).toBeVisible();
  await expect(page.getByRole('list', { name: 'Your students' })).toHaveCount(0);
  await page.getByRole('link', { name: 'Loading', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Loading students' })).toBeVisible();
  await expect(page.getByRole('list', { name: 'Your students' })).toHaveCount(0);
  await page.getByRole('link', { name: 'Error', exact: true }).click();
  await expect(
    page.getByRole('alert').filter({ hasText: 'Students could not be loaded' }),
  ).toContainText('Students could not be loaded');
  await expect(page.getByText('Example Alex')).toHaveCount(0);
  await page.getByRole('link', { name: 'Students', exact: true }).click();
  await expect(page.getByRole('list', { name: 'Your students' })).toBeVisible();
});

test('rejects a non-loopback Host header', async ({ request }) => {
  const response = await request.get(route, { headers: { Host: 'example.invalid' } });
  expect(response.status()).toBe(404);
});
