import { Component, inject } from '@angular/core';
import { PanelButtons } from '../panel-buttons';
import { Session } from './session';

/** The line with which every page tells who is signed in. Without anybody it is empty. */
@Component({
  selector: 'app-signed-in',
  templateUrl: './signed-in.html',
  host: { class: 'contents' },
})
export class SignedIn {
  protected readonly session = inject(Session);
  protected readonly buttons = inject(PanelButtons);
}
