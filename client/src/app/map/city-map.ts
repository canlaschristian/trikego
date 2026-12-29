import {
  afterRenderEffect, Component, computed, DestroyRef, ElementRef, inject, input, signal, untracked, viewChild,
  ViewEncapsulation,
} from '@angular/core';
import * as L from 'leaflet';
import { GeoPoint, Stop, Trike } from './city-data';
import { DOT, GAP, stopElement, TRIKE, trikeElement } from './marker-elements';
import { Box, placeNames } from './place-names';

/** The space around the city in pixels: above for the trikes of the northernmost stop, below for the signs. */
const SPACE_ABOVE = 40;
const SPACE_BELOW = 34;
const SPACE_BESIDE = 24;

/**
 * The one map of the app, and the only component that knows Leaflet. It is made once. What it shows
 * comes in through its inputs. What Leaflet and the browser report goes into signals.
 */
@Component({
  selector: 'app-city-map',
  template: '<p #sign class="absolute bottom-0 left-0 z-1000 bg-panel px-2 py-1">invented data</p>',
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
  private readonly trikeLayer = L.layerGroup().addTo(this.map);
  private readonly stopMarkers = computed(() =>
    this.stops().map((stop) => ({ place: toLatLng(stop.point), ...stopElement(stop.name) })));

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
    // Before its first view nobody can move the map.
    this.map.whenReady(() => this.map.on('movestart', () => this.movedByVisitor.set(true)));
    const size = new ResizeObserver(() => this.resized.update((count) => count + 1));
    size.observe(this.host);
    inject(DestroyRef).onDestroy(() => {
      size.disconnect();
      this.map.remove();
    });

    afterRenderEffect(() => this.drawStops());
    afterRenderEffect(() => this.drawTrikes());
    afterRenderEffect(() => this.keepCityInView());
    afterRenderEffect(() => this.arrangeNames());
  }

  private drawStops(): void {
    this.stopLayer.clearLayers();
    for (const { place, dot } of this.stopMarkers()) {
      marker(place, dot, DOT).addTo(this.stopLayer);
    }
  }

  /** Trikes at the same place stand side by side above it. They lie over names, not under them. */
  private drawTrikes(): void {
    this.trikeLayer.clearLayers();
    for (const trike of this.trikes()) {
      const row = this.trikes().filter((other) => samePlace(other.point, trike.point));
      // The point of the row's middle, seen from the upper left corner of this trike.
      const anchor: L.PointTuple = [TRIKE * (row.length / 2 - row.indexOf(trike)), TRIKE + GAP + DOT / 2];
      marker(toLatLng(trike.point), trikeElement(trike.type), TRIKE, anchor).setZIndexOffset(1000).addTo(this.trikeLayer);
    }
  }

  /** The whole city stays in view, whatever the size of the map, until the visitor moves it (LOOK-5). */
  private keepCityInView(): void {
    this.resized();
    const places = this.stopMarkers().map(({ place }) => place);

    this.map.invalidateSize();
    if (places.length > 0 && !untracked(this.movedByVisitor)) {
      this.map.fitBounds(L.latLngBounds(places), {
        animate: false,
        paddingTopLeft: [SPACE_BESIDE, SPACE_ABOVE],
        paddingBottomRight: [SPACE_BESIDE, SPACE_BELOW],
      });
      this.movedByVisitor.set(false);
    }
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
function marker(place: L.LatLng, element: HTMLElement, size: number, anchor?: L.PointTuple): L.Marker {
  const icon = L.divIcon({ html: element, className: '', iconSize: [size, size], iconAnchor: anchor });
  return L.marker(place, { icon, interactive: false, keyboard: false });
}
