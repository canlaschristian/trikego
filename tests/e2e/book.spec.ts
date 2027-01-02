import { expect, test, type Locator, type Page } from '@playwright/test';

// docs/spec.md, section 8
const STOPS = [
  'Tondaligan Beach', 'MacArthur Park', 'CSI Bonuan', 'Decena General Hospital', 'Region 1 Medical Center',
  'Victory Liner Terminal', 'PIMSAT University', 'City Mall Mayombo', 'Caranglaan Church', 'University of Luzon',
  'Magsaysay Fish Market', 'CSI City Mall Lucao',
];
// The two ends of the city.
const [NORTH, SOUTH] = [STOPS[0], STOPS[11]];

const panel = (page: Page) => page.getByRole('main');
const heading = (page: Page) => page.getByRole('heading', { level: 1 });
const button = (page: Page, name: string) => panel(page).getByRole('button', { name, exact: true });
const list = (page: Page, name: 'Pickup' | 'Drop-off') => panel(page).getByRole('combobox', { name, exact: true });
const people = (page: Page, number: number) => panel(page).getByRole('radio', { name: `${number}`, exact: true });
/** The place of the large figure. */
const figure = (page: Page) => panel(page).getByRole('status');
const map = (page: Page) => page.getByRole('region', { name: 'Map' });
const onTheMap = (page: Page, name: string) => map(page).getByRole('img', { name, exact: true });
/** The dot or square of a stop, chosen or not. */
const stop = (page: Page, name: string) => map(page).getByRole('img', { name: new RegExp(`^(Pickup: |Drop-off: )?${name}$`) });

const PRICE = /^PHP (\d+)$/;

interface Place { x: number; y: number }

const middle = async (locator: Locator): Promise<Place> => {
  const { x, y, width, height } = (await locator.boundingBox())!;
  return { x: x + width / 2, y: y + height / 2 };
};
const distance = (a: Place, b: Place) => Math.hypot(a.x - b.x, a.y - b.y);

/** How many of the twelve stops lie on the visible part of the map. */
const stopsInView = async (page: Page) => {
  const view = (await map(page).boundingBox())!;
  const places = await Promise.all(STOPS.map((name) => middle(stop(page, name))));
  return places.filter(({ x, y }) => x > view.x && x < view.x + view.width && y > view.y && y < view.y + view.height).length;
};

/** What the two lists say. */
const chosen = (page: Page) => Promise.all([list(page, 'Pickup'), list(page, 'Drop-off')].map((field) =>
  field.evaluate((element: HTMLSelectElement) => element.selectedOptions[0].text)));

/** Signs in with one click, at an address that shows the start page to somebody who is not signed in. */
const signIn = async (page: Page, address: string) => {
  await page.goto(address);
  await expect(heading(page)).toHaveText('Book a tricycle in Dagupan');
  await button(page, 'Sign in as passenger').click();
  await expect(heading(page)).toHaveText('Where to?');
  await expect(page).toHaveURL('/book');
  await expect(onTheMap(page, NORTH)).toBeVisible();
  // Until half a second later fields and buttons rest (LOOK-2). Playwright would repeat a click then, and scroll the panel meanwhile.
  await expect(button(page, 'Sign out')).toBeEnabled();
};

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

test('M3b-4, LOOK-4 signing in leads to the form, and the keyboard reaches all of it before the map', async ({ page }) => {
  await signIn(page, '/');
  // The pressed button is gone, so the keyboard goes on from the heading.
  await expect(heading(page)).toBeFocused();

  // The number of people takes one press of the Tab key. Inside it the arrow keys lead on.
  for (const field of [list(page, 'Pickup'), list(page, 'Drop-off'), people(page, 1), button(page, 'Sign out')]) {
    await page.keyboard.press('Tab');
    await expect(field).toBeFocused();
    await expect(field).toHaveCSS('outline-style', 'solid');
    expect(parseFloat(await field.evaluate((element) => getComputedStyle(element).outlineWidth))).toBeGreaterThanOrEqual(2);
  }
  await page.keyboard.press('Tab');
  await expect(map(page)).toBeFocused();

  const fields = [list(page, 'Pickup'), list(page, 'Drop-off'), ...[1, 2, 3, 4].map((number) => people(page, number)), button(page, 'Sign out')];
  for (const field of fields) {
    const { width, height } = (await field.boundingBox())!;
    expect(width).toBeGreaterThanOrEqual(44);
    expect(height).toBeGreaterThanOrEqual(44);
  }
});

