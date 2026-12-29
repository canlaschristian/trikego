import { Component, computed, inject } from '@angular/core';
import { CityData } from './map/city-data';
import { CityMap } from './map/city-map';
import { StartPage } from './start/start-page';

/** The frame of all pages: the panel changes, the map stays. */
@Component({
  selector: 'app-root',
  imports: [CityMap, StartPage],
  templateUrl: './app.html',
})
export class App {
  private readonly city = inject(CityData);
  protected readonly stops = computed(() => (this.city.stops.hasValue() ? this.city.stops.value() : []));
  protected readonly trikes = computed(() => (this.city.trikes.hasValue() ? this.city.trikes.value() : []));
}
