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
  await expect(list.getByRole('link')).toHaveCount(2);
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

test('opens only the selected student history and returns to the list', async ({
  page,
}, testInfo) => {
  await page.goto(route);
  await page.getByRole('link', { name: 'Example Alex', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Example Alex', exact: true })).toBeVisible();
  const history = page.getByRole('list', { name: 'Student bookings' });
  await expect(history.getByRole('listitem')).toHaveCount(4);
  await expect(history.getByText('Confirmed', { exact: true })).toHaveCount(1);
  await expect(history.getByText('Completed', { exact: true })).toHaveCount(3);
  await expect(history.getByText('English', { exact: true })).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
    true,
  );
  await mkdir('test-results/screens', { recursive: true });
  await page.screenshot({
    path: `test-results/screens/student-detail-${testInfo.project.name}.png`,
    fullPage: true,
  });
  await page.getByRole('link', { name: 'Back to Students' }).click();
  await page.getByRole('link', { name: 'Example Sam', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Example Sam', exact: true })).toBeVisible();
  await expect(history.getByRole('listitem')).toHaveCount(1);
  await expect(history.getByText('English', { exact: true })).toBeVisible();
  await expect(history.getByText('Mathematics', { exact: true })).toHaveCount(0);
  await expect(page.getByText('No upcoming confirmed lesson', { exact: true })).toBeVisible();
});

test('denies unknown and other-tutor synthetic references identically', async ({ request }) => {
  for (const reference of ['UNKNOWN', 'SYNTHETIC-OTHER-TUTOR-01']) {
    const response = await request.get(`${route}?student=${reference}`);
    expect(response.status()).toBe(404);
    expect(await response.text()).not.toContain('Example Alex');
  }
  const response = await request.get(`${route}?student=SYNTHETIC-STUDENT-01`, {
    headers: { Host: 'example.invalid' },
  });
  expect(response.status()).toBe(404);
});

test('supports keyboard navigation and preserves privacy across student journeys', async ({
  page,
}) => {
  await page.goto(route);
  const list = page.getByRole('list', { name: 'Your students' });
  const alex = list.getByRole('link', { name: 'Example Alex', exact: true });
  await alex.focus();
  await expect(alex).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Example Alex', exact: true })).toBeVisible();
  const main = page.getByRole('main');
  await expect(main).not.toContainText('Example Sam');
  await expect(main).not.toContainText(
    /guardian|school|date of birth|family account|payment amount/i,
  );
  await expect(main.getByRole('button')).toHaveCount(0);
  const back = main.getByRole('link', { name: 'Back to Students', exact: true });
  await back.focus();
  await expect(back).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(list).toBeVisible();
  await list.getByRole('link', { name: 'Example Sam', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Example Sam', exact: true })).toBeVisible();
  await expect(main).not.toContainText('Example Alex');
  await expect(main).not.toContainText(
    /guardian|school|date of birth|family account|payment amount/i,
  );
  await expect(main.getByRole('button')).toHaveCount(0);
});

test('rejects ambiguous detail and state parameters without exposing fixture data', async ({
  request,
}) => {
  for (const query of [
    'student=SYNTHETIC-STUDENT-01&view=empty',
    'student=SYNTHETIC-STUDENT-01&student=SYNTHETIC-STUDENT-02',
    'student=',
  ]) {
    const response = await request.get(`${route}?${query}`);
    expect(response.status()).toBe(404);
    const body = await response.text();
    expect(body).not.toContain('Example Alex');
    expect(body).not.toContain('Example Sam');
  }
});
