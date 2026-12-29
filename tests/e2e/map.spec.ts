import { expect, test, type Locator, type Page } from '@playwright/test';

// docs/spec.md, section 8
const STOPS = [
  'Tondaligan Beach', 'MacArthur Park', 'CSI Bonuan', 'Decena General Hospital', 'Region 1 Medical Center',
  'Victory Liner Terminal', 'PIMSAT University', 'City Mall Mayombo', 'Caranglaan Church', 'University of Luzon',
  'Magsaysay Fish Market', 'CSI City Mall Lucao',
];
const BATTERY_STOP = 'Tondaligan Beach';

// The rules of the public tile server forbid programs to load its pictures. This one is empty.
const BLANK_TILE = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');

const panel = (page: Page) => page.getByRole('main');
const map = (page: Page) => page.getByRole('region', { name: 'Map' });
const onTheMap = (page: Page, name: string) => map(page).getByRole('img', { name, exact: true });
const credit = (page: Page) => map(page).getByRole('link', { name: '© OpenStreetMap contributors' });
const label = (page: Page) => map(page).getByText('invented data', { exact: true });

interface Box { left: number; top: number; right: number; bottom: number }

const box = async (locator: Locator): Promise<Box> => {
  const { x, y, width, height } = (await locator.boundingBox())!;
  return { left: x, top: y, right: x + width, bottom: y + height };
};
const overlap = (a: Box, b: Box) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
const inside = (a: Box, b: Box) => a.left >= b.left && a.top >= b.top && a.right <= b.right && a.bottom <= b.bottom;

test.beforeEach(async ({ page }) => {
  await page.route('https://tile.openstreetmap.org/**', (route) =>
    route.fulfill({ contentType: 'image/png', body: BLANK_TILE }));
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Book a tricycle in Dagupan');
});

test('M2a-3, LOOK-1 panel and map share the window and never overlap', async ({ page }, { project }) => {
  await expect(onTheMap(page, 'E-trike')).toHaveCount(4);
  const { width, height } = project.use.viewport!;

  const [panelBox, mapBox] = [await box(panel(page)), await box(map(page))];

  if (project.name === 'computer') {
    expect(panelBox).toEqual({ left: 0, top: 0, right: 400, bottom: height });
    expect(mapBox).toEqual({ left: 400, top: 0, right: width, bottom: height });
  } else {
    expect(mapBox).toEqual({ left: 0, top: 0, right: width, bottom: panelBox.top });
    expect(mapBox.bottom).toBeGreaterThanOrEqual(height / 3 - 1);
    expect(panelBox).toEqual({ left: 0, top: mapBox.bottom, right: width, bottom: height });
  }
  // Neither the page itself nor the panel scrolls sideways.
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  expect(await panel(page).evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0);
});

test('M2a-3, LOOK-5 twelve stops and ten trikes in two shapes are in view', async ({ page }) => {
  const regular = onTheMap(page, 'Regular trike');
  const electric = onTheMap(page, 'E-trike');
  await expect(regular).toHaveCount(6);
  await expect(electric).toHaveCount(4);
  await expect(map(page).getByRole('img')).toHaveCount(STOPS.length + 10);

  const mapBox = await box(map(page));
  const signs = await Promise.all(
    [credit(page), label(page), ...(await map(page).getByRole('button').all())].map(box));
  const markers = [...STOPS.map((name) => onTheMap(page, name)), ...(await regular.all()), ...(await electric.all())];

  expect(signs).toHaveLength(4);
  for (const marker of markers) {
    await expect(marker).toBeVisible();
    const place = await box(marker);
    expect(inside(place, mapBox), `${await marker.getAttribute('aria-label')} is on the map`).toBe(true);
    expect(signs.filter((sign) => overlap(place, sign))).toEqual([]);
  }
  expect(await regular.first().innerHTML()).not.toBe(await electric.first().innerHTML());
});

test('M2a-3, LOOK-7 the two trikes at the battery stop stand side by side above it', async ({ page }) => {
  await expect(onTheMap(page, 'E-trike')).toHaveCount(4);
  const stop = await box(onTheMap(page, BATTERY_STOP));
  const above = async (name: string) => {
    const boxes = await Promise.all((await onTheMap(page, name).all()).map(box));
    return boxes.filter((trike) => trike.bottom <= stop.bottom && stop.top - trike.bottom < 20
      && Math.abs((trike.left + trike.right) / 2 - (stop.left + stop.right) / 2) < 40);
  };

  const [regular, electric] = [await above('Regular trike'), await above('E-trike')];

  expect(regular).toHaveLength(1);
  expect(electric).toHaveLength(1);
  expect(overlap(regular[0]!, electric[0]!)).toBe(false);
  expect(regular[0]!.top).toBeCloseTo(electric[0]!.top, 0);
});

test('M2a-3, LOOK-1 nothing covers the OpenStreetMap credit and "invented data"', async ({ page }) => {
  await expect(onTheMap(page, 'E-trike')).toHaveCount(4);

  for (const sign of [credit(page), label(page)]) {
    await expect(sign).toBeVisible();
    await expect(sign).toBeInViewport({ ratio: 1 });
    expect(await sign.evaluate((element) => {
      const { left, top, width, height } = element.getBoundingClientRect();
      return [0.02, 0.5, 0.98].every((part) =>
        element.contains(document.elementFromPoint(left + width * part, top + height / 2)));
    })).toBe(true);
  }
  await expect(credit(page)).toHaveAttribute('href', 'https://www.openstreetmap.org/copyright');
});

test('LOOK-7 the names on the map cover neither each other nor a stop', async ({ page }) => {
  await expect(onTheMap(page, 'E-trike')).toHaveCount(4);
  const mapBox = await box(map(page));
  const stops = await Promise.all(STOPS.map((name) => box(onTheMap(page, name))));
  const names: Box[] = [];
  for (const name of STOPS) {
    const text = map(page).getByText(name, { exact: true });
    if (await text.isVisible()) {
      names.push(await box(text));
    }
  }

  expect(names.length).toBeGreaterThanOrEqual(4);
  for (const name of names) {
    expect(inside(name, mapBox)).toBe(true);
    expect([...names, ...stops].filter((other) => other !== name && overlap(name, other))).toEqual([]);
  }
});

test('LOOK-4 the zoom buttons are at least 44 x 44 px', async ({ page }) => {
  for (const button of ['Zoom in', 'Zoom out']) {
    const { left, top, right, bottom } = await box(map(page).getByRole('button', { name: button }));

    expect(right - left).toBeGreaterThanOrEqual(44);
    expect(bottom - top).toBeGreaterThanOrEqual(44);
  }
});
