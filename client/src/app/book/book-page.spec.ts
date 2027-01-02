import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { App } from '../app';
import { routes } from '../app.routes';
import { Person } from '../sign-in/session';

describe('Booking page', () => {
  const ana: Person = { id: '1', name: 'Ana S.', role: 'passenger' };
  const edgar: Person = { id: '4', name: 'Edgar P.', role: 'driver' };
  const nobody = null;
  const stops = [
    { id: 'north', name: 'North', point: { latitude: 16.075, longitude: 120.337 } },
    { id: 'middle', name: 'Middle', point: { latitude: 16.05, longitude: 120.337 } },
    { id: 'south', name: 'South', point: { latitude: 16.025, longitude: 120.337 } },
  ];
  // No tariff gives these amounts, and they do not even add up. So the page can only have them from the server.
  const byDay = {
    metres: 12_345,
    line: stops.map(({ point }) => point),
    price: { first: 41, extraKilometres: 7, extra: 23, nightPercent: 0, night: 0, total: 99 },
    cityTime: '14:00',
  };
  const atNight = {
    ...byDay,
    price: { first: 41, extraKilometres: 0, extra: 0, nightPercent: 10, night: 5, total: 47 },
    cityTime: '22:40',
  };
  /** On the map about 15 px east of Middle. So some clicks are within reach of both. */
  const beside = { id: 'beside', name: 'Beside', point: { latitude: 16.05, longitude: 120.339 } };
  const failure = { status: 503, statusText: 'Service Unavailable' };
  const empty = { status: 204, statusText: 'No Content' };
  const nothingChosen = 'Choose pickup and drop-off, in the lists or on the map';

  let fixture: ComponentFixture<App>;
  let api: HttpTestingController;
  /** The time of the last click on the map, in milliseconds. */
  let clickedAt: number;
  /** Tells the map that it has another size. */
  let resize: () => void;

  const page = () => fixture.nativeElement as HTMLElement;
  const panel = () => page().querySelector('main')!;
  const heading = () => panel().querySelector('h1')?.textContent.trim();
  const button = (name: string) => [...panel().querySelectorAll('button')].find((b) => b.textContent.trim() === name);
  const notice = () => panel().querySelector('[role="alert"]');
  /** What stands in the place of the large figure. */
  const figure = () => panel().querySelector('[role="status"]')?.textContent.trim();
  const priceParts = () => [...panel().querySelectorAll('[aria-label="Price parts"] li')]
    .map((part) => part.textContent.replace(/\s+/g, ' ').trim());
  const list = (label: string) =>
    [...panel().querySelectorAll('label')].find((l) => l.textContent.trim() === label)!.control as HTMLSelectElement;
  const chosen = () => ['Pickup', 'Drop-off'].map((label) => list(label).selectedOptions[0]?.text);
  const onTheMap = (name: string) =>
    [...page().querySelectorAll('[role="region"][aria-label="Map"] [role="img"]')].find((image) => image.getAttribute('aria-label') === name);

  const choose = (label: string, stop: string) => {
    const field = list(label);
    field.value = [...field.options].find((option) => option.text === stop)!.value;
    field.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();
  };
  const choosePeople = (people: number) => {
    const fields = [...panel().querySelectorAll<HTMLInputElement>('[role="radiogroup"] input[type="radio"]')];
    fields.find((field) => field.labels![0]!.textContent.trim() === `${people}`)!.click();
    fixture.detectChanges();
  };
  /**
   * Clicks so many pixels right of something on the map. These tests have no layout, but Leaflet moves
   * a marker to its place with a transform.
   */
  const click = (name: string, { right = 0, after = 1000 } = {}) => {
    const marker = onTheMap(name)!.parentElement!;
    const { m41: x, m42: y } = new DOMMatrix(marker.style.transform);
    const event = new MouseEvent('click', { bubbles: true, clientX: x + right, clientY: y });
    clickedAt += after;
    Object.defineProperty(event, 'timeStamp', { value: clickedAt });
    marker.dispatchEvent(event);
    fixture.detectChanges();
  };
  /** Presses a button once it no longer rests. */
  const press = async (name: string) => {
    await expect.poll(() => button(name)?.getAttribute('aria-disabled')).toBe('false');
    button(name)!.focus();
    button(name)!.click();
    fixture.detectChanges();
  };

  /** The questions for a price that still wait for an answer. */
  const questions = () => api.match(({ url }) => url === '/api/fares/estimate').filter(({ cancelled }) => !cancelled);
  const question = () => {
    const open = questions();
    expect(open).toHaveLength(1);
    return open[0]!;
  };
  const answer = async (estimate: object | null) => {
    question().flush(estimate, estimate ? {} : failure);
    await fixture.whenStable();
  };
  const command = (url: string) => api.expectOne({ method: 'POST', url });
  /** Answers everything else that the page has asked for. */
  const answerOthers = (person: Person | null) => {
    api.match('/api/map/trikes').forEach((request) => request.flush([]));
    api.match('/api/about').forEach((request) => request.flush({ name: 'TrikeGo', version: '0.1.0' }));
    api.match('/api/auth/me').forEach((request) => request.flush(person, person ? {} : empty));
  };
  const later = (milliseconds: number, person: Person | null = ana) => {
    vi.advanceTimersByTime(milliseconds);
    fixture.detectChanges();
    answerOthers(person);
  };

  /** Opens an address in a browser in which this person is signed in. */
  const open = async (address: string, person: Person | null, city = stops) => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideHttpClientTesting(), provideRouter(routes)] });
    api = TestBed.inject(HttpTestingController);
    await TestBed.inject(Router).navigateByUrl(address);
    fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    api.expectOne('/api/stops').flush(city);
    // One answer can lead to the next question: without a passenger the start page opens and asks for the version.
    while (!fixture.isStable()) {
      answerOthers(person);
      await new Promise((goOn) => setTimeout(goOn));
    }
  };

  beforeEach(() => {
    vi.stubGlobal('ResizeObserver', class {
      constructor(callback: () => void) { resize = callback; }
      observe() {}
      disconnect() {}
    });
    // Without a size the map would put all stops on one point.
    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(400);
    vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(600);
    vi.spyOn(console, 'error');
    // Only the timers with which the page asks again are fake. Angular's own ones go on.
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    clickedAt = 0;
  });

  afterEach(() => {
    // Angular only logs an error that happens while the map is drawn.
    expect(console.error).not.toHaveBeenCalled();
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  describe('for a passenger', () => {
    beforeEach(() => open('/book', ana));

    it('M3b-3, FARE-5 shows the amount and the price parts of the server', async () => {
      expect(heading()).toBe('Where to?');
      expect(figure()).toBe(nothingChosen);

      choose('Pickup', 'North');
      choose('Drop-off', 'South');
      choosePeople(2);
      expect(Object.fromEntries(new URL(question().request.urlWithParams, 'http://localhost').searchParams))
        .toEqual({ pickup: 'north', dropOff: 'south', people: '2' });
      // Any change is a new question. So this one is asked again with the same people.
      choosePeople(3);
      choosePeople(2);
      await answer(byDay);

      expect(heading()).toBe('Where to?');
      expect(figure()).toBe('PHP 99');
      expect(priceParts()).toEqual(['First 2 km, 2 people PHP 41', '7 extra km PHP 23']);
      expect(panel().textContent).toContain('12,345 m');
      expect(panel().textContent).not.toContain('Dagupan time');
    });

    it('M3b-3, FARE-5 at night shows the city time and "+10%"', async () => {
      choose('Pickup', 'North');
      choose('Drop-off', 'South');
      await answer(atNight);

      expect(figure()).toBe('PHP 47');
      expect(priceParts()).toEqual(['First 2 km, 1 person PHP 41', 'Dagupan time 22:40, night rate +10% PHP 5']);
    });

    it('M3b-3 says "One moment" until the price is there', async () => {
      choose('Pickup', 'North');
      choose('Drop-off', 'South');

      expect(heading()).toBe('Where to?');
      expect(figure()).toBe('One moment');
      expect(priceParts()).toEqual([]);

      await answer(byDay);

      expect(figure()).toBe('PHP 99');
      expect(panel().textContent).not.toContain('One moment');
    });

    it('M3b-3 shows an error with "Try again" when the price does not come, and asks once more', async () => {
      choose('Pickup', 'North');
      choose('Drop-off', 'South');
      expect(notice()).toBeNull();
      await answer(null);

      expect(heading()).toBe('Where to?');
      expect(figure()).toBe('No price right now');
      expect(notice()!.textContent).toContain('That did not work');
      expect(chosen()).toEqual(['North', 'South']);

      await press('Try again');
      expect(figure()).toBe('One moment');
      await answer(byDay);

      expect(figure()).toBe('PHP 99');
      expect(notice()).toBeNull();
    });

    it('LIVE-3 asks for the price again every minute, and the old one stays until the answer comes', async () => {
      choose('Pickup', 'North');
      choose('Drop-off', 'South');
      await answer(byDay);

      later(59_999);
      expect(questions()).toEqual([]);
      later(1);
      expect(figure()).toBe('PHP 99');
      await answer(atNight);

      expect(figure()).toBe('PHP 47');
    });

    it('M3b-3 an old price goes away when the new one does not come, and the notice goes away with the next answer', async () => {
      choose('Pickup', 'North');
      choose('Drop-off', 'South');
      await answer(byDay);

      later(60_000);
      await answer(null);
      expect(figure()).toBe('No price right now');
      expect(priceParts()).toEqual([]);
      expect(onTheMap('Trip')).toBeUndefined();
      expect(notice()).not.toBeNull();

      later(60_000);
      await answer(byDay);
      expect(figure()).toBe('PHP 99');
      expect(notice()).toBeNull();
    });

    it('LIVE-3 asks for the price at once when its tab becomes visible', async () => {
      choose('Pickup', 'North');
      choose('Drop-off', 'South');
      await answer(byDay);

      document.dispatchEvent(new Event('visibilitychange'));
      later(0);
      await answer(atNight);

      expect(figure()).toBe('PHP 47');
    });

    it('M3b-3 asks for no price while a stop is missing, and none for the same stop twice', () => {
      choose('Pickup', 'North');
      expect(figure()).toBe(nothingChosen);

      choose('Drop-off', 'North');
      expect(figure()).toBe('Pickup and drop-off are the same stop');
      expect(chosen()).toEqual(['North', 'North']);

      later(60_000);
      expect(questions()).toEqual([]);
    });

    it('M3b-4, LOOK-8 the lists and two clicks on the map set the same two stops', async () => {
      choose('Pickup', 'North');
      choose('Drop-off', 'South');
      const withTheLists = question().request.urlWithParams;
      expect(onTheMap('Pickup: North')).toBeDefined();
      expect(onTheMap('Drop-off: South')).toBeDefined();

      await open('/book', ana);
      expect(chosen()).toEqual(['Choose a stop', 'Choose a stop']);
      click('North');
      expect(chosen()).toEqual(['North', 'Choose a stop']);
      click('South');

      expect(chosen()).toEqual(['North', 'South']);
      expect(question().request.urlWithParams).toBe(withTheLists);
      expect(onTheMap('Pickup: North')).toBeDefined();
      expect(onTheMap('Drop-off: South')).toBeDefined();
    });

    it('M3b-4, LOOK-8 the third click starts again with the pickup', async () => {
      click('North');
      click('South');
      await answer(byDay);
      expect(onTheMap('Trip')).toBeDefined();

      click('Middle');

      expect(chosen()).toEqual(['Middle', 'Choose a stop']);
      expect(figure()).toBe(nothingChosen);
      expect(onTheMap('Pickup: Middle')).toBeDefined();
      expect(onTheMap('North')).toBeDefined();
      expect(onTheMap('South')).toBeDefined();
      expect(onTheMap('Trip')).toBeUndefined();
    });

    it('LOOK-8 a click sets the stop that has not been chosen in its list', () => {
      choose('Drop-off', 'South');

      click('North');

      expect(chosen()).toEqual(['North', 'South']);
    });

    it('LOOK-8 as long as one stop is missing, a click on the chosen one changes nothing', () => {
      click('North');
      click('Pickup: North');
      expect(chosen()).toEqual(['North', 'Choose a stop']);

      choose('Pickup', 'Choose a stop');
      choose('Drop-off', 'South');
      click('Drop-off: South');
      expect(chosen()).toEqual(['Choose a stop', 'South']);
    });

    it('LOOK-8 a double click counts once', () => {
      click('North');
      click('South');
      click('Drop-off: South', { after: 200 });
      expect(chosen()).toEqual(['North', 'South']);

      // No double click any more: a third one.
      click('Drop-off: South');
      expect(chosen()).toEqual(['South', 'Choose a stop']);
    });

    it('LOOK-8 a double click counts once, also when the map changes its height in between', () => {
      const top = (name: string) => new DOMMatrix(onTheMap(name)!.parentElement!.style.transform).m42;
      const changeHeight = (height: number) => {
        vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(height);
        resize();
        fixture.detectChanges();
      };
      click('North');
      const place = top('Middle');

      // On a phone the second stop makes the panel higher and so the map lower. Then another stop lies under the finger.
      click('Middle');
      changeHeight(350);
      expect(Math.abs(top('South') - place)).toBeLessThan(5);
      click('South', { after: 200 });
      expect(chosen()).toEqual(['North', 'Middle']);

      // The third click leads the other way.
      click('South');
      changeHeight(600);
      expect(Math.abs(top('Middle') - place)).toBeLessThan(5);
      click('Middle', { after: 200 });
      expect(chosen()).toEqual(['South', 'Choose a stop']);
    });

    it('LOOK-8 two clicks are a double click when they are less than 500 ms and at most 22 px apart', async () => {
      await open('/book', ana, [...stops, beside]);

      click('Middle');
      click('Pickup: Middle', { right: 22, after: 499 });
      expect(chosen()).toEqual(['Middle', 'Choose a stop']);
      click('Pickup: Middle', { right: 22, after: 500 });
      expect(chosen()).toEqual(['Middle', 'Beside']);

      click('Pickup: Middle');
      expect(chosen()).toEqual(['Middle', 'Choose a stop']);
      click('Pickup: Middle', { right: 23, after: 100 });
      expect(chosen()).toEqual(['Middle', 'Beside']);
    });

    it('LOOK-8 a click counts for a stop up to 22 px away, and elsewhere it does nothing', () => {
      click('North', { right: 23 });
      expect(chosen()).toEqual(['Choose a stop', 'Choose a stop']);

      click('North', { right: 22 });
      expect(chosen()).toEqual(['North', 'Choose a stop']);
    });

    it('LOOK-8 where two stops are close together, the nearer one counts', async () => {
      await open('/book', ana, [...stops, beside]);

      click('Beside', { right: -3 });
      click('Middle', { right: 3 });

      expect(chosen()).toEqual(['Beside', 'Middle']);
    });

    it('LOOK-8 both signs lie over the other stops and the trikes', async () => {
      vi.advanceTimersByTime(3_000);
      fixture.detectChanges();
      api.expectOne('/api/map/trikes').flush([{ id: 'trike', type: 'regular', point: stops[2]!.point }]);
      await fixture.whenStable();
      click('North');
      click('Middle');

      // Leaflet stacks its markers by the z-index of their outer elements.
      const [pickup, dropOff, ...others] = ['Pickup: North', 'Drop-off: Middle', 'South', 'Regular trike']
        .map((name) => Number(onTheMap(name)!.parentElement!.style.zIndex));

      expect(Math.min(pickup!, dropOff!)).toBeGreaterThan(Math.max(...others));
    });

    it('LOOK-8 after signing out the start page appears, and the trip is no longer on the map', async () => {
      click('North');
      click('South');
      await answer(byDay);
      expect(panel().textContent).toContain('Signed in as Ana S.');

      await press('Sign out');
      command('/api/auth/logout').flush(null, empty);
      await expect.poll(() => heading()).toBe('Book a tricycle in Dagupan');

      expect(button('Sign in as passenger')).toBeDefined();
      expect(onTheMap('Trip')).toBeUndefined();
      expect(onTheMap('Pickup: North')).toBeUndefined();
      expect(onTheMap('North')).toBeDefined();
      // The start page does nothing with a click on a stop.
      click('North');
      expect(onTheMap('North')).toBeDefined();
    });

    it('ACCESS-4 when somebody else has signed in, the trip of the first person is no longer on the map', async () => {
      click('North');
      click('South');
      await answer(byDay);

      later(15_000, edgar);
      await fixture.whenStable();

      expect(heading()).toBe('You are now signed in as Edgar P.');
      expect(onTheMap('Trip')).toBeUndefined();
      expect(onTheMap('Pickup: North')).toBeUndefined();
      expect(onTheMap('North')).toBeDefined();

      // A driver has no page of their own yet.
      await press('Continue');
      await expect.poll(() => TestBed.inject(Router).url).toBe('/');
      expect(heading()).toBe('Book a tricycle in Dagupan');
    });
  });

  it('M3b-4 signing in as passenger leads to the booking page', async () => {
    await open('/', nobody);
    expect(heading()).toBe('Book a tricycle in Dagupan');

    await press('Sign in as passenger');
    command('/api/auth/login').flush(ana);

    await expect.poll(() => heading()).toBe('Where to?');
    expect(TestBed.inject(Router).url).toBe('/book');
    expect(document.activeElement).toBe(panel().querySelector('h1'));
  });

  it('M3b-4 "Try again" after a failed sign-in leads there too', async () => {
    await open('/', nobody);
    await press('Sign in as passenger');
    command('/api/auth/login').flush(null, failure);
    await expect.poll(() => notice()).not.toBeNull();

    await press('Try again');
    command('/api/auth/login').flush(ana);

    await expect.poll(() => heading()).toBe('Where to?');
    expect(TestBed.inject(Router).url).toBe('/book');
  });

  it('M3b-4 a passenger finds the way from the start page with "Choose a trip"', async () => {
    await open('/', ana);
    expect(panel().textContent).toContain('Signed in as Ana S.');

    await press('Choose a trip');

    await expect.poll(() => heading()).toBe('Where to?');
    expect(TestBed.inject(Router).url).toBe('/book');
  });

  it('M3b-4, ACCESS-4 "Continue" leads a passenger to the booking page', async () => {
    await open('/', edgar);
    expect(button('Choose a trip')).toBeUndefined();

    later(15_000, ana);
    await fixture.whenStable();
    expect(heading()).toBe('You are now signed in as Ana S.');
    await press('Continue');

    await expect.poll(() => heading()).toBe('Where to?');
    expect(TestBed.inject(Router).url).toBe('/book');
  });

  it.each([['nobody', nobody], ['a driver', edgar]])('M3b-4 at /book %s sees the start page', async (_, person) => {
    await open('/book', person);

    expect(heading()).toBe('Book a tricycle in Dagupan');
    expect(button(person ? 'Sign out' : 'Sign in as passenger')).toBeDefined();
  });

  it('M3b-4 keeps the form until it is known who is signed in', async () => {
    TestBed.configureTestingModule({ providers: [provideHttpClientTesting(), provideRouter(routes)] });
    api = TestBed.inject(HttpTestingController);
    await TestBed.inject(Router).navigateByUrl('/book');
    fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    expect(heading()).toBe('Where to?');
    expect(panel().textContent).not.toContain('Signed in as');

    api.expectOne('/api/auth/me').flush(null, failure);
    await expect.poll(() => notice()).not.toBeNull();
    expect(heading()).toBe('Where to?');
  });
});
