import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { routes } from '../app.routes';
import { Person } from '../sign-in/session';
import { StartPage } from './start-page';

describe('Start page', () => {
  const ana: Person = { id: '1', name: 'Ana S.', role: 'passenger' };

  let fixture: ComponentFixture<StartPage>;
  let api: HttpTestingController;

  const page = () => fixture.nativeElement as HTMLElement;
  const heading = () => page().querySelector('h1')?.textContent.trim();
  const button = (name: string) =>
    [...page().querySelectorAll('button')].find((b) => b.textContent.trim() === name);
  const aboutRequest = () => api.expectOne({ method: 'GET', url: '/api/about' });
  const command = (url: string) => api.expectOne({ method: 'POST', url });
  const failure = { status: 503, statusText: 'Service Unavailable' };
  const empty = { status: 204, statusText: 'No Content' };

  /** Presses a button once it no longer rests. */
  const press = async (name: string) => {
    await expect.poll(() => button(name)?.getAttribute('aria-disabled')).not.toBe('true');
    button(name)!.click();
    fixture.detectChanges();
  };

  /** Lets the page ask once more who is signed in. The answer is empty when nobody is. */
  const askAgain = () => {
    vi.advanceTimersByTime(15_000);
    fixture.detectChanges();
    api.match('/api/map/trikes').forEach((request) => request.flush([]));
    return api.expectOne({ method: 'GET', url: '/api/auth/me' });
  };

  const open = () => {
    TestBed.configureTestingModule({ providers: [provideHttpClientTesting(), provideRouter(routes)] });
    api = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(StartPage);
    fixture.detectChanges();
  };

  beforeEach(async () => {
    // Only the timer with which the page asks again is fake. Angular's own ones go on.
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    open();
    api.expectOne('/api/stops').flush([]);
    api.expectOne('/api/map/trikes').flush([]);
    // Nobody is signed in.
    api.match('/api/auth/me').forEach((request) => request.flush(null, empty));
  });

  afterEach(() => vi.useRealTimers());

  it('M1-6 shows the text from the API', async () => {
    aboutRequest().flush({ name: 'Name from the server', version: '9.8.7' });
    await fixture.whenStable();

    expect(heading()).toBe('Book a tricycle in Dagupan');
    expect(page().textContent).toContain('Name from the server 9.8.7');
  });

  it('M1-6 says "One moment" until the text has come', async () => {
    expect(heading()).toBe('Book a tricycle in Dagupan');
    expect(page().textContent).toContain('One moment');

    aboutRequest().flush({ name: 'Name from the server', version: '9.8.7' });
    await fixture.whenStable();

    expect(page().textContent).not.toContain('One moment');
  });

  it('LOOK-2 heading and main button are there before any answer has come', () => {
    TestBed.resetTestingModule();
    open();

    expect(heading()).toBe('Book a tricycle in Dagupan');
    expect(button('Sign in as passenger')).toBeDefined();
    expect(page().textContent).toContain('One moment');
  });

  it('M1-6 shows an error with "Try again" when the call fails', async () => {
    aboutRequest().flush(null, { status: 503, statusText: 'Service Unavailable' });
    await fixture.whenStable();

    expect(heading()).toBe('Book a tricycle in Dagupan');
    expect(page().textContent).toContain('That did not work');
    expect(button('Try again')).toBeDefined();
  });

  it('M1-6 asks the server once more after "Try again"', async () => {
    expect(button('Try again')).toBeUndefined();
    aboutRequest().flush(null, { status: 503, statusText: 'Service Unavailable' });
    await fixture.whenStable();

    button('Try again')!.click();
    fixture.detectChanges();
    aboutRequest().flush({ name: 'Name from the server', version: '9.8.7' });
    await fixture.whenStable();

    expect(page().textContent).toContain('Name from the server 9.8.7');
    expect(page().textContent).not.toContain('That did not work');
  });

  it('M2b-1 does not say "One moment" while it asks for the trikes again', async () => {
    aboutRequest().flush({ name: 'Name from the server', version: '9.8.7' });
    await fixture.whenStable();

    vi.advanceTimersByTime(3000);
    fixture.detectChanges();

    const [again] = api.match('/api/map/trikes');
    expect(again).toBeDefined();
    expect(page().textContent).not.toContain('One moment');
  });

  describe('when the text from the API has come', () => {
    beforeEach(async () => {
      aboutRequest().flush({ name: 'TrikeGo', version: '0.1.0' });
      await fixture.whenStable();
    });

    it('LOOK-2 the main button signs in as passenger with one click', async () => {
      await press('Sign in as passenger');
      const request = command('/api/auth/login');
      expect(request.request.body).toEqual({ userName: 'passenger1', password: 'Trike-demo-1' });
      expect(page().textContent).toContain('One moment');
      request.flush(ana);

      await expect.poll(() => page().textContent).toContain('Signed in as Ana S.');
      expect(heading()).toBe('Book a tricycle in Dagupan');
      expect(button('Sign in as passenger')).toBeUndefined();
      expect(page().textContent).not.toContain('One moment');
    });

    it('ACCESS-4 somebody who is signed in sees their name and can sign out', async () => {
      askAgain().flush(ana);
      await fixture.whenStable();
      expect(page().textContent).toContain('Signed in as Ana S.');

      await press('Sign out');
      command('/api/auth/logout').flush(null, empty);

      await expect.poll(() => button('Sign in as passenger')).toBeDefined();
      expect(page().textContent).not.toContain('Signed in as');
    });

    it('M3a-3 shows the notice when a sign-in or a sign-out fails, and "Try again" repeats it', async () => {
      await press('Sign in as passenger');
      command('/api/auth/login').flush(null, failure);
      await expect.poll(() => page().textContent).toContain('That did not work');
      expect(button('Sign in as passenger')).toBeDefined();

      await press('Try again');
      command('/api/auth/login').flush(ana);
      await expect.poll(() => page().textContent).toContain('Signed in as Ana S.');
      expect(page().textContent).not.toContain('That did not work');

      await press('Sign out');
      command('/api/auth/logout').flush(null, failure);
      await expect.poll(() => page().textContent).toContain('That did not work');
      expect(page().textContent).toContain('Signed in as Ana S.');

      await press('Try again');
      command('/api/auth/logout').flush(null, empty);
      await expect.poll(() => button('Sign in as passenger')).toBeDefined();
      expect(page().textContent).not.toContain('That did not work');
    });

    it('ACCESS-4 shows the notice when it cannot find out who is signed in, and "Try again" asks only for that', async () => {
      askAgain().flush(null, failure);
      await fixture.whenStable();
      expect(page().textContent).toContain('That did not work');
      expect(button('Sign in as passenger')).toBeDefined();

      await press('Try again');
      api.expectOne({ method: 'GET', url: '/api/auth/me' }).flush(ana);
      api.verify();
      await fixture.whenStable();

      expect(page().textContent).toContain('Signed in as Ana S.');
      expect(page().textContent).not.toContain('That did not work');
    });

    it('ACCESS-4 the notice goes away by itself once the answer who is signed in comes', async () => {
      askAgain().flush(null, failure);
      await fixture.whenStable();
      expect(page().textContent).toContain('That did not work');

      askAgain().flush(ana);
      await fixture.whenStable();

      expect(page().textContent).toContain('Signed in as Ana S.');
      expect(page().textContent).not.toContain('That did not work');
    });

    it('ACCESS-4 does not say "One moment" while it asks again who is signed in', async () => {
      askAgain();

      expect(page().textContent).not.toContain('One moment');
    });

    it('LOOK-2 a double tap on "Sign in as passenger" does not press "Sign out" too', async () => {
      await press('Sign in as passenger');
      command('/api/auth/login').flush(ana);
      await expect.poll(() => button('Sign out')).toBeDefined();

      button('Sign out')!.click();

      expect(button('Sign out')!.getAttribute('aria-disabled')).toBe('true');
      api.expectNone('/api/auth/logout');
      await press('Sign out');
      command('/api/auth/logout');
    });

    it('LOOK-2 the buttons rest until half a second after the answer, also when it is slow', async () => {
      await press('Sign in as passenger');
      await new Promise((later) => setTimeout(later, 600));
      button('Sign in as passenger')!.click();
      // A second sign-in would fail this line.
      command('/api/auth/login').flush(ana);
      await expect.poll(() => button('Sign out')).toBeDefined();

      button('Sign out')!.click();

      api.expectNone('/api/auth/logout');
      await press('Sign out');
      command('/api/auth/logout');
    });
  });
});
