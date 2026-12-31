import { Service, signal } from '@angular/core';

/** Somebody who is signed in, as pages show them. */
export interface Person {
  id: string;
  name: string;
  role: 'passenger' | 'driver';
}

@Service()
export class Session {
  readonly person = signal<Person | null>(null);
  readonly somebodyElse = signal<Person | null>(null);
  readonly failed = signal<unknown>(undefined);

  async signIn(_userName: string, _password: string): Promise<void> {}
  async signOut(): Promise<void> {}
}
