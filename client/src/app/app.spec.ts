import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';
import { Person } from './sign-in/session';

describe('App', () => {
  const north = { latitude: 16.05, longitude: 120.33 };
  const east = { latitude: 16.04, longitude: 120.34 };
  const stops = [
    { id: 'north', name: 'North', point: north },
    { id: 'east', name: 'East <b>side</b>', point: east },
  ];
  const trikes = [
    { id: '1', type: 'regular', point: north },
    { id: '2', type: 'e-trike', point: north },
    { id: '3', type: 'regular', point: east },
  ];

  let fixture: ComponentFixture<App>;
  let api: HttpTestingController;

  const page = () => fixture.nativeElement as HTMLElement;
  const map = () => page().querySelector('[role="region"][aria-label="Map"]');
  const onTheMap = (name: string) =>
    [...(map()?.querySelectorAll('[role="img"]') ?? [])].filter((image) => image.getAttribute('aria-label') === name);
  const button = (name: string) => [...page().querySelectorAll('button')].find((b) => b.textContent.trim() === name);
  const notice = () => page().querySelector('[role="alert"]');
  const answer = (url: string, body: object | null) => {
    const request = api.expectOne({ method: 'GET', url });
    if (body) {
      request.flush(body);
    } else {
      request.flush(null, { status: 503, statusText: 'Service Unavailable' });
    }
  };

  const open = async () => {
    TestBed.configureTestingModule({ providers: [provideHttpClientTesting(), provideRouter(routes)] });
    await TestBed.inject(Router).navigateByUrl('/');
    api = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    answer('/api/about', { name: 'TrikeGo', version: '0.1.0' });
    // Nobody is signed in.
    api.match('/api/auth/me').forEach((request) => request.flush(null, { status: 204, statusText: 'No Content' }));
  };

  const threeSecondsLater = () => {
    vi.advanceTimersByTime(3000);
    fixture.detectChanges();
  };

  beforeEach(async () => {
    // The browser of these tests has no layout, so nothing ever changes its size.
    vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
    vi.spyOn(console, 'error');
    // Only the timer with which the page asks again is fake. Angular's own ones go on.
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    await open();
    answer('/api/stops', stops);
  });

  afterEach(() => {
    // Angular only logs an error that happens while the map is drawn.
    expect(console.error).not.toHaveBeenCalled();
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('M2a-5 keeps the map and shows an error with "Try again" when the trikes cannot be read', async () => {
    answer('/api/map/trikes', null);
    await fixture.whenStable();

    expect(map()).not.toBeNull();
    expect(onTheMap('North')).toHaveLength(1);
    expect(page().querySelector('[role="alert"]')?.textContent).toContain('That did not work');
    expect(button('Try again')).toBeDefined();
  });

  it('M2a-5 asks again only for the trikes and then shows them on the same map', async () => {
    answer('/api/map/trikes', null);
    await fixture.whenStable();
    const before = map();

    button('Try again')!.click();
    fixture.detectChanges();
    answer('/api/map/trikes', trikes);
    api.verify();
    await fixture.whenStable();

    expect(map()).toBe(before);
    expect(onTheMap('Regular trike')).toHaveLength(2);
    expect(page().querySelector('[role="alert"]')).toBeNull();
  });

  it('M2a-5 keeps the map when the stops cannot be read, and shows everything after "Try again"', async () => {
    TestBed.resetTestingModule();
    await open();
    answer('/api/stops', null);
    answer('/api/map/trikes', trikes);
    await fixture.whenStable();
    // The map shows the city, not an empty area.
    expect(map()!.querySelector('img[src^="https://tile.openstreetmap.org/"]')).not.toBeNull();

    button('Try again')!.click();
    fixture.detectChanges();
    answer('/api/stops', stops);
    api.verify();
    await fixture.whenStable();

    expect(onTheMap('North')).toHaveLength(1);
    expect(onTheMap('Regular trike')).toHaveLength(2);
    expect(page().querySelector('[role="alert"]')).toBeNull();
  });

  it('LOOK-7 shows stops and trikes as images with a name', async () => {
    answer('/api/map/trikes', trikes);
    await fixture.whenStable();

    expect(onTheMap('North')).toHaveLength(1);
    expect(onTheMap('Regular trike')).toHaveLength(2);
    expect(onTheMap('E-trike')).toHaveLength(1);
  });

  it('LOOK-7 draws a trike over the names of the stops', async () => {
    answer('/api/map/trikes', trikes);
    await fixture.whenStable();

    // Both stand at the same place. Leaflet stacks its markers by the z-index of their outer elements.
    const [stop, trike] = [...onTheMap('North'), ...onTheMap('E-trike')].map((marker) => Number(marker.parentElement!.style.zIndex));

    expect(trike).toBeGreaterThan(stop!);
  });

  it('LOOK-7 shows the name of a stop as text, never as HTML', async () => {
    answer('/api/map/trikes', trikes);
    await fixture.whenStable();

    const [stop] = onTheMap('East <b>side</b>');

    expect(stop?.textContent).toBe('East <b>side</b>');
  });

  it('M2b-1 asks the server for the trikes every 3 seconds, and only for them', async () => {
    answer('/api/map/trikes', trikes);
    await fixture.whenStable();

    for (let round = 0; round < 3; round++) {
      vi.advanceTimersByTime(2999);
      fixture.detectChanges();
      api.expectNone('/api/map/trikes');

      vi.advanceTimersByTime(1);
      fixture.detectChanges();
      answer('/api/map/trikes', trikes);
      api.verify();
      await fixture.whenStable();
    }
  });

  it('M2b-1, LOOK-6 each trike keeps its picture on the map, also when the next answer has another order', async () => {
    answer('/api/map/trikes', trikes);
    await fixture.whenStable();
    const pictures = () => trikes.map(({ id }) =>
      [...onTheMap('Regular trike'), ...onTheMap('E-trike')].find((picture) => picture.id === `trike-${id}`));
    const before = pictures();
    expect(new Set(before).size).toBe(3);

    threeSecondsLater();
    answer('/api/map/trikes', [...trikes].reverse().map((trike) => ({ ...trike, point: { latitude: 16.045, longitude: 120.335 } })));
    await fixture.whenStable();

    pictures().forEach((picture, index) => expect(picture).toBe(before[index]));
    expect(onTheMap('Regular trike')).toHaveLength(2);
    expect(onTheMap('E-trike')).toHaveLength(1);
  });

  it('M2b-1 a trike that is no longer in the answer leaves the map, and a new one appears', async () => {
    answer('/api/map/trikes', trikes);
    await fixture.whenStable();

    threeSecondsLater();
    answer('/api/map/trikes', [trikes[0], { id: '4', type: 'e-trike', point: east }]);
    await fixture.whenStable();

    expect([...onTheMap('Regular trike'), ...onTheMap('E-trike')].map((picture) => picture.id)).toEqual(['trike-1', 'trike-4']);
  });

  it('M2b-1 the last trikes stay when a later answer does not come, and the notice goes away by itself', async () => {
    answer('/api/map/trikes', trikes);
    await fixture.whenStable();

    threeSecondsLater();
    answer('/api/map/trikes', null);
    await fixture.whenStable();

    expect(onTheMap('Regular trike')).toHaveLength(2);
    expect(notice()?.textContent).toContain('That did not work');

    threeSecondsLater();
    answer('/api/map/trikes', trikes);
    await fixture.whenStable();

    expect(onTheMap('Regular trike')).toHaveLength(2);
    expect(notice()).toBeNull();
  });

  it('M2b-1 the trikes appear by themselves when only the first answer has failed', async () => {
    answer('/api/map/trikes', null);
    await fixture.whenStable();
    expect(notice()).not.toBeNull();

    threeSecondsLater();
    // Nobody has pressed a button, so nothing blinks.
    expect(page().textContent).not.toContain('One moment');
    answer('/api/map/trikes', trikes);
    await fixture.whenStable();

    expect(onTheMap('Regular trike')).toHaveLength(2);
    expect(notice()).toBeNull();
  });

  it('M3a-4, ACCESS-4 when somebody else signs in in the same browser, the page says so, and the map stays', async () => {
    const ana: Person = { id: '1', name: 'Ana S.', role: 'passenger' };
    const edgar: Person = { id: '4', name: 'Edgar P.', role: 'driver' };
    const heading = () => page().querySelector('h1')?.textContent.trim();
    const fifteenSecondsLater = async (person: Person) => {
      vi.advanceTimersByTime(15_000);
      fixture.detectChanges();
      answer('/api/map/trikes', trikes);
      answer('/api/auth/me', person);
      await fixture.whenStable();
    };
    answer('/api/map/trikes', trikes);
    await fixture.whenStable();
    const before = map();
    await fifteenSecondsLater(ana);
    expect(heading()).toBe('Book a tricycle in Dagupan');
    expect(page().textContent).toContain('Signed in as Ana S.');

    await fifteenSecondsLater(edgar);

    expect(heading()).toBe('You are now signed in as Edgar P.');
    // Nobody has pressed a button, so the page leads keyboard and screen reader to the message.
    expect(document.activeElement).toBe(page().querySelector('h1'));
    expect(page().textContent).not.toContain('Ana S.');
    expect(map()).toBe(before);

    button('Continue')!.click();
    fixture.detectChanges();
    answer('/api/about', { name: 'TrikeGo', version: '0.1.0' });
    await fixture.whenStable();

    expect(heading()).toBe('Book a tricycle in Dagupan');
    expect(page().textContent).toContain('Signed in as Edgar P.');
    expect(map()).toBe(before);
    // A double tap on "Continue" does not press the next button too (LOOK-2).
    expect(button('Sign out')!.getAttribute('aria-disabled')).toBe('true');
    // "Continue" is gone, so the keyboard goes on from the heading (LOOK-4).
    expect(document.activeElement).toBe(page().querySelector('h1'));
  });

  it('LOOK-4 the heading of the panel gets the focus when a pressed button is gone, and only then', async () => {
    const signIn = () => button('Sign in as passenger')!;
    const login = () => api.expectOne({ method: 'POST', url: '/api/auth/login' });
    answer('/api/map/trikes', trikes);
    await fixture.whenStable();

    signIn().focus();
    signIn().click();
    login().flush(null, { status: 503, statusText: 'Service Unavailable' });
    await expect.poll(() => notice()).not.toBeNull();
    await expect.poll(() => signIn().getAttribute('aria-disabled')).toBe('false');
    expect(document.activeElement).toBe(signIn());

    signIn().click();
    login().flush({ id: '1', name: 'Ana S.', role: 'passenger' });
    await expect.poll(() => button('Sign out')).toBeDefined();
    expect(document.activeElement).toBe(page().querySelector('h1'));
  });

  it('LOOK-4 after "Try again" the heading gets the focus as soon as the notice is gone', async () => {
    const tryAgain = () => {
      button('Try again')!.focus();
      button('Try again')!.click();
      fixture.detectChanges();
    };
    answer('/api/map/trikes', null);
    await fixture.whenStable();

    // The answer takes a moment. Until then the notice stays, and so does the focus.
    tryAgain();
    await new Promise((later) => setTimeout(later, 50));
    expect(document.activeElement).toBe(button('Try again'));
    answer('/api/map/trikes', trikes);
    await fixture.whenStable();
    expect(notice()).toBeNull();
    expect(document.activeElement).toBe(page().querySelector('h1'));

    await expect.poll(() => button('Sign in as passenger')!.getAttribute('aria-disabled')).toBe('false');
    button('Sign in as passenger')!.click();
    api.expectOne('/api/auth/login').flush(null, { status: 503, statusText: 'Service Unavailable' });
    await expect.poll(() => button('Try again')?.getAttribute('aria-disabled')).toBe('false');

    // The notice goes away before the answer comes.
    tryAgain();
    expect(notice()).toBeNull();
    expect(document.activeElement).toBe(page().querySelector('h1'));
  });

  it('LOOK-4 the heading also gets the focus when its button goes away without a press, but never takes it from the map', async () => {
    const ask = async (person: Person | null) => {
      vi.advanceTimersByTime(15_000);
      fixture.detectChanges();
      answer('/api/map/trikes', trikes);
      api.expectOne('/api/auth/me').flush(person, person ? {} : { status: 204, statusText: 'No Content' });
      await fixture.whenStable();
    };
    answer('/api/map/trikes', trikes);
    await fixture.whenStable();

    button('Sign in as passenger')!.focus();
    await ask({ id: '1', name: 'Ana S.', role: 'passenger' });
    expect(button('Sign out')).toBeDefined();
    expect(document.activeElement).toBe(page().querySelector('h1'));

    button('Sign out')!.focus();
    (map() as HTMLElement).focus();
    await ask(null);
    expect(button('Sign in as passenger')).toBeDefined();
    expect(document.activeElement).toBe(map());
  });
});
