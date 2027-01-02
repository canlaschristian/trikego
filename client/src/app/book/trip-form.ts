import { DecimalPipe } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { askAgain } from '../ask-again';
import { CityData, GeoPoint } from '../map/city-data';
import { MapView } from '../map/map-view';
import { SIGNS } from '../map/marker-elements';
import { Notice } from '../notice';
import { PanelButtons } from '../panel-buttons';
import { SignedIn } from '../sign-in/signed-in';

/** The price of a trip, as the server has calculated it. Amounts are in pesos. */
interface Estimate {
  metres: number;
  line: GeoPoint[];
  price: {
    first: number;
    extraKilometres: number;
    extra: number;
    nightPercent: number;
    night: number;
    total: number;
  };
  cityTime: string;
}

/** So many milliseconds after each other the page asks for the price (docs/spec.md, section 2). */
const ASK_AGAIN = 60_000;

/** Pickup, drop-off and number of people, and what the trip between them costs. */
@Component({
  selector: 'app-trip-form',
  imports: [DecimalPipe, Notice, SignedIn],
  templateUrl: './trip-form.html',
  host: { class: 'flex flex-col gap-4 p-6' },
})
export class TripForm {
  protected readonly stops = inject(CityData).stops;
  protected readonly buttons = inject(PanelButtons);

  /** Ids of stops. An empty text means that none is chosen yet. */
  private readonly pickup = signal('');
  private readonly dropOff = signal('');
  protected readonly people = signal(1);
  protected readonly lists = [
    { label: 'Pickup', sign: SIGNS['Pickup'], stop: this.pickup },
    { label: 'Drop-off', sign: SIGNS['Drop-off'], stop: this.dropOff },
  ];

  protected readonly complete = computed(() => !!this.pickup() && !!this.dropOff());
  protected readonly sameStop = computed(() => this.pickup() === this.dropOff());
  protected readonly estimate = httpResource<Estimate>(() =>
    this.complete() && !this.sameStop()
      ? { url: '/api/fares/estimate', params: { pickup: this.pickup(), dropOff: this.dropOff(), people: this.people() } }
      : undefined);

  constructor() {
    inject(MapView).open({
      trip: {
        pickup: this.pickup,
        dropOff: this.dropOff,
        line: computed(() => (this.estimate.hasValue() ? this.estimate.value().line : [])),
        choose: (stop) => this.chooseOnMap(stop),
      },
    });
    askAgain(ASK_AGAIN, () => this.estimate.reload());
  }

  /** A click sets the stop that is missing. If none is, it starts again with the pickup (LOOK-8). */
  private chooseOnMap(stop: string): void {
    if (this.complete()) {
      this.pickup.set(stop);
      this.dropOff.set('');
    } else if (stop !== this.pickup() && stop !== this.dropOff()) {
      (this.pickup() ? this.dropOff : this.pickup).set(stop);
    }
  }
}
