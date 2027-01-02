import { Trike } from './city-data';

/** Sizes on the map in pixels: the dot of a stop, a trike, and the space between two things. */
export const DOT = 12;
export const TRIKE = 26;
export const GAP = 2;
/** A chosen stop takes the space around its dot too. So it still covers no name and no trike beside it. */
export const SIGN = DOT + 2 * GAP;

/** How a chosen stop looks, on the map and in the panel: a filled dot or a filled square (LOOK-8). */
export const SIGNS = { 'Pickup': 'rounded-dot bg-trip', 'Drop-off': 'bg-trip' };

// Two shapes that differ without colour: a round sign with an open tricycle, a square one with a
// closed cab and a bolt.
const SHAPES: Record<Trike['type'], string> = {
  regular: `
    <circle cx="14" cy="14" r="13" />
    <g class="fill-none stroke-panel stroke-2">
      <path d="M7 8.5h9M8 9v8h7V9M15 17l5-7.5h2.5" />
      <circle cx="10" cy="19" r="2" />
      <circle cx="20" cy="19" r="2" />
    </g>`,
  'e-trike': `
    <rect x="1" y="1" width="26" height="26" rx="3" />
    <path class="fill-panel stroke-none" d="M5 7h15l3 6v6H5z" />
    <path class="stroke-none" d="M14.5 8l-5 6h3.5l-1.5 5 5.5-6.5H13z" />
    <g class="stroke-panel stroke-1">
      <circle cx="9" cy="20" r="2.5" />
      <circle cx="19" cy="20" r="2.5" />
    </g>`,
};

export function trikeElement({ id, type }: Trike): HTMLElement {
  const trike = image(
    type === 'e-trike' ? 'E-trike' : 'Regular trike',
    'relative size-full transition-transform duration-glide ease-linear motion-reduce:transition-none',
  );
  trike.id = `trike-${id}`;
  trike.innerHTML = `<svg aria-hidden="true" viewBox="0 0 28 28" class="fill-body stroke-panel">${SHAPES[type]}</svg>`;
  return trike;
}

/**
 * Lets a picture glide from where it is now to where `move` puts it (LOOK-6). It is moved there at
 * once and set back by the same way. This rest of the way then shrinks to nothing.
 */
export function glide(picture: HTMLElement, move: () => void): void {
  const before = picture.getBoundingClientRect();
  picture.style.transition = 'none';
  move();
  const after = picture.getBoundingClientRect();
  picture.style.translate = `${before.left - after.left}px ${before.top - after.top}px`;
  // A glide starts only at a place that the browser has worked out, and asking for it makes it do so.
  picture.getBoundingClientRect();
  picture.style.transition = '';
  picture.style.translate = '0px 0px';
}

/** Puts a gliding picture at the end of its way at once. */
export function endGlide(picture: HTMLElement): void {
  picture.getAnimations().forEach((way) => way.finish());
}

/** The dot of a stop, or its sign if it is chosen, and in it the name, which the map puts beside it where there is room. */
export function stopElement(name: string, chosen?: keyof typeof SIGNS): { dot: HTMLElement; label: HTMLElement } {
  const dot = chosen
    ? image(`${chosen}: ${name}`, `size-full border-2 border-panel ${SIGNS[chosen]}`)
    : image(name, 'size-full rounded-dot border-4 border-body bg-panel');
  const label = document.createElement('span');
  label.className = 'absolute whitespace-nowrap rounded-box bg-panel px-1 text-xs text-body';
  // As text, so that a name can never become HTML.
  label.textContent = name;
  dot.append(label);
  return { dot, label };
}

function image(name: string, classes: string): HTMLElement {
  const element = document.createElement('div');
  element.className = classes;
  element.setAttribute('role', 'img');
  element.setAttribute('aria-label', name);
  return element;
}
