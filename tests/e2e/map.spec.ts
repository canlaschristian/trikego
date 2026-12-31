import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Locator, type Page } from '@playwright/test';

// docs/spec.md, section 8
const STOPS = [
  'Tondaligan Beach', 'MacArthur Park', 'CSI Bonuan', 'Decena General Hospital', 'Region 1 Medical Center',
  'Victory Liner Terminal', 'PIMSAT University', 'City Mall Mayombo', 'Caranglaan Church', 'University of Luzon',
  'Magsaysay Fish Market', 'CSI City Mall Lucao',
];
const BATTERY_STOP = 'Tondaligan Beach';
// The two ends of the city, 6.8 km apart.
const LONG_PAIR = [BATTERY_STOP, 'CSI City Mall Lucao'] as const;

// The rules of the public tile server forbid programs to load its pictures. This one is empty.
const BLANK_TILE = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNgYGBgAAAABQABeqhXUAAAAABJRU5ErkJggg==', 'base64');

const panel = (page: Page) => page.getByRole('main');
const map = (page: Page) => page.getByRole('region', { name: 'Map' });
const onTheMap = (page: Page, name: string) => map(page).getByRole('img', { name, exact: true });
const credit = (page: Page) => map(page).getByRole('link', { name: '© OpenStreetMap contributors' });
const label = (page: Page) => map(page).getByText('invented data, time-lapse x8', { exact: true });

interface Box { left: number; top: number; right: number; bottom: number }
interface Place { x: number; y: number }
interface GeoPoint { latitude: number; longitude: number }
interface Trike { id: string; type: string; point: GeoPoint }

const data = (file: string) => JSON.parse(readFileSync(join(__dirname, '..', '..', 'data', `${file}.json`), 'utf-8'));
const pointOf = (stop: string): GeoPoint => {
  const { latitude, longitude } = data('stops').stops.find(({ id, name }: { id: string; name: string }) => id === stop || name === stop);
  return { latitude, longitude };
};
/** A place on the straight line between the long pair: 0 is the north end, 1 the south end. */
const between = (part: number): GeoPoint => {
  const [north, south] = LONG_PAIR.map(pointOf);
  return {
    latitude: north.latitude + part * (south.latitude - north.latitude),
    longitude: north.longitude + part * (south.longitude - north.longitude),
  };
};

const box = async (locator: Locator): Promise<Box> => {
  const { x, y, width, height } = (await locator.boundingBox())!;
  return { left: x, top: y, right: x + width, bottom: y + height };
};
const middle = ({ left, top, right, bottom }: Box): Place => ({ x: (left + right) / 2, y: (top + bottom) / 2 });
const distance = (a: Place, b: Place) => Math.hypot(a.x - b.x, a.y - b.y);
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

/** Opens the page once more, now with trikes that stand where the test wants them. The server is not asked for them. */
const openWith = async (page: Page, trikes: () => Trike[] | Promise<Trike[]>) => {
  await page.route('**/api/map/trikes', async (route) => route.fulfill({ json: await trikes() }));
  await page.reload();
  await expect(map(page).getByRole('img', { name: /trike$/i })).toHaveCount((await trikes()).length);
};

/** The place of a trike in every frame of the next seconds. */
const record = (trike: Locator, seconds: number) => trike.evaluate((picture, seconds) =>
  new Promise<(Place & { time: number })[]>((done) => {
    const frames: (Place & { time: number })[] = [];
    const look = (time: number) => {
      const { left, top, width, height } = picture.getBoundingClientRect();
      frames.push({ time, x: left + width / 2, y: top + height / 2 });
      if (time < frames[0].time + seconds * 1000) {
        requestAnimationFrame(look);
      } else {
        done(frames);
      }
    };
    requestAnimationFrame(look);
  }), seconds);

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
  // The ten simulated trikes at their first stops. On the running server another one may just be passing by.
  const fleet: { bodyNumber: number; type: string; start: string; simulated: boolean }[] = data('fleet').trikes;
  await openWith(page, () => fleet.filter(({ simulated }) => simulated)
    .map(({ bodyNumber, type, start }) => ({ id: `${bodyNumber}`, type, point: pointOf(start) })));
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

