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
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNgYGBgAAAABQABeqhXUAAAAABJRU5ErkJggg==', 'base64');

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

/** What the map itself shows above everything else: the zoom buttons, the credit and "invented data". */
const signs = async (page: Page) =>
  Promise.all([credit(page), label(page), ...(await map(page).getByRole('button').all())].map(box));

/** Waits until the map no longer moves: a stop stands at the same place twice in a row. */
const atRest = async (page: Page) => {
  let before = '';
  await expect.poll(async () => {
    const now = JSON.stringify(await box(onTheMap(page, BATTERY_STOP)));
    const same = now === before;
    before = now;
    return same;
  }).toBe(true);
};

let faults: string[];

test.beforeEach(async ({ page }) => {
  faults = [];
  page.on('pageerror', (error) => faults.push(error.message));
  page.on('console', (message) => message.type() === 'error' && faults.push(message.text()));
  await page.route('https://tile.openstreetmap.org/**', (route) =>
    route.fulfill({ contentType: 'image/png', body: BLANK_TILE }));
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Book a tricycle in Dagupan');
});

test.afterEach(() => expect(faults, 'errors in the console of the browser').toEqual([]));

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

test('LOOK-1 a long panel scrolls and leaves the map at least a third of the height', async ({ page }, { project }) => {
  const { height } = project.use.viewport!;
  await panel(page).evaluate((element) => {
    const text = document.createElement('p');
    text.style.height = '2000px';
    element.append(text);
  });

  const [panelBox, mapBox] = [await box(panel(page)), await box(map(page))];

  expect(mapBox.bottom - mapBox.top).toBeGreaterThanOrEqual(project.name === 'computer' ? height : height / 3 - 1);
  expect(overlap(panelBox, mapBox)).toBe(false);
  expect(panelBox.bottom).toBe(height);
  expect(await panel(page).evaluate((element) => element.scrollHeight > element.clientHeight)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBe(0);
});

test('M2a-3, LOOK-5 twelve stops and ten trikes in two shapes are in view', async ({ page }) => {
  const regular = onTheMap(page, 'Regular trike');
  const electric = onTheMap(page, 'E-trike');
  await expect(regular).toHaveCount(6);
  await expect(electric).toHaveCount(4);
  await expect(map(page).getByRole('img')).toHaveCount(STOPS.length + 10);

  const [mapBox, covered] = [await box(map(page)), await signs(page)];
  const markers = [...STOPS.map((name) => onTheMap(page, name)), ...(await regular.all()), ...(await electric.all())];

  expect(covered).toHaveLength(4);
  for (const marker of markers) {
    await expect(marker).toBeVisible();
    const place = await box(marker);
    expect(inside(place, mapBox), `${await marker.getAttribute('aria-label')} is on the map`).toBe(true);
    expect(covered.filter((sign) => overlap(place, sign))).toEqual([]);
  }
  // The outline differs, not only the colour or the width of a line: those come from classes.
  const outline = async (marker: Locator) => (await marker.innerHTML()).replace(/ class="[^"]*"/g, '');
  expect(await outline(regular.first())).not.toBe(await outline(electric.first()));
});

test('M2a-3, LOOK-7 the two trikes at the battery stop stand side by side above it', async ({ page }) => {
  await expect(onTheMap(page, 'E-trike')).toHaveCount(4);
  const stop = await box(onTheMap(page, BATTERY_STOP));
  const above = async (name: string) => {
    const boxes = await Promise.all((await onTheMap(page, name).all()).map(box));
    return boxes.filter((trike) => trike.bottom <= stop.top && stop.top - trike.bottom < 20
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
  // Pictures and markers of the map let clicks through, so without this the browser would not name them below.
  await page.addStyleTag({ content: '* { pointer-events: auto !important; }' });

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

/** The visible names lie on the map and cover neither each other nor a stop nor a sign. Returns how many there are. */
async function checkNames(page: Page): Promise<number> {
  const mapBox = await box(map(page));
  const others = [...await Promise.all(STOPS.map((name) => box(onTheMap(page, name)))), ...await signs(page)];
  const names: Box[] = [];
  for (const name of STOPS) {
    const text = map(page).getByText(name, { exact: true });
    if (await text.isVisible()) {
      names.push(await box(text));
    }
  }

  for (const name of names) {
    expect(inside(name, mapBox)).toBe(true);
    expect([...names, ...others].filter((other) => other !== name && overlap(name, other))).toEqual([]);
  }
  return names.length;
}

test('LOOK-7 the names on the map cover neither each other nor a stop nor a sign', async ({ page }) => {
  await expect(onTheMap(page, 'E-trike')).toHaveCount(4);

  expect(await checkNames(page)).toBeGreaterThanOrEqual(4);

  // Drags one stop next to the credit. A name to the right of it would now cover the credit.
  const [stop, sign] = [await box(onTheMap(page, 'Caranglaan Church')), await box(credit(page))];
  await page.mouse.move((stop.left + stop.right) / 2, (stop.top + stop.bottom) / 2);
  await page.mouse.down();
  await page.mouse.move(sign.left - 20, (sign.top + sign.bottom) / 2, { steps: 5 });
  // Held still for a moment, or the map glides on after letting go.
  await page.waitForTimeout(100);
  await page.mouse.up();
  await atRest(page);
  await checkNames(page);
});

test('LOOK-5 the whole city stays in view until the visitor moves the map', async ({ page }) => {
  await expect(onTheMap(page, 'E-trike')).toHaveCount(4);
  const stopsInView = async () => {
    const mapBox = await box(map(page));
    return (await Promise.all(STOPS.map((name) => box(onTheMap(page, name))))).filter((stop) => inside(stop, mapBox)).length;
  };
  // Seen from the middle of the map, a stop keeps its place when only the window changes.
  const fromTheMiddle = async () => {
    const [stop, whole] = [await box(onTheMap(page, 'Victory Liner Terminal')), await box(map(page))];
    return { x: (stop.left + stop.right - whole.left - whole.right) / 2, y: (stop.top + stop.bottom - whole.top - whole.bottom) / 2 };
  };
  const awayFrom = async (place: { x: number; y: number }) => {
    const { x, y } = await fromTheMiddle();
    return Math.hypot(x - place.x, y - place.y);
  };

  await page.setViewportSize({ width: 600, height: 500 });
  await expect.poll(stopsInView).toBe(12);

  const { x, y } = await fromTheMiddle();
  const zoomedIn = { x: 2 * x, y: 2 * y };
  await map(page).getByRole('button', { name: 'Zoom in' }).click();
  await expect.poll(() => awayFrom(zoomedIn)).toBeLessThan(3);
  await atRest(page);
  await checkNames(page);

  await page.setViewportSize({ width: 640, height: 600 });
  await expect.poll(() => awayFrom(zoomedIn)).toBeLessThan(3);
  expect(await stopsInView()).toBeLessThan(12);
});

test('LOOK-4 the zoom buttons are at least 44 x 44 px and show a ring when the keyboard reaches them', async ({ page }) => {
  await map(page).focus();
  for (const name of ['Zoom in', 'Zoom out']) {
    const button = map(page).getByRole('button', { name });
    const { left, top, right, bottom } = await box(button);
    expect(right - left).toBeGreaterThanOrEqual(44);
    expect(bottom - top).toBeGreaterThanOrEqual(44);

    await page.keyboard.press('Tab');

    await expect(button).toBeFocused();
    await expect(button).toHaveCSS('outline-style', 'solid');
    expect(parseFloat(await button.evaluate((element) => getComputedStyle(element).outlineWidth))).toBeGreaterThanOrEqual(2);
  }
});
