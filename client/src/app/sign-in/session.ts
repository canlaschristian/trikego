import { HttpClient, httpResource } from '@angular/common/http';
import { computed, DestroyRef, effect, inject, linkedSignal, Service, signal } from '@angular/core';
import { catchError, firstValueFrom, Observable, of, throwError } from 'rxjs';

/** Somebody who is signed in, as pages show them. */
export interface Person {
  id: string;
  name: string;
  role: 'passenger' | 'driver';
}

/** So many milliseconds after each other a page asks who is signed in (docs/spec.md, section 2). */
const ASK_AGAIN = 15_000;

/** Who is signed in in this browser. Another tab can change that at any time (ACCESS-4). */
@Service()
export class Session {
  private readonly http = inject(HttpClient);

  /** The answer is null when nobody is signed in. */
  readonly me = httpResource<Person | null>(() => '/api/auth/me');

  /** The last answer that came. It stays while a later one is missing. */
  private readonly signedIn = linkedSignal<Person | null | undefined, Person | null>({
    source: () => (this.me.hasValue() ? this.me.value() : undefined),
    computation: (person, previous) => (person === undefined ? (previous?.value ?? null) : person),
  });

  /** The person this page is for. Somebody else takes the place only after "Continue". */
  readonly person = linkedSignal<Person | null, Person | null>({
    source: this.signedIn,
    computation: (signedIn, previous) => (signedIn && previous?.value ? previous.value : signedIn),
  });

  /** Somebody else who has signed in since, in another tab. */
  readonly somebodyElse = computed(() => (this.signedIn()?.id === this.person()?.id ? null : this.signedIn()));

  /** Whether a sign-in or sign-out is on its way. */
  readonly sending = signal(false);

  /** The sign-in or sign-out that has failed. It is forgotten when another tab signs somebody in or out. */
  readonly failed = linkedSignal<string | undefined, Observable<Person | null> | undefined>({
    source: computed(() => this.signedIn()?.id),
    computation: () => undefined,
  });

  constructor() {
    // A linked signal remembers only values that were read. So every answer is read here, whatever the page shows.
    effect(() => this.somebodyElse());

    const ask = () => this.me.reload();
    const askWhenVisible = () => document.visibilityState === 'visible' && ask();
    const timer = setInterval(ask, ASK_AGAIN);
    document.addEventListener('visibilitychange', askWhenVisible);
    inject(DestroyRef).onDestroy(() => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', askWhenVisible);
    });
  }

  signIn(userName: string, password: string): Promise<void> {
    return this.send(this.http.post<Person>('/api/auth/login', { userName, password }));
  }

  signOut(): Promise<void> {
    return this.send(this.http.post<null>('/api/auth/logout', null).pipe(
      // 401: nobody is signed in any more, for example after signing out in another tab.
      catchError((error) => (error.status === 401 ? of(null) : throwError(() => error))),
    ));
  }

  /** Goes on as the person who is signed in now. */
  continue(): void {
    this.person.set(this.signedIn());
  }

  /** Does once more what has failed. */
  async tryAgain(): Promise<void> {
    const command = this.failed();
    if (command) {
      await this.send(command);
    }
  }

  private async send(command: Observable<Person | null>): Promise<void> {
    this.failed.set(undefined);
    this.sending.set(true);
    try {
      // This also drops an older answer of the server that is still on its way.
      this.me.set(await firstValueFrom(command));
    } catch {
      this.failed.set(command);
    }
    this.sending.set(false);
  }
}