test('M3b-3, LOOK-2 the lists and the number of people give the price without scrolling, and the trip on the map', async ({ page }) => {
  await signIn(page, '/book');

  await list(page, 'Pickup').selectOption(NORTH);
  await list(page, 'Drop-off').selectOption(SOUTH);
  await people(page, 3).check();

  const parts = panel(page).getByRole('list', { name: 'Price parts' }).getByRole('listitem');
  await expect(parts.first()).toContainText('First 2 km, 3 people');
  await expect(figure(page)).toHaveText(PRICE);
  for (const part of [heading(page), list(page, 'Pickup'), list(page, 'Drop-off'), people(page, 3), figure(page)]) {
    await expect(part).toBeInViewport({ ratio: 1 });
  }
  // The server goes by the real time, so the amount depends on the time of day. But its parts always add up to it.
  const amounts = (await parts.allInnerTexts()).map((part) => Number(/PHP (\d+)$/.exec(part)![1]));
  const total = Number(PRICE.exec(await figure(page).innerText())![1]);
  expect(amounts.reduce((sum, amount) => sum + amount)).toBe(total);

  const ends = await onTheMap(page, 'Trip').evaluate((line: SVGPathElement) => [0, line.getTotalLength()].map((way) => {
    const { x, y } = line.getPointAtLength(way).matrixTransform(line.getScreenCTM()!);
    return { x, y };
  }));
  expect(distance(ends[0], await middle(onTheMap(page, `Pickup: ${NORTH}`)))).toBeLessThan(2);
  expect(distance(ends[1], await middle(onTheMap(page, `Drop-off: ${SOUTH}`)))).toBeLessThan(2);
});

test('M3b-4, LOOK-8 clicks on the map choose the stops in the lists, also on a name', async ({ page }) => {
  await signIn(page, '/');
  const click = async ({ x, y }: Place) => page.mouse.click(x, y);

  await click(await middle(stop(page, NORTH)));
  await expect.poll(() => chosen(page)).toEqual([NORTH, 'Choose a stop']);

  // The far end of a name that no dot is near to.
  const dots = await Promise.all(STOPS.map((name) => middle(stop(page, name))));
  const ends: { name: string; place: Place }[] = [];
  for (const name of STOPS.filter((other) => other !== NORTH)) {
    const text = map(page).getByText(name, { exact: true });
    if (await text.isVisible()) {
      const { x, y, width, height } = (await text.boundingBox())!;
      ends.push(...[x + 3, x + width - 3].map((end) => ({ name, place: { x: end, y: y + height / 2 } })));
    }
  }
  const end = ends.find(({ place }) => dots.every((dot) => distance(dot, place) > 30))!;
  await click(end.place);
  await expect.poll(() => chosen(page)).toEqual([NORTH, end.name]);

  // A double click counts once. It also zooms the map.
  await list(page, 'Drop-off').selectOption('Choose a stop');
  // Without a price the panel is lower. So the map first has to come back to the size and the view that it had above.
  const south = dots[STOPS.indexOf(SOUTH)];
  await expect.poll(async () => distance(await middle(stop(page, SOUTH)), south)).toBeLessThan(1);
  await page.mouse.dblclick(south.x, south.y);
  await expect(figure(page)).toHaveText(PRICE);
  expect(await chosen(page)).toEqual([NORTH, SOUTH]);
});

