import { httpResource } from '@angular/common/http';
import { Component, computed, inject } from '@angular/core';
import { CityData } from '../map/city-data';

interface About {
  name: string;
  version: string;
}

@Component({
  selector: 'app-start-page',
  templateUrl: './start-page.html',
  host: { class: 'flex flex-col gap-4 p-6' },
})
export class StartPage {
  private readonly city = inject(CityData);
  protected readonly about = httpResource<About>(() => '/api/about');

  private readonly parts = [this.about, this.city.stops, this.city.trikes];
  /** The trikes count only until their first answer, because the page asks for them again and again. */
  protected readonly loading = computed(() =>
    this.about.isLoading() || this.city.stops.isLoading() || this.city.trikes.status() === 'loading');
  protected readonly failed = computed(() => this.parts.some((part) => part.error()));

  /** Asks again only for what is missing. */
  protected tryAgain(): void {
    this.parts.filter((part) => part.error()).forEach((part) => part.reload());
  }
}
