import { httpResource } from '@angular/common/http';
import { Component, computed, inject } from '@angular/core';
import { CityData } from '../map/city-data';
import { PanelButtons } from '../panel-buttons';
import { Session } from '../sign-in/session';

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
  protected readonly session = inject(Session);
  protected readonly buttons = inject(PanelButtons);
  protected readonly about = httpResource<About>(() => '/api/about');

  private readonly parts = [this.about, this.city.stops, this.city.trikes, this.session.me];
  /** Trikes and person count only until their first answer, because the page asks for them again and again. */
  protected readonly loading = computed(() =>
    this.about.isLoading() || this.city.stops.isLoading() || this.session.sending()
    || [this.city.trikes, this.session.me].some((part) => part.status() === 'loading'));
  protected readonly failed = computed(() => this.session.failed() || this.parts.some((part) => part.error()));

  protected signIn(): Promise<void> {
    // The README publishes this account.
    return this.session.signIn('passenger1', 'Trike-demo-1');
  }

  /** Asks again only for what is missing, and repeats a sign-in or sign-out that has failed. */
  protected tryAgain(): Promise<void> {
    this.parts.filter((part) => part.error()).forEach((part) => part.reload());
    return this.session.tryAgain();
  }
}
