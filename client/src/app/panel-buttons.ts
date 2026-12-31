import { afterNextRender, inject, Injector, Service, signal } from '@angular/core';

/** So many milliseconds the buttons of the panel rest at least after a press (LOOK-2). */
const REST = 500;

/** Lets the buttons of the panel rest after a press, so that a double tap never presses the next one too (LOOK-2). */
@Service()
export class PanelButtons {
  private readonly injector = inject(Injector);

  /** For `aria-disabled`: unlike `disabled` it leaves the keyboard where it is. */
  readonly resting = signal(false);

  /** Does what a button is for, unless the buttons rest. */
  async press(action: () => void | Promise<void>): Promise<void> {
    if (this.resting()) {
      return;
    }

    this.resting.set(true);
    const rest = new Promise((done) => setTimeout(done, REST));
    try {
      await action();
      afterNextRender(() => this.keepKeyboardInPanel(), { injector: this.injector });
      await rest;
    } finally {
      this.resting.set(false);
    }
  }

  /** When the pressed button is gone, the browser has lost the keyboard's place and may go on in the map (LOOK-4). */
  private keepKeyboardInPanel(): void {
    if (document.activeElement === document.body) {
      document.querySelector<HTMLElement>('main h1')?.focus();
    }
  }
}
