import { afterEveryRender, Component, computed, ElementRef, inject, viewChild } from '@angular/core';
import { CityData } from './map/city-data';
import { CityMap } from './map/city-map';
import { ChangedPerson } from './sign-in/changed-person';
import { Session } from './sign-in/session';
import { StartPage } from './start/start-page';

/** The frame of all pages: the panel changes, the map stays. */
@Component({
  selector: 'app-root',
  imports: [ChangedPerson, CityMap, StartPage],
  templateUrl: './app.html',
})
export class App {
  private readonly city = inject(CityData);
  private readonly panel = viewChild.required<ElementRef<HTMLElement>>('panel');
  protected readonly session = inject(Session);
  protected readonly stops = computed(() => (this.city.stops.hasValue() ? this.city.stops.value() : []));
  protected readonly trikes = this.city.lastTrikes;
  /** What in the panel has the focus, or had it last. */
  protected focused: EventTarget | null = null;

  constructor() {
    afterEveryRender(() => this.keepFocus());
  }

  /** A button that goes away takes the browser's place for the keyboard with it. The heading gets it (LOOK-4). */
  private keepFocus(): void {
    if (this.focused instanceof Node && !this.focused.isConnected) {
      this.focused = null;
      if (document.activeElement === document.body) {
        this.panel().nativeElement.querySelector('h1')?.focus();
      }
    }
  }
}
