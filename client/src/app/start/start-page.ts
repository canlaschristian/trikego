import { httpResource } from '@angular/common/http';
import { Component, computed, inject } from '@angular/core';
import { CityData } from '../map/city-data';
import { MapView } from '../map/map-view';
import { Notice } from '../notice';
import { PanelButtons } from '../panel-buttons';
import { OwnPage } from '../sign-in/own-page';
import { Session } from '../sign-in/session';
import { SignedIn } from '../sign-in/signed-in';

interface About {
  name: string;
  version: string;
}

@Component({
  selector: 'app-start-page',
  imports: [Notice, SignedIn],
  templateUrl: './start-page.html',
  host: { class: 'flex flex-col gap-4 p-6' },
})
export class StartPage {
  private readonly city = inject(CityData);
  protected readonly session = inject(Session);
  protected readonly ownPage = inject(OwnPage);
  protected readonly buttons = inject(PanelButtons);
  protected readonly about = httpResource<About>(() => '/api/about');

  /** Trikes and person count only until their first answer, because the page asks for them again and again. */
  protected readonly loading = computed(() =>
    this.about.isLoading() || this.city.stops.isLoading() || this.session.sending()
    || [this.city.trikes, this.session.me].some((part) => part.status() === 'loading'));

  constructor() {
    inject(MapView).open({});
  }

  protected async signIn(): Promise<void> {
    // The README publishes this account.
    await this.session.signIn('passenger1', 'Trike-demo-1');
    await this.ownPage.open();
  }
}