test('LOOK-1 the credit and "invented data" never cover each other, not even on a narrow map', async ({ page }) => {
  // 320 px is a small phone. In a window of 768 px the panel stands beside the map and leaves it 368 px.
  for (const width of [320, 768]) {
    await page.setViewportSize({ width, height: 600 });

    const [mapBox, creditBox, labelBox] = [await box(map(page)), await box(credit(page)), await box(label(page))];

    expect(inside(creditBox, mapBox), `the credit at ${width} px`).toBe(true);
    expect(inside(labelBox, mapBox), `"invented data" at ${width} px`).toBe(true);
    expect(overlap(creditBox, labelBox), `both at ${width} px`).toBe(false);
  }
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

  // Only wider. With a wide font, as on GitHub, the enlarged city would fit into a higher window anyway.
  await page.setViewportSize({ width: 640, height: 500 });
  await expect.poll(() => awayFrom(zoomedIn)).toBeLessThan(3);
  expect(await stopsInView()).toBeLessThan(12);
});

test('LOOK-5 every place on the stored routes is in the first view, and none lies under a sign', async ({ page }) => {
  const places = new Set<string>(data('routes').routes.flatMap(({ line }: { line: number[][] }) => line.map(String)));
  const trikes = [...places].map((place, index) => {
    const [longitude, latitude] = place.split(',').map(Number);
    return { id: `${index}`, type: 'regular', point: { latitude, longitude } };
  });
  expect(trikes.length).toBeGreaterThan(500);
  await openWith(page, () => trikes);

  const [mapBox, covered] = [await box(map(page)), await signs(page)];
  const boxes = await onTheMap(page, 'Regular trike').evaluateAll((pictures) => pictures.map((picture) => {
    const { left, top, right, bottom } = picture.getBoundingClientRect();
    return { left, top, right, bottom };
  }));

  expect(covered).toHaveLength(4);
  expect(boxes.filter((trike) => !inside(trike, mapBox))).toEqual([]);
  expect(boxes.filter((trike) => covered.some((sign) => overlap(trike, sign)))).toEqual([]);
});

test('LOOK-5 on an upright tablet three trikes side by side at any stop are in the first view', async ({ page }) => {
  // There the city fills the map from side to side.
  await page.setViewportSize({ width: 768, height: 1024 });
  const stops: { id: string }[] = data('stops').stops;
  await openWith(page, () => stops.flatMap(({ id }) =>
    [1, 2, 3].map((number) => ({ id: `${id}-${number}`, type: 'regular', point: pointOf(id) }))));

  const mapBox = await box(map(page));
  for (const trike of await onTheMap(page, 'Regular trike').all()) {
    expect(inside(await box(trike), mapBox), `${await trike.getAttribute('id')}`).toBe(true);
  }
});

test('LOOK-5 on a small phone held sideways the whole city is in the first view, and not only as a dot', async ({ page }) => {
  // What the bars of a browser leave of 568 x 320 and of 640 x 360 px.
  for (const viewport of [{ width: 568, height: 232 }, { width: 640, height: 280 }]) {
    await page.setViewportSize(viewport);
    await page.reload();
    await expect(onTheMap(page, 'E-trike')).toHaveCount(4);

    const mapBox = await box(map(page));
    for (const name of STOPS) {
      expect(inside(await box(onTheMap(page, name)), mapBox), `${name} at ${viewport.width} px`).toBe(true);
    }
    // The two ends of the city lie at least a third of the height apart.
    const [north, south] = await Promise.all(LONG_PAIR.map(async (name) => middle(await box(onTheMap(page, name)))));
    expect(south.y - north.y, `the city at ${viewport.width} px`).toBeGreaterThan((mapBox.bottom - mapBox.top) / 3);
  }
});

test('LOOK-7 a driving trike lies with its middle on its point', async ({ page }) => {
  await openWith(page, () => [{ id: '1', type: 'regular', point: between(0.5) }]);

  const trike = middle(await box(onTheMap(page, 'Regular trike')));
  const [north, south] = await Promise.all(LONG_PAIR.map(async (name) => middle(await box(onTheMap(page, name)))));

  expect(distance(trike, { x: (north.x + south.x) / 2, y: (north.y + south.y) / 2 })).toBeLessThan(2);
});

