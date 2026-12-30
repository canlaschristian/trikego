import {
  afterRenderEffect, Component, computed, DestroyRef, ElementRef, inject, input, signal, untracked, viewChild,
  ViewEncapsulation,
} from '@angular/core';
import * as L from 'leaflet';
import { GeoPoint, Stop, Trike } from './city-data';
import { DOT, endGlide, GAP, glide, stopElement, TRIKE, trikeElement } from './marker-elements';
import { Box, placeNames } from './place-names';

/** South-west and north-east corner of the city. All stops and stored routes lie between them, and a browser test checks that. */
const CITY = L.latLngBounds([16.0171, 120.3212], [16.0832, 120.3533]);

/** The space around the city in pixels, so that three trikes also fit side by side above a stop at its edge. */
const SPACE = 40;

/** Leaflet's marker lies on the point of the trike, and the picture in it may stand beside. */
interface ShownTrike {
  marker: L.Marker;
  picture: HTMLElement;
}

/**
 * The one map of the app, and the only component that knows Leaflet. It is made once. What it shows
 * comes in through its inputs. What Leaflet and the browser report goes into signals.
 */
@Component({
  selector: 'app-city-map',
  // Right above the credit, which is one line of the same text size.
  template: '<p #sign class="absolute right-0 bottom-6 z-1000 bg-panel px-2 py-1">invented data, time-lapse x8</p>',
  styleUrl: './city-map.css',
  encapsulation: ViewEncapsulation.None,
  host: { role: 'region', 'aria-label': 'Map', class: 'bg-page font-sans text-xs text-body' },
})
export class CityMap {
  readonly stops = input.required<Stop[]>();
  readonly trikes = input.required<Trike[]>();

  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly sign = viewChild.required<ElementRef<HTMLElement>>('sign');

  private readonly map = L.map(this.host, { zoomSnap: 0.1, trackResize: false });
  private readonly stopLayer = L.layerGroup().addTo(this.map);
  private readonly shownTrikes = new Map<string, ShownTrike>();
  private lastAnswer: Trike[] = [];
  private readonly stopMarkers = computed(() =>
    this.stops().map((stop) => ({ place: toLatLng(stop.point), ...stopElement(stop.name) })));

  // Two counters: an effect that reads one of them runs again whenever it goes up.
  private readonly resized = signal(0);
  private readonly viewChanged = signal(0);
  private readonly movedByVisitor = signal(false);

