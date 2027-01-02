import { HttpResourceRef } from '@angular/common/http';
import { Component, computed, inject, input } from '@angular/core';
import { CityData } from './map/city-data';
import { PanelButtons } from './panel-buttons';
import { OwnPage } from './sign-in/own-page';
import { Session } from './sign-in/session';

/** Says that something did not work, and lets the visitor try it again. As long as nothing has failed it is empty. */
@Component({
  selector: 'app-notice',
  templateUrl: './notice.html',
  host: { class: 'contents' },
})
export class Notice {
  /** What only this page asks the server for. Stops, trikes and person belong to every page. */
  readonly ofPage = input.required<HttpResourceRef<unknown>>();

  private readonly city = inject(CityData);
  private readonly session = inject(Session);
  private readonly ownPage = inject(OwnPage);
  protected readonly buttons = inject(PanelButtons);

  private readonly parts = computed(() => [this.ofPage(), this.city.stops, this.city.trikes, this.session.me]);
  protected readonly failed = computed(() => this.session.failed() || this.parts().some((part) => part.error()));

  /** Asks again only for what is missing, and repeats a sign-in or sign-out that has failed. */
  protected async tryAgain(): Promise<void> {
    this.parts().filter((part) => part.error()).forEach((part) => part.reload());
    const signedOut = !this.session.person();
    await this.session.tryAgain();
    if (signedOut) {
      await this.ownPage.open();
    }
  }
}
