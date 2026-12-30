import { expect, test, type Page } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

// Only the isolated loopback stack may receive seeded credentials.
const localStack =
  process.env.STUDDY_ENVIRONMENT === 'local' &&
  process.env.NEXT_PUBLIC_SUPABASE_URL === 'http://127.0.0.1:14321' &&
  process.env.VERCEL === undefined;

async function signIn(page: Page, email: string): Promise<void> {
  await page.goto('/sign-in');
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password').fill('Studdy-local-only-1');
  await page.getByRole('button', { name: 'Log in' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/sign-in'), { timeout: 15_000 });
}

test.describe('DR-01 authenticated shell baseline', () => {
  test.skip(!localStack, 'Requires isolated local Supabase');

  test('captures Tutor Home and Calendar with real workspace chrome', async ({
    page,
    isMobile,
  }, testInfo) => {
    // Active seeded profile; the multi-role chooser fixture has no tutor profile.
    await signIn(page, 'tutor.b@local.studdy.test');
    await page.goto('/tutor');
    const header = page.getByRole('banner');
    // One Workspace landmark at a time: in the header on desktop, along the bottom on a phone.
    const nav = page.getByRole('navigation', { name: 'Workspace', exact: true });
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { name: 'Tutor dashboard' })).toBeAttached();
    await expect(header.getByRole('img', { name: 'Studdy' })).toBeVisible();
    await expect(nav.getByRole('link', { name: 'Home', exact: true })).toHaveAttribute(
      'aria-current',
      'page',
    );
    const inert = isMobile
      ? ['Students', 'Lessons']
      : ['Students', 'Lessons', 'Earnings', 'Resources'];
    for (const label of inert) {
      await expect(nav.getByLabel(`${label}, coming soon`, { exact: true })).toBeAttached();
      await expect(nav.getByRole('link', { name: label, exact: true })).toHaveCount(0);
    }
    const more = page.getByRole('dialog', { name: 'More' });
    if (isMobile) await nav.getByRole('button', { name: 'More' }).click();
    const tools = isMobile ? more : main.getByRole('navigation', { name: 'Tutor tools' });
    for (const label of ['Booking requests', 'Availability', 'Services', 'Getting paid']) {
      await expect(tools.getByRole('link', { name: label, exact: true })).toBeVisible();
    }
    if (isMobile) await more.getByRole('button', { name: 'Close' }).click();

    const account = header.locator('summary[aria-label^="Account menu for "]');
    await account.focus();
    await expect(account).toBeFocused();
    await account.press('Enter');
    await expect(header.getByRole('link', { name: 'My profile' })).toBeVisible();
    await account.press('Enter');
    await expect(header.getByRole('link', { name: 'My profile' })).toBeHidden();

    const switcher = header.locator('summary').filter({ hasText: /^Tutor/ });
    await switcher.click();
    await expect(header.getByText('Switch workspace', { exact: true })).toBeVisible();
    await expect(header.getByRole('button', { name: 'Parent', exact: true })).toHaveCount(0);
    await switcher.click();

    await mkdir('test-results/screens', { recursive: true });
    await page.screenshot({
      path: `test-results/screens/dr01-shell-home-${testInfo.project.name}.png`,
      fullPage: true,
    });

    await nav.getByRole('link', { name: 'Calendar', exact: true }).click();
    await expect(page).toHaveURL(/\/tutor\/calendar/);
    await expect(main.getByRole('heading', { name: 'Calendar', exact: true })).toBeVisible();
    await expect(nav.getByRole('link', { name: 'Calendar', exact: true })).toHaveAttribute(
      'aria-current',
      'page',
    );
    await page.screenshot({
      path: `test-results/screens/dr01-shell-calendar-${testInfo.project.name}.png`,
      fullPage: true,
    });
  });

  test('restricted Tutor cannot render dashboard content', async ({ page }) => {
    await signIn(page, 'restricted.tutor@local.studdy.test');
    await page.goto('/tutor');
    await expect(page.getByText(/You do not have access to the Tutor workspace/i)).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Tutor dashboard' })).toHaveCount(0);
  });
});
