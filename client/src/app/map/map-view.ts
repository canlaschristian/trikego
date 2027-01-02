import { DestroyRef, inject, Service, Signal, signal } from '@angular/core';
import { GeoPoint } from './city-data';

/** A trip that is shown on the map and chosen there (LOOK-8). */
export interface TripOnMap {
  /** The id of the stop, or an empty text as long as none is chosen. */
  pickup: Signal<string>;
  dropOff: Signal<string>;
  /** The way from stop to stop. It is empty as long as there is no price. */
  line: Signal<GeoPoint[]>;
  /** Called with the id of the stop that somebody has clicked. */
  choose: (stop: string) => void;
}

/** What one page wants to have on the map, besides the stops and trikes. */
export interface PageOnMap {
  trip?: TripOnMap;
}

/** The map stands in the frame of the app. Here the open page tells it what to show. */
@Service()
export class MapView {
  private readonly openPage = signal<PageOnMap | undefined>(undefined);
  readonly page = this.openPage.asReadonly();

  /** Every page calls this in its constructor. What it wants goes away together with the page. */
  open(page: PageOnMap): void {
    this.openPage.set(page);
    inject(DestroyRef).onDestroy(() => this.openPage.update((open) => (open === page ? undefined : open)));
  }
}
