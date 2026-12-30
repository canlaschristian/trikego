import { httpResource } from '@angular/common/http';
import { DestroyRef, inject, linkedSignal, Service } from '@angular/core';

/** A place on the earth, in degrees. */
export interface GeoPoint {
  latitude: number;
  longitude: number;
}

export interface Stop {
  id: string;
  name: string;
  point: GeoPoint;
}

export interface Trike {
  id: string;
  type: 'regular' | 'e-trike';
  point: GeoPoint;
}

/** So many milliseconds after each other the page asks for the trikes (docs/spec.md, section 2). */
const ASK_AGAIN = 3000;

/** The stops and trikes of the server, for the map and for the notice in the panel. */
@Service()
export class CityData {
  readonly stops = httpResource<Stop[]>(() => '/api/stops');
  readonly trikes = httpResource<Trike[]>(() => '/api/map/trikes');

  /** The trikes of the last answer that came. They stay while a later one is missing. */
  readonly lastTrikes = linkedSignal<Trike[] | undefined, Trike[]>({
    source: () => (this.trikes.hasValue() ? this.trikes.value() : undefined),
    computation: (trikes, previous) => trikes ?? previous?.value ?? [],
  });

  constructor() {
    // While an answer is still on its way, this does nothing.
    const timer = setInterval(() => this.trikes.reload(), ASK_AGAIN);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }
}
