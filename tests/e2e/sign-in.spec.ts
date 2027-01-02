import { expect, test, type Page } from '@playwright/test';

const panel = (page: Page) => page.getByRole('main');
const heading = (page: Page) => page.getByRole('heading', { level: 1 });
const button = (page: Page, name: string) => panel(page).getByRole('button', { name, exact: true });

/**
 * A button is in view without scrolling (LOOK-2), large enough for a finger, and shows a ring when the
 * keyboard reaches it (LOOK-4).
 */
async function checkButton(page: Page, name: string) {
  await expect(button(page, name)).toBeInViewport({ ratio: 1 });
  const { width, height } = (await button(page, name).boundingBox())!;
  expect(width).toBeGreaterThanOrEqual(44);
  expect(height).toBeGreaterThanOrEqual(44);

  // Each of these states has one button only, and the panel comes first in the page.
  await page.keyboard.press('Tab');

  await expect(button(page, name)).toBeFocused();
  await expect(button(page, name)).toHaveCSS('outline-style', 'solid');
  expect(parseFloat(await button(page, name).evaluate((element) => getComputedStyle(element).outlineWidth))).toBeGreaterThanOrEqual(2);
}

let faults: string[];

test.beforeEach(async ({ page }) => {
  faults = [];
  page.on('pageerror', (error) => faults.push(error.message));
  page.on('console', (message) => message.type() === 'error' && faults.push(message.text()));
  // The rules of the public tile server forbid programs to load its pictures. This one is empty.
  await page.route('https://tile.openstreetmap.org/**', (route) =>
    route.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" />' }));
});

test.afterEach(() => expect(faults, 'errors in the console of the browser').toEqual([]));

test('M3a-2 in a fresh browser without a cookie a deep link opens the page, its scripts and the map', async ({ page, context }) => {
  expect(await context.cookies()).toEqual([]);

  await page.goto('/ride/1');

  await expect(heading(page)).toHaveText('Book a tricycle in Dagupan');
  await expect(page.getByRole('region', { name: 'Map' }).getByRole('img', { name: /trike$/i })).toHaveCount(10);
  await expect(button(page, 'Sign in as passenger')).toBeVisible();
});

test('M3a-4, ACCESS-4 one click signs in, and the page says so when driver1 signs in in the same browser', async ({ page, context }) => {
  // The page may ask only 15 seconds later (docs/spec.md, section 2).
  test.setTimeout(60_000);
  await page.goto('/');
  await checkButton(page, 'Sign in as passenger');

  await button(page, 'Sign in as passenger').click();

  await expect(page).toHaveURL('/book');
  await expect(heading(page)).toHaveText('Where to?');
  await expect(panel(page)).toContainText('Signed in as Ana S.');
  // The pressed button is gone, so the keyboard goes on from the heading.
  await expect(heading(page)).toBeFocused();
  await expect(button(page, 'Sign out')).toBeVisible();
  expect(await page.evaluate(() => document.cookie)).toBe('');
  await page.reload();
  await expect(panel(page)).toContainText('Signed in as Ana S.');
  await expect(button(page, 'Sign out')).toBeVisible();

  // As another tab would do it. The README publishes the password.
  const login = await context.request.post('/api/auth/login', { data: { userName: 'driver1', password: 'Trike-demo-1' } });
  expect(login.status()).toBe(200);

  await expect(heading(page)).toHaveText('You are now signed in as Edgar P.', { timeout: 20_000 });
  await checkButton(page, 'Continue');

  await button(page, 'Continue').click();

  await expect(heading(page)).toHaveText('Book a tricycle in Dagupan');
  await expect(panel(page)).toContainText('Signed in as Edgar P.');
  await expect(heading(page)).toBeFocused();
  await checkButton(page, 'Sign out');

  await button(page, 'Sign out').click();

  await expect(button(page, 'Sign in as passenger')).toBeVisible();
  await expect(heading(page)).toBeFocused();
  await page.reload();
  await expect(button(page, 'Sign in as passenger')).toBeVisible();
  await expect(panel(page)).not.toContainText('Signed in as');
});
