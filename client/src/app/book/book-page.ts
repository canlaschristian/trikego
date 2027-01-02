import { Component, computed, inject } from '@angular/core';
import { Session } from '../sign-in/session';
import { StartPage } from '../start/start-page';
import { TripForm } from './trip-form';

/** The page for booking a ride. Only for a passenger: to everybody else it shows the start page. */
@Component({
  selector: 'app-book-page',
  imports: [StartPage, TripForm],
  template: `
    @if (forPassenger()) {
      <app-trip-form />
    } @else {
      <app-start-page />
    }
  `,
})
export class BookPage {
  private readonly person = inject(Session).person;

  /** Also as long as nobody knows who is signed in, because mostly passengers come here. */
  protected readonly forPassenger = computed(() => this.person() === undefined || this.person()?.role === 'passenger');
}