test('LOOK-8 the pickup is a filled dot and the drop-off a filled square, on the map and beside the lists', async ({ page }) => {
  await signIn(page, '/book');
  await list(page, 'Pickup').selectOption(NORTH);
  await list(page, 'Drop-off').selectOption(SOUTH);
  const look = (sign: Locator) => sign.evaluate((element) => {
    const { borderRadius, backgroundColor } = getComputedStyle(element);
    return { borderRadius, backgroundColor };
  });

  for (const [label, name, borderRadius] of [['Pickup', NORTH, '50%'], ['Drop-off', SOUTH, '0px']]) {
    const sign = await look(onTheMap(page, `${label}: ${name}`));
    // A colour that lets nothing through begins with "rgb(", any other one with "rgba(".
    expect(sign).toEqual({ borderRadius, backgroundColor: expect.stringMatching(/^rgb\(/) });
    expect(await look(panel(page).getByText(label, { exact: true }).locator('[aria-hidden]'))).toEqual(sign);
  }
});

test('LOOK-8 a name that has no room on the map gets it once its stop is chosen', async ({ page }) => {
  // Two invented stops, at the west and the east edge of the city. Beside the panel the map is so narrow that
  // their names have room only towards the middle, and there is room for one of them.
  const [west, east] = ['A stop at the western edge', 'A stop at the eastern edge'];
  await page.setViewportSize({ width: 790, height: 720 });
  await page.route('**/api/stops', async (route) => {
    const [north] = await (await route.fetch()).json();
    await route.fulfill({
      json: [
        north,
        { id: 'west', name: west, point: { latitude: 16.05, longitude: 120.3212 } },
        { id: 'east', name: east, point: { latitude: 16.05, longitude: 120.3533 } },
      ],
    });
  });
  await signIn(page, '/');
  const text = (name: string) => map(page).getByText(name, { exact: true });
  await expect(text(west)).toBeVisible();
  await expect(text(east)).toBeHidden();

  await list(page, 'Drop-off').selectOption(east);

  await expect(text(east)).toBeVisible();
  await expect(text(west)).toBeHidden();
});

test('LOOK-5 the map keeps its size while a new price is on its way', async ({ page }) => {
  await signIn(page, '/book');
  await list(page, 'Pickup').selectOption(NORTH);
  await list(page, 'Drop-off').selectOption(SOUTH);
  await expect(figure(page)).toHaveText(PRICE);
  const before = await map(page).boundingBox();
  let answer!: () => void;
  const waiting = new Promise<void>((done) => { answer = done; });
  await page.route('**/api/fares/estimate?*', async (route) => {
    await waiting;
    await route.continue();
  });

  await people(page, 4).check();

  await expect(figure(page)).toHaveText('One moment');
  expect(await map(page).boundingBox()).toEqual(before);
  answer();
  await expect(figure(page)).toHaveText(PRICE);
  expect(await map(page).boundingBox()).toEqual(before);
});

test('LOOK-2 "Try again" stays where it is while the page asks again', async ({ page }) => {
  let answer: (() => void) | undefined;
  await page.route('**/api/fares/estimate?*', async (route) => {
    await new Promise<void>((done) => { answer = done; });
    await route.fulfill({ status: 500 });
  });
  // The browser logs the failures, and here they are wanted.
  page.removeAllListeners('console');
  await signIn(page, '/book');
  await list(page, 'Pickup').selectOption(NORTH);
  await list(page, 'Drop-off').selectOption(SOUTH);
  await expect.poll(() => !!answer).toBe(true);
  answer!();
  await expect(figure(page)).toHaveText('No price right now');
  const before = await button(page, 'Try again').boundingBox();

  await button(page, 'Try again').click();

  await expect(figure(page)).toHaveText('One moment');
  expect(await button(page, 'Try again').boundingBox()).toEqual(before);
});

test('LOOK-5 the map returns to the whole city when another page opens', async ({ page }) => {
  await page.goto('/');
  await expect(onTheMap(page, NORTH)).toBeVisible();
  for (const [name, next] of [['Sign in as passenger', 'Where to?'], ['Sign out', 'Book a tricycle in Dagupan']]) {
    await map(page).getByRole('button', { name: 'Zoom in' }).click();
    await expect.poll(() => stopsInView(page)).toBeLessThan(12);

    await button(page, name).click();

    await expect(heading(page)).toHaveText(next);
    await expect.poll(() => stopsInView(page)).toBe(12);
  }
});

test('LOOK-5 the map returns to the whole city also when a page opens while it still zooms', async ({ page }) => {
  await signIn(page, '/');
  await page.goto('/');
  await expect(onTheMap(page, NORTH)).toBeVisible();
  const next = await button(page, 'Choose a trip').elementHandle();

  await map(page).getByRole('button', { name: 'Zoom in' }).evaluate((zoomIn: HTMLElement, next) => {
    zoomIn.click();
    // The zoom starts in the next frame and takes 250 ms.
    requestAnimationFrame(() => (next as HTMLElement).click());
  }, next);

  await expect(heading(page)).toHaveText('Where to?');
  // A new view takes at most 300 ms (LOOK-6).
  await page.waitForTimeout(500);
  expect(await stopsInView(page)).toBe(12);
});

test('LOOK-2 a second tap right after signing in reaches no field of the form', async ({ page }) => {
  // The time of the page stands still, and only this test moves it on. So the speed of the computer does not count.
  await page.clock.install({ time: new Date('2027-01-02T08:00:00Z') });
  await page.goto('/');
  await expect(button(page, 'Sign in as passenger')).toBeVisible();
  await page.clock.pauseAt(new Date('2027-01-02T09:00:00Z'));
  await button(page, 'Sign in as passenger').click();
  await expect.poll(async () => {
    await page.clock.runFor(20);
    // Between two pages there is no heading for a moment. To wait for it would never end, because the time stands still.
    return heading(page).allTextContents();
  }).toEqual(['Where to?']);
  const tap = async () => {
    const { x, y } = await middle(list(page, 'Pickup'));
    await page.mouse.click(x, y);
  };

  await tap();
  await expect(list(page, 'Pickup')).not.toBeFocused();

  await page.clock.runFor(600);
  await tap();
  await expect(list(page, 'Pickup')).toBeFocused();
});