  constructor() {
    this.map.attributionControl.setPrefix(false);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>',
    }).addTo(this.map);

    this.map.on('moveend', () => this.viewChanged.update((count) => count + 1));
    this.map.on('movestart', () => this.movedByVisitor.set(true));
    // The rest of a glide counts in pixels. After a zoom it would lead right across the city.
    this.map.on('zoomstart zoom', () => this.shownTrikes.forEach(({ picture }) => endGlide(picture)));
    const size = new ResizeObserver(() => this.resized.update((count) => count + 1));
    size.observe(this.host);
    inject(DestroyRef).onDestroy(() => {
      size.disconnect();
      this.map.remove();
    });

    // They run in this order, and the names come last: they need the view and the dots.
    afterRenderEffect(() => this.keepCityInView());
    afterRenderEffect(() => this.drawStops());
    afterRenderEffect(() => this.drawTrikes());
    afterRenderEffect(() => this.arrangeNames());
  }

  /** The whole city stays in view, whatever the size of the map, until the visitor moves it (LOOK-5). */
  private keepCityInView(): void {
    this.resized();
    this.map.invalidateSize();
    if (!untracked(this.movedByVisitor)) {
      const height = this.host.clientHeight;
      const below = height - this.sign().nativeElement.offsetTop + GAP + TRIKE / 2;
      // On a very low map the spaces above and below shrink, so that half of the height is left for the city.
      const part = Math.min(1, height / 2 / (SPACE + below));
      this.map.fitBounds(CITY, {
        animate: false,
        paddingTopLeft: [SPACE, SPACE * part],
        paddingBottomRight: [SPACE, below * part],
      });
      // This move was the app's own.
      this.movedByVisitor.set(false);
    }
  }

  private drawStops(): void {
    this.stopLayer.clearLayers();
    for (const { place, dot } of this.stopMarkers()) {
      marker(place, dot, DOT).addTo(this.stopLayer);
    }
  }

  /** A trike keeps its picture from answer to answer and glides to its next point (LOOK-6). */
  private drawTrikes(): void {
    const trikes = this.trikes();
    // When only the stops have come, no trike has moved, and none may glide.
    const newAnswer = trikes !== this.lastAnswer;
    this.lastAnswer = trikes;

    for (const [id, { marker }] of this.shownTrikes) {
      if (!trikes.some((trike) => trike.id === id)) {
        marker.remove();
        this.shownTrikes.delete(id);
      }
    }

    for (const trike of trikes) {
      const known = this.shownTrikes.get(trike.id);
      const { marker, picture } = known ?? this.addTrike(trike);
      const place = toLatLng(trike.point);
      const { left, top } = this.besidePoint(trike);
      if (marker.getLatLng().equals(place) && picture.style.left === left && picture.style.top === top) {
        // It stands still, or it is about to end its way there and must not start over.
        continue;
      }
      const move = () => {
        marker.setLatLng(place);
        picture.style.left = left;
        picture.style.top = top;
      };
      if (known && newAnswer) {
        glide(picture, move);
      } else {
        move();
      }
    }
  }

  /** Trikes lie over names, not under them. */
  private addTrike(trike: Trike): ShownTrike {
    const picture = trikeElement(trike);
    const shown = { picture, marker: marker(toLatLng(trike.point), picture, TRIKE).setZIndexOffset(1000).addTo(this.map) };
    this.shownTrikes.set(trike.id, shown);
    return shown;
  }

  /** How far a trike stands from its point: at a stop side by side with others above it, otherwise not at all (LOOK-7). */
  private besidePoint(trike: Trike): { left: string; top: string } {
    if (!this.stops().some((stop) => samePlace(stop.point, trike.point))) {
      return { left: '0px', top: '0px' };
    }
    const row = this.trikes().filter((other) => samePlace(other.point, trike.point));
    return { left: `${TRIKE * (row.indexOf(trike) - (row.length - 1) / 2)}px`, top: `${-(DOT / 2 + GAP + TRIKE / 2)}px` };
  }

  /** Puts each name where it covers nothing, and hides it where there is no such place (LOOK-7). */
  private arrangeNames(): void {
    this.viewChanged();
    const dots = this.stopMarkers().map(({ place, label }) => {
      const { x, y } = this.map.latLngToContainerPoint(place);
      return { label, x, y, width: label.offsetWidth, height: label.offsetHeight };
    });
    const signs = [this.map.zoomControl.getContainer()!, this.map.attributionControl.getContainer()!, this.sign().nativeElement];
    const boxes = placeNames(dots, signs.map((sign) => this.boxOf(sign)), this.boxOf(this.host));

    dots.forEach(({ label, x, y }, index) => {
      const box = boxes[index];
      label.classList.toggle('invisible', !box);
      if (box) {
        // Seen from the upper left corner of the dot.
        label.style.left = `${box.left - x + DOT / 2}px`;
        label.style.top = `${box.top - y + DOT / 2}px`;
      }
    });
  }

  /** The place of an element on the map, in pixels from the map's upper left corner. */
  private boxOf(element: HTMLElement): Box {
    const map = this.host.getBoundingClientRect();
    const { left, top, right, bottom } = element.getBoundingClientRect();
    return { left: left - map.left, top: top - map.top, right: right - map.left, bottom: bottom - map.top };
  }
}

function toLatLng({ latitude, longitude }: GeoPoint): L.LatLng {
  return L.latLng(latitude, longitude);
}

function samePlace(a: GeoPoint, b: GeoPoint): boolean {
  return a.latitude === b.latitude && a.longitude === b.longitude;
}

/** Without mouse and keyboard, because the panel offers everything a click could do here (LOOK-4). */
function marker(place: L.LatLng, element: HTMLElement, size: number): L.Marker {
  const icon = L.divIcon({ html: element, className: '', iconSize: [size, size] });
  return L.marker(place, { icon, interactive: false, keyboard: false });
}
