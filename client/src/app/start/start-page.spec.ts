import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { StartPage } from './start-page';

describe('Start page', () => {
  let fixture: ComponentFixture<StartPage>;
  let api: HttpTestingController;

  const page = () => fixture.nativeElement as HTMLElement;
  const heading = () => page().querySelector('h1')?.textContent.trim();
  const button = (name: string) =>
    [...page().querySelectorAll('button')].find((b) => b.textContent.trim() === name);
  const aboutRequest = () => api.expectOne({ method: 'GET', url: '/api/about' });

  beforeEach(async () => {
    // Only the timer with which the page asks again is fake. Angular's own ones go on.
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    TestBed.configureTestingModule({ providers: [provideHttpClientTesting()] });
    api = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(StartPage);
    fixture.detectChanges();
    api.expectOne('/api/stops').flush([]);
    api.expectOne('/api/map/trikes').flush([]);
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
});
