import { expect, test, type Page } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

/**
 * DR-01 D03.1: Tutor navigation restored to Figma 16:1535 (desktop) and
 * 16:1709 (mobile). Read-only: nothing here writes to the seeded accounts.
 */
const localStack =
  process.env.STUDDY_ENVIRONMENT === 'local' &&
  process.env.NEXT_PUBLIC_SUPABASE_URL === 'http://127.0.0.1:14321' &&
  process.env.VERCEL === undefined;

const TUTOR = 'tutor.b@local.studdy.test';
const TOOLS = [
  ['Booking requests', '/tutor/requests'],
  ['Availability', '/tutor/availability'],
  ['Services', '/tutor/services'],
  ['Getting paid', '/tutor/payments'],
] as const;

const HEADINGS = {
  '/tutor': 'Tutor dashboard',
  '/tutor/calendar': 'Calendar',
  '/tutor/availability': 'Your availability',
} as const;

async function signIn(page: Page, email: string): Promise<void> {
  await page.goto('/sign-in');
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password').fill('Studdy-local-only-1');
  await page.getByRole('button', { name: 'Log in' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/sign-in'), { timeout: 15_000 });
}

const workspaceNav = (page: Page) =>
  page.getByRole('navigation', { name: 'Workspace', exact: true });

async function expectNoSidewaysScroll(page: Page): Promise<void> {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

/** The page streams in behind a skeleton; geometry only means something once it has arrived. */
async function openTutor(page: Page, path: keyof typeof HEADINGS): Promise<void> {
  await page.goto(path);
  await expect(
    page.getByRole('main').getByRole('heading', { name: HEADINGS[path], exact: true }),
  ).toBeAttached({ timeout: 15_000 });
}

async function capture(page: Page, name: string): Promise<void> {
  await mkdir('test-results/screens', { recursive: true });
  await page.screenshot({ path: `test-results/screens/dr01-nav-${name}.png` });
}

test.describe('DR-01 Tutor navigation', () => {
  test.skip(!localStack, 'Requires isolated local Supabase');

  test('desktop header keeps six destinations on one row and stays in view', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'Desktop layout');
    await signIn(page, TUTOR);

    for (const width of [1024, 1280, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      await openTutor(page, '/tutor');
      const header = page.getByRole('banner');
      const nav = header.getByRole('navigation', { name: 'Workspace', exact: true });
      await expect(nav.locator(':scope > *')).toHaveText([
        'Home',
        'Calendar',
        'StudentsSoon',
        'LessonsSoon',
        'EarningsSoon',
        'ResourcesSoon',
      ]);
      const boxes = await nav.locator(':scope > *').evaluateAll((items) =>
        items.map((item) => {
          const { top, left, right } = item.getBoundingClientRect();
          return { top, left, right };
        }),
      );
      expect(new Set(boxes.map((box) => Math.round(box.top))).size).toBe(1);
      const switcher = await header
        .locator('summary')
        .filter({ hasText: /^Tutor/ })
        .boundingBox();
      expect(boxes.at(-1)!.right).toBeLessThanOrEqual(switcher!.x);
      await expectNoSidewaysScroll(page);
      await capture(page, `home-${width}`);

      await page.evaluate(() => window.scrollTo(0, 400));
      await expect(header).toBeInViewport({ ratio: 1 });
    }
    await expect(page.getByRole('button', { name: 'More' })).toHaveCount(0);
  });

  test('phone and tablet use a bottom bar that never covers the page', async ({
    page,
    isMobile,
  }) => {
    await signIn(page, TUTOR);
    const sizes = isMobile
      ? [
          { width: 320, height: 640 },
          { width: 390, height: 844 },
        ]
      : [{ width: 768, height: 1024 }];

    for (const size of sizes) {
      await page.setViewportSize(size);
      for (const path of ['/tutor', '/tutor/calendar', '/tutor/availability'] as const) {
        await openTutor(page, path);
        const nav = workspaceNav(page);
        await expect(nav).toBeInViewport({ ratio: 1 });
        const header = await page.getByRole('banner').boundingBox();
        expect(header!.height).toBeLessThanOrEqual(76);
        await expect(nav.locator(':scope > *')).toHaveText([
          'Home',
          'Calendar',
          'StudentsSoon',
          'LessonsSoon',
          'More',
        ]);
        await expect(page.getByRole('navigation', { name: 'Tutor tools' })).toHaveCount(0);
        // The Availability toolbar is already 1px too wide at 320px (D04.2), without this bar.
        if (!(size.width === 320 && path === '/tutor/availability')) {
          await expectNoSidewaysScroll(page);
        }

        // At the end of the page the content must finish above the bar.
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
        const [contentEnd, barTop] = await page.evaluate(() => {
          const last = document.querySelector('main > :last-child')!;
          const bar = document.querySelector('[data-bottom-nav] nav')!;
          return [last.getBoundingClientRect().bottom, bar.getBoundingClientRect().top] as const;
        });
        expect(contentEnd).toBeLessThanOrEqual(barTop);
      }
      const targets = await workspaceNav(page)
        .locator('a, button')
        .evaluateAll((items) => items.map((item) => item.getBoundingClientRect().height));
      for (const height of targets) expect(height).toBeGreaterThanOrEqual(44);
      await openTutor(page, '/tutor/calendar');
      await capture(page, `calendar-${size.width}`);
    }
  });

  test('More opens, contains focus, closes and reaches every existing tool', async ({
    page,
    isMobile,
  }, testInfo) => {
    test.skip(!isMobile, 'Phone layout');
    await signIn(page, TUTOR);
    await page.goto('/tutor');
    const button = workspaceNav(page).getByRole('button', { name: 'More' });
    const more = page.getByRole('dialog', { name: 'More' });
    await expect(more).toHaveCount(0);

    await button.focus();
    await button.press('Enter');
    await expect(more).toBeVisible();
    for (const [label, href] of [...TOOLS, ['My profile', '/tutor/profile'] as const]) {
      await expect(more.getByRole('link', { name: label, exact: true })).toHaveAttribute(
        'href',
        href,
      );
    }
    for (const label of ['Earnings', 'Resources']) {
      await expect(more.getByText(label, { exact: true })).toBeVisible();
      await expect(more.getByRole('link', { name: label, exact: true })).toHaveCount(0);
    }
    await capture(page, `more-${testInfo.project.name}`);

    await page.keyboard.press('Escape');
    await expect(more).toHaveCount(0);
    await expect(button).toBeFocused();
    await expect(button).toHaveAttribute('aria-expanded', 'false');

    await button.click();
    await more.getByRole('button', { name: 'Close' }).click();
    await expect(more).toHaveCount(0);

    await button.click();
    await page.mouse.click(10, 10);
    await expect(more).toHaveCount(0);

    await button.click();
    await more.getByRole('link', { name: 'Services', exact: true }).click();
    await expect(page).toHaveURL(/\/tutor\/services$/);
    await expect(more).toHaveCount(0);
    await button.click();
    await expect(more.getByRole('link', { name: 'Services', exact: true })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  test('a restricted Tutor is offered no tools', async ({ page, isMobile }) => {
    await signIn(page, 'restricted.tutor@local.studdy.test');
    await page.goto('/tutor');
    await expect(page.getByText(/You do not have access to the Tutor workspace/i)).toBeVisible();
    await expect(page.locator('[data-bottom-nav]')).toHaveCount(0);
    for (const [label] of TOOLS) {
      await expect(page.getByRole('link', { name: label, exact: true })).toHaveCount(0);
    }
    if (isMobile) await expect(workspaceNav(page)).toHaveCount(0);
  });

  test('Parent and Student navigation are unchanged', async ({ page, context }) => {
    await signIn(page, 'parent.workspace@local.studdy.test');
    await page.goto('/parent');
    await expect(
      page
        .getByRole('banner')
        .getByRole('navigation', { name: 'Workspace', exact: true })
        .getByRole('link'),
    ).toHaveText(['Home', 'Students', 'Bookings', 'Payments', 'Tutors']);
    await expect(page.locator('[data-bottom-nav]')).toHaveCount(0);

    await context.clearCookies();
    await signIn(page, 'student.independent@local.studdy.test');
    await page.goto('/student');
    await expect(page.locator('[data-bottom-nav]')).toHaveCount(0);
  });
});
