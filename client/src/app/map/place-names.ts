import { DOT, GAP, TRIKE } from './marker-elements';

/** A rectangle on the map, in pixels. */
export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** A stop as seen on the map: the middle of its dot and the size of its name. */
export interface NamedDot {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Finds a place for the name of each stop: right of the dot, left of it or below. A name that would
 * cover something gets none (LOOK-7). The first stop chooses first.
 */
export function placeNames(dots: NamedDot[], taken: Box[], map: Box): (Box | undefined)[] {
  const names: Box[] = [];

  return dots.map((dot) => {
    const covered = [...taken, ...names, ...dots.filter((other) => other !== dot).map(stopAndTrike)];
    const place = placesBeside(dot).find((box) => inside(box, map) && !covered.some((other) => overlap(box, other)));
    if (place) {
      names.push(place);
    }
    return place;
  });
}

function placesBeside({ x, y, width, height }: NamedDot): Box[] {
  const away = DOT / 2 + GAP;
  const box = (left: number, top: number): Box => ({ left, top, right: left + width, bottom: top + height });
  return [box(x + away, y - height / 2), box(x - away - width, y - height / 2), box(x - width / 2, y + away)];
}

/** The dot and the place right above it, where a trike may stand. */
function stopAndTrike({ x, y }: NamedDot): Box {
  return { left: x - TRIKE / 2, top: y - DOT / 2 - GAP - TRIKE, right: x + TRIKE / 2, bottom: y + DOT / 2 };
}

function inside(box: Box, map: Box): boolean {
  return box.left >= map.left && box.top >= map.top && box.right <= map.right && box.bottom <= map.bottom;
}

function overlap(a: Box, b: Box): boolean {
  return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
}
