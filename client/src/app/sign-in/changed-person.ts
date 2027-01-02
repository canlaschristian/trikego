import { afterNextRender, Component, ElementRef, inject, viewChild } from '@angular/core';
import { PanelButtons } from '../panel-buttons';
import { OwnPage } from './own-page';
import { Session } from './session';

/** Fills the panel when somebody else has signed in in another tab (ACCESS-4). */
@Component({
  selector: 'app-changed-person',
  templateUrl: './changed-person.html',
  host: { class: 'flex flex-col gap-4 p-6' },
})
export class ChangedPerson {
  protected readonly session = inject(Session);
  protected readonly buttons = inject(PanelButtons);
  private readonly ownPage = inject(OwnPage);
  private readonly heading = viewChild.required<ElementRef<HTMLElement>>('heading');

  constructor() {
    // Nobody has pressed a button. So keyboard and screen reader are led to the message.
    afterNextRender(() => this.heading().nativeElement.focus());
  }

  protected goOn(): Promise<void> {
    this.session.continue();
    return this.ownPage.open();
  }
}
