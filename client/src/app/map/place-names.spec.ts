import { Box, NamedDot, placeNames } from './place-names';

const map: Box = { left: 0, top: 0, right: 400, bottom: 400 };
const name = (x: number, y: number): NamedDot => ({ x, y, width: 100, height: 20 });
const overlap = (a: Box, b: Box) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

describe('Names on the map', () => {
  it('LOOK-7 puts a name beside its stop', () => {
    const [box] = placeNames([name(200, 200)], [], map);

    expect(box!.right - box!.left).toBe(100);
    expect(box!.bottom - box!.top).toBe(20);
    expect(box!.left).toBeGreaterThan(200);
    expect(box!.left).toBeLessThan(220);
    expect((box!.top + box!.bottom) / 2).toBe(200);
  });

  it('LOOK-7 puts a name on the other side when the map ends', () => {
    const [box] = placeNames([name(380, 200)], [], map);

    expect(box!.right).toBeLessThan(380);
  });

  it('LOOK-7 keeps a name clear of the places that are taken', () => {
    const sign: Box = { left: 200, top: 150, right: 400, bottom: 250 };

    const [box] = placeNames([name(195, 200)], [sign], map);

    expect(overlap(box!, sign)).toBe(false);
  });

  it('LOOK-7 leaves a name out when there is no room for it', () => {
    const everywhere: Box = { left: 0, top: 0, right: 400, bottom: 400 };

    expect(placeNames([name(200, 200)], [everywhere], map)).toEqual([undefined]);
  });

  it('LOOK-7 keeps the place above another stop free, where a trike may stand', () => {
    // To the right of the first stop the name would lie under a trike at the second one.
    const [box] = placeNames([name(200, 200), name(260, 225)], [], map);

    expect(box!.right).toBeLessThan(200);
  });

  it('LOOK-7 lets no name cover another name, a stop or the place above a stop', () => {
    // A crowd of stops, each 25 px from the next.
    const dots = Array.from({ length: 36 }, (_, i) => name(140 + 25 * (i % 6), 140 + 25 * Math.floor(i / 6)));

    const boxes = placeNames(dots, [], map);
    const shown = boxes.filter((box) => box !== undefined);

    expect(shown.length).toBeGreaterThan(0);
    expect(shown.length).toBeLessThan(36);
    for (const box of shown) {
      expect(shown.filter((other) => other !== box && overlap(box, other))).toEqual([]);
      // Each dot, and 20 px above it, where a trike may stand.
      expect(dots.filter((dot) => overlap(box, { left: dot.x - 5, top: dot.y - 25, right: dot.x + 5, bottom: dot.y + 5 }))).toEqual([]);
    }
  });
});
