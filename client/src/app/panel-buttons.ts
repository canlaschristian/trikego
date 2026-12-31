import { Service, signal } from '@angular/core';

/** So many milliseconds the buttons of the panel still rest after the answer (LOOK-2). */
const REST = 500;

/** Lets the buttons of the panel rest after a press, so that a second tap never presses the next one too (LOOK-2). */
@Service()
export class PanelButtons {
  /** For `aria-disabled`: unlike `disabled` it leaves the keyboard where it is. */
  readonly resting = signal(false);

  /** Does what a button is for, unless the buttons rest. */
  async press(action: () => void | Promise<void>): Promise<void> {
    if (this.resting()) {
      return;
    }

    this.resting.set(true);
    try {
      await action();
      await new Promise((done) => setTimeout(done, REST));
    } finally {
      this.resting.set(false);
    }
  }
}
