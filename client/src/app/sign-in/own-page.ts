import { inject, Service } from '@angular/core';
import { Router } from '@angular/router';
import { Session } from './session';

/** The page where a signed-in person goes on. Drivers have none before M7a, so the start page takes its place. */
@Service()
export class OwnPage {
  private readonly session = inject(Session);
  private readonly router = inject(Router);

  /** Opens it. When nobody is signed in, the page stays. */
  async open(): Promise<void> {
    const person = this.session.person();
    if (person) {
      await this.router.navigateByUrl(person.role === 'passenger' ? '/book' : '/');
    }
  }
}