test('M2b-1 with centre and zoom unchanged, one trike, followed by its id, moves more than 10 m within 30 seconds', async ({ page }) => {
  test.setTimeout(60_000);
  await expect(onTheMap(page, 'E-trike')).toHaveCount(4);
  const trikes = async (): Promise<Record<string, Place>> => Object.fromEntries(
    await map(page).getByRole('img', { name: /trike$/i }).evaluateAll((pictures) => pictures.map((picture) => {
      const { left, top, width, height } = picture.getBoundingClientRect();
      return [picture.id, { x: left + width / 2, y: top + height / 2 }];
    })));
  const dots = () => Promise.all(LONG_PAIR.map(async (name) => middle(await box(onTheMap(page, name)))));
  const [dotsBefore, before] = [await dots(), await trikes()];
  // Metres per degree at 16.05 degrees north.
  const [north, south] = LONG_PAIR.map(pointOf);
  const metres = Math.hypot((north.latitude - south.latitude) * 110_659, (north.longitude - south.longitude) * 107_008);
  const metresPerPixel = metres / distance(dotsBefore[0], dotsBefore[1]);
  expect(Object.keys(before)).toHaveLength(10);

  await expect.poll(async () => {
    const now = await trikes();
    return Math.max(...Object.keys(before).map((id) => metresPerPixel * distance(before[id], now[id])));
  }, { timeout: 30_000 }).toBeGreaterThan(10);

  expect(await dots()).toEqual(dotsBefore);
});

test('LOOK-6 a trike glides evenly to its next point and is there after 3 seconds', async ({ page }) => {
  let point = between(0.25);
  let delay = 0;
  await openWith(page, async () => {
    const answer = [{ id: '1', type: 'regular', point }];
    const wait = delay;
    delay = 0;
    await new Promise((done) => setTimeout(done, wait));
    return answer;
  });
  const trike = onTheMap(page, 'Regular trike');
  const start = middle(await box(trike));

  // The answer with the new point comes late. So the one after it, with the same point, comes while the trike still glides.
  [point, delay] = [between(0.75), 500];
  const frames = await record(trike, 7.5);

  const way = distance(start, frames.at(-1)!);
  expect(way).toBeGreaterThan(100);
  const onTheWay = frames.map((frame) => ({ time: frame.time, done: distance(start, frame) / way })).filter(({ done }) => done > 0 && done < 1);
  const begin = onTheWay[0].time - onTheWay[0].done * 3000;
  expect(onTheWay.length).toBeGreaterThan(20);
  // At every moment the trike has done the part of its way that belongs to this moment.
  expect(Math.max(...onTheWay.map(({ time, done }) => Math.abs((time - begin) / 3000 - done)))).toBeLessThan(0.05);
});

test('LOOK-6 for a visitor who wants less motion a trike jumps to its next point', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  let point = between(0.25);
  await openWith(page, () => [{ id: '1', type: 'regular', point }]);
  const trike = onTheMap(page, 'Regular trike');
  const start = middle(await box(trike));

  point = between(0.75);
  const frames = await record(trike, 4);

  expect(distance(start, frames.at(-1)!)).toBeGreaterThan(100);
  expect(new Set(frames.map(({ x, y }) => `${x} ${y}`)).size).toBe(2);
});

test('LOOK-6 a trike that has not moved does not glide when the stops come after it', async ({ page }) => {
  let sendStops = () => {};
  const wait = new Promise<void>((done) => { sendStops = done; });
  await page.route('**/api/stops', async (route) => {
    await wait;
    await route.continue();
  });
  await openWith(page, () => [{ id: '1', type: 'regular', point: pointOf(BATTERY_STOP) }]);
  const trike = onTheMap(page, 'Regular trike');
  const start = middle(await box(trike));

  const recording = record(trike, 2);
  sendStops();
  const frames = await recording;

  // Now that the page knows the stop, the trike stands above it.
  expect(distance(start, frames.at(-1)!)).toBeGreaterThan(10);
  expect(new Set(frames.map(({ x, y }) => `${x} ${y}`)).size).toBeLessThanOrEqual(2);
});

test('LOOK-6 when the map zooms, a gliding trike is at its point at once', async ({ page }) => {
  let point = between(0.25);
  await openWith(page, () => [{ id: '1', type: 'regular', point }]);
  const trike = onTheMap(page, 'Regular trike');
  const start = middle(await box(trike));

  point = between(0.5);
  await expect.poll(async () => distance(start, middle(await box(trike)))).toBeGreaterThan(5);
  const stop = onTheMap(page, BATTERY_STOP);
  const before = middle(await box(stop));
  await map(page).getByRole('button', { name: 'Zoom out' }).click();
  // The map starts to zoom only a moment after the click.
  await expect.poll(async () => distance(before, middle(await box(stop)))).toBeGreaterThan(5);
  await atRest(page);

  // Otherwise the rest of its way, still as long as before the zoom, would now lead right across the city.
  const [north, south] = await Promise.all(LONG_PAIR.map(async (name) => middle(await box(onTheMap(page, name)))));
  expect(distance(middle(await box(trike)), { x: (north.x + south.x) / 2, y: (north.y + south.y) / 2 })).toBeLessThan(2);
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
