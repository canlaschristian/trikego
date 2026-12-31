import { Component, computed, inject } from '@angular/core';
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
  protected readonly session = inject(Session);
  protected readonly stops = computed(() => (this.city.stops.hasValue() ? this.city.stops.value() : []));
  protected readonly trikes = this.city.lastTrikes;
}
