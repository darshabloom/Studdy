import { expect, test } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

const route = '/t02a-presentation';
const lesson = 'Mathematics with Example Student';

test('renders matching synthetic Home and Calendar at the configured viewport', async ({
  page,
}, testInfo) => {
  await page.goto(route);
  await expect(page.getByRole('heading', { name: 'Tutor Home' })).toBeVisible();
  await expect(
    page.getByRole('status').filter({ hasText: 'Synthetic presentation' }),
  ).toBeVisible();
  await expect(page.getByText(lesson, { exact: true })).toBeVisible();
  await expect(page.getByText(/Wed.*9 Dec.*3:00\s*pm/i)).toBeVisible();
  await expect(page.getByText('Online · Confirmed')).toBeVisible();

  const mini = page.locator(
    '[aria-label="Monday to Sunday calendar showing confirmed lessons and bookable times"]',
  );
  const columns = mini.locator(':scope > div');
  await expect(columns).toHaveCount(7);
  await expect(columns.nth(2)).toContainText('Wed');
  await expect(columns.nth(2)).toContainText('9');
  const confirmed = mini.locator('[aria-label="15:00 · Confirmed lesson"]');
  await expect(confirmed).toBeVisible();
  await expect(columns.nth(2).locator('[aria-label="15:00 · Confirmed lesson"]')).toHaveCount(1);
  await expect(columns.nth(2).getByText('17:00', { exact: true })).toBeVisible();
  const miniGeometry = await mini.evaluate((root) => {
    const boxes = Array.from(root.children, (child) => child.getBoundingClientRect());
    return {
      distinctLefts: new Set(boxes.map((box) => Math.round(box.left))).size,
      distinctTops: new Set(boxes.map((box) => Math.round(box.top))).size,
      fits: boxes.every((box) => box.width > 0 && box.left >= 0 && box.right <= innerWidth + 1),
    };
  });
  expect(miniGeometry).toEqual({ distinctLefts: 7, distinctTops: 1, fits: true });
  await mkdir('test-results/screens', { recursive: true });
  await page.screenshot({
    path: `test-results/screens/presentation-home-${testInfo.project.name}.png`,
    fullPage: true,
  });

  await page.getByRole('link', { name: /Open full calendar/ }).click();
  await expect(page).toHaveURL(/view=calendar/);
  const calendar = page.getByRole('group', { name: /Tutor schedule/ });
  await expect(calendar).toBeVisible();
  await expect(calendar.locator('[data-calendar-day]')).toHaveCount(7);
  await expect(calendar.locator('[data-calendar-heading]')).toHaveCount(7);
  const wed = calendar.locator('[data-calendar-day]').nth(2);
  await expect(wed.locator('[data-calendar-block]')).toHaveCount(2);
  await expect(calendar.locator('[data-calendar-block]')).toHaveCount(2);
  const geometry = await calendar.evaluate((root) => {
    const days = Array.from(root.querySelectorAll('[data-calendar-day]'), (el) =>
      el.getBoundingClientRect(),
    );
    const headings = Array.from(root.querySelectorAll('[data-calendar-heading]'), (el) =>
      el.getBoundingClientRect(),
    );
    const day = root.querySelectorAll('[data-calendar-day]')[2]!;
    const bounds = day.getBoundingClientRect();
    const blocks = Array.from(day.querySelectorAll('[data-calendar-block]')).map((el) => {
      const box = el.getBoundingClientRect();
      return {
        label: el.getAttribute('title'),
        start: (box.top - bounds.top) / bounds.height,
        duration: box.height / bounds.height,
        colour: getComputedStyle(el).backgroundColor,
        fits: box.width > 0 && box.left >= bounds.left && box.right <= bounds.right + 1,
      };
    });
    return {
      fits: days.every((box) => box.width > 0 && box.left >= 0 && box.right <= innerWidth + 1),
      aligned: days.every((box, i) => Math.abs(box.left - headings[i]!.left) <= 1),
      distinctLefts: new Set(days.map((box) => Math.round(box.left))).size,
      blocks,
    };
  });
  expect(geometry.fits).toBe(true);
  expect(geometry.aligned).toBe(true);
  expect(geometry.distinctLefts).toBe(7);
  const confirmedBlock = geometry.blocks.find((block) => block.label === lesson)!;
  const availableBlock = geometry.blocks.find((block) => block.label !== lesson)!;
  expect(confirmedBlock.start).toBeCloseTo(7 / 14, 2);
  expect(availableBlock.start).toBeCloseTo(9 / 14, 2);
  expect(confirmedBlock.duration).toBeCloseTo(1 / 14, 2);
  expect(availableBlock.duration).toBeCloseTo(1 / 14, 2);
  expect(confirmedBlock.colour).not.toBe(availableBlock.colour);
  expect(confirmedBlock.fits && availableBlock.fits).toBe(true);
  await page.screenshot({
    path: `test-results/screens/presentation-calendar-${testInfo.project.name}.png`,
    fullPage: true,
  });
});

test('navigates adjacent weeks, returns to fixture, and rejects invalid weeks', async ({
  page,
}) => {
  await page.goto(`${route}?view=calendar`);
  const calendar = page.getByRole('group', { name: /Tutor schedule/ });
  const blocks = calendar.locator('[data-calendar-block]');
  await expect(blocks).toHaveCount(2);
  await page.getByRole('link', { name: /Previous week/ }).click();
  await expect(page).toHaveURL(/week=2026-11-30/);
  await expect(blocks).toHaveCount(0);
  await expect(page.getByText('No confirmed lessons this week.')).toBeVisible();
  await page.getByRole('link', { name: 'This week' }).click();
  await expect(blocks).toHaveCount(2);
  await page.getByRole('link', { name: /Next week/ }).click();
  await expect(page).toHaveURL(/week=2026-12-14/);
  await expect(blocks).toHaveCount(0);
  await page.getByRole('link', { name: 'This week' }).click();
  await expect(blocks).toHaveCount(2);
  await page.getByRole('link', { name: 'Home', exact: true }).click();
  await expect(page.getByText(lesson, { exact: true })).toBeVisible();
  await page.goto(`${route}?view=calendar&week=2026-12-08`);
  await expect(blocks).toHaveCount(2);
});
