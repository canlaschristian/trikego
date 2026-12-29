import { httpResource } from '@angular/common/http';
import { Service } from '@angular/core';

/** A place on the earth, in degrees. */
export interface GeoPoint {
  latitude: number;
  longitude: number;
}

export interface Stop {
  id: string;
  name: string;
  point: GeoPoint;
}

export interface Trike {
  id: string;
  type: 'regular' | 'e-trike';
  point: GeoPoint;
}

/** The stops and trikes of the server. Read once, for the map and for the notice in the panel. */
@Service()
export class CityData {
  readonly stops = httpResource<Stop[]>(() => '/api/stops');
  readonly trikes = httpResource<Trike[]>(() => '/api/map/trikes');
}
