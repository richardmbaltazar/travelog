import { test, expect } from '@playwright/test';

const EMAIL = process.env.E2E_EMAIL || 'test@login.dev';
const PASSWORD = process.env.E2E_PASSWORD || 'Password123';

test('logs in via email/password and hits /api/user', async ({ page }) => {
  await page.goto('/sign-in');

  await page.getByLabel('Email').fill(EMAIL);
  await page.getByLabel('Password').fill(PASSWORD);

  // Match the URL your app actually calls (handles both with/without trailing slash)
  const waitSync = page.waitForResponse(
    (res) => res.url().includes('/api/user') && res.ok()
  );

  // Click the exact Continue (not the Google one)
  await page.getByRole('button', { name: /^Continue$/ }).click();

  await waitSync;
  await page.waitForURL('**/');

  await expect(page).toHaveURL(/\/$/);
});
