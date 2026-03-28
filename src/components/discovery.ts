import type { DiscoveryState } from '../data/locations.ts';

export interface DiscoveryComponent {
  locations: Record<string, DiscoveryState>;
}

export function createDiscovery(
  knownIds: string[],
): DiscoveryComponent {
  const locations: Record<string, DiscoveryState> = {};
  for (const id of knownIds) {
    locations[id] = 'known';
  }
  return { locations };
}

export function getLocationState(
  d: DiscoveryComponent,
  locationId: string,
): DiscoveryState {
  return d.locations[locationId] ?? 'unknown';
}

export function revealLocation(
  d: DiscoveryComponent,
  locationId: string,
): DiscoveryComponent {
  return {
    locations: { ...d.locations, [locationId]: 'known' },
  };
}

export function hintLocation(
  d: DiscoveryComponent,
  locationId: string,
): DiscoveryComponent {
  if (d.locations[locationId] === 'known') return d;
  return {
    locations: { ...d.locations, [locationId]: 'hinted' },
  };
}
