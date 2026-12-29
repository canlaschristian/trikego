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

export function placeNames(dots: NamedDot[], taken: Box[], map: Box): (Box | undefined)[] {
  throw new Error('Not implemented');
}
