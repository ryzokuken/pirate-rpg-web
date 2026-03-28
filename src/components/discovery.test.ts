import { describe, it, expect } from 'vitest';
import {
  createDiscovery,
  getLocationState,
  revealLocation,
  hintLocation,
} from './discovery.ts';

describe('discovery component', () => {
  it('creates with initial known locations', () => {
    const d = createDiscovery(['docks', 'tavern']);
    expect(getLocationState(d, 'docks')).toBe('known');
    expect(getLocationState(d, 'tavern')).toBe('known');
    expect(getLocationState(d, 'shipyard')).toBe('unknown');
  });

  it('reveals an unknown location to known', () => {
    const d = createDiscovery([]);
    const updated = revealLocation(d, 'docks');
    expect(getLocationState(updated, 'docks')).toBe('known');
  });

  it('hints an unknown location', () => {
    const d = createDiscovery([]);
    const updated = hintLocation(d, 'shipyard');
    expect(getLocationState(updated, 'shipyard')).toBe('hinted');
  });

  it('reveal overrides hinted state', () => {
    const d = createDiscovery([]);
    const hinted = hintLocation(d, 'shipyard');
    const revealed = revealLocation(hinted, 'shipyard');
    expect(getLocationState(revealed, 'shipyard')).toBe('known');
  });

  it('hint does not downgrade known state', () => {
    const d = createDiscovery(['docks']);
    const updated = hintLocation(d, 'docks');
    expect(getLocationState(updated, 'docks')).toBe('known');
  });
});
