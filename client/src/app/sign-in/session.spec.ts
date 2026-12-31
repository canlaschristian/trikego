import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Person, Session } from './session';

describe('Session', () => {
  const ana: Person = { id: '1', name: 'Ana S.', role: 'passenger' };
  const edgar: Person = { id: '4', name: 'Edgar P.', role: 'driver' };
  const nobody = null;

  let session: Session;
  let api: HttpTestingController;

  const settle = () => TestBed.inject(ApplicationRef).whenStable();
  const question = () => api.expectOne({ method: 'GET', url: '/api/auth/me' });
  const answer = (person: Person | null) => {
    question().flush(person, person ? {} : { status: 204, statusText: 'No Content' });
    return settle();
  };
  const noAnswer = () => {
    question().flush(null, { status: 503, statusText: 'Service Unavailable' });
    return settle();
  };
  const wait = (milliseconds: number) => {
    vi.advanceTimersByTime(milliseconds);
    TestBed.tick();
  };
  const tabBecomes = (state: DocumentVisibilityState) => {
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(state);
    document.dispatchEvent(new Event('visibilitychange'));
    TestBed.tick();
  };

  beforeEach(() => {
    // Only the timer with which the page asks again is fake. Angular's own ones go on.
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    TestBed.configureTestingModule({ providers: [provideHttpClientTesting()] });
    api = TestBed.inject(HttpTestingController);
    session = TestBed.inject(Session);
    TestBed.tick();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('ACCESS-4 asks every 15 seconds who is signed in', async () => {
    await answer(nobody);

    for (const person of [ana, nobody]) {
      wait(14_999);
      api.expectNone('/api/auth/me');
      wait(1);
      await answer(person);

      expect(session.person()).toEqual(person);
    }
  });

  it('ACCESS-4 asks at once when its tab becomes visible, and not when it is hidden', async () => {
    await answer(nobody);

    tabBecomes('hidden');
    api.expectNone('/api/auth/me');

    tabBecomes('visible');
    await answer(ana);
    expect(session.person()).toEqual(ana);
  });

  it('ACCESS-4 says that somebody else is signed in only when it knew somebody before', async () => {
    await answer(nobody);
    for (const person of [ana, nobody, edgar, nobody, ana]) {
      wait(15_000);
      await answer(person);
      expect([session.person(), session.somebodyElse()]).toEqual([person, null]);
    }

    wait(15_000);
    await answer(edgar);
    expect([session.person(), session.somebodyElse()]).toEqual([ana, edgar]);

    // The first person is back.
    wait(15_000);
    await answer(ana);
    expect([session.person(), session.somebodyElse()]).toEqual([ana, null]);
  });

  it('ACCESS-4 keeps the last answer while a later one does not come', async () => {
    await answer(ana);
    wait(15_000);
    await answer(edgar);

    wait(15_000);
    await noAnswer();

    expect([session.person(), session.somebodyElse()]).toEqual([ana, edgar]);
  });

  it('ACCESS-4 an answer from before the sign-in does not undo it', async () => {
    const early = question();

    const signedIn = session.signIn('passenger1', 'a password');
    api.expectOne({ method: 'POST', url: '/api/auth/login' }).flush(ana);
    await signedIn;
    if (!early.cancelled) {
      early.flush(null, { status: 204, statusText: 'No Content' });
    }
    await settle();

    expect(session.person()).toEqual(ana);
  });

  it('ACCESS-4 signing out also works when nobody is signed in any more', async () => {
    await answer(ana);

    const signedOut = session.signOut();
    api.expectOne({ method: 'POST', url: '/api/auth/logout' }).flush(null, { status: 401, statusText: 'Unauthorized' });
    await signedOut;

    expect(session.person()).toBeNull();
    expect(session.failed()).toBeUndefined();
  });

  it('M3a-3 keeps a sign-out that has failed as long as the same person is signed in', async () => {
    await answer(ana);
    const signedOut = session.signOut();
    api.expectOne({ method: 'POST', url: '/api/auth/logout' }).flush(null, { status: 503, statusText: 'Service Unavailable' });
    await signedOut;

    wait(15_000);
    // Every answer of a server is a new object.
    await answer({ ...ana });

    expect(session.failed()).toBeDefined();
  });

  it('ACCESS-4 forgets a sign-in that has failed once somebody is signed in', async () => {
    await answer(nobody);
    const signedIn = session.signIn('passenger1', 'a password');
    api.expectOne({ method: 'POST', url: '/api/auth/login' }).flush(null, { status: 503, statusText: 'Service Unavailable' });
    await signedIn;
    expect(session.failed()).toBeDefined();

    wait(15_000);
    await answer(edgar);

    // "Try again" would now replace the person who has signed in in another tab.
    expect(session.failed()).toBeUndefined();
  });
});
