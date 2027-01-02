import { DestroyRef, inject } from '@angular/core';

/**
 * Asks the server again after every so many milliseconds, and at once when the tab becomes visible
 * (LIVE-3). It ends with the page or service whose constructor has called it.
 */
export function askAgain(every: number, ask: () => void): void {
  const askWhenVisible = () => document.visibilityState === 'visible' && ask();
  const timer = setInterval(ask, every);
  document.addEventListener('visibilitychange', askWhenVisible);
  inject(DestroyRef).onDestroy(() => {
    clearInterval(timer);
    document.removeEventListener('visibilitychange', askWhenVisible);
  });
}
