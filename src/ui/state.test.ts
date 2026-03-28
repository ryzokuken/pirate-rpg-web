import { describe, it, expect } from 'vitest';
import {
  createUIState,
  setScene,
  openPanel,
  closePanel,
  enterLocation,
  returnToCity,
} from './state.ts';
import { buildNewWorld } from '../bootstrap.ts';

describe('createUIState', () => {
  it('derives ocean scene from at-sea phase', () => {
    const world = buildNewWorld();
    world.state.phase = 'at-sea';
    const ui = createUIState(world);
    expect(ui.scene.value).toEqual({ type: 'ocean' });
    expect(ui.panel.value).toBe('none');
  });

  it('derives city scene from in-port phase', () => {
    const world = buildNewWorld();
    world.state.phase = 'in-port';
    world.state.location = 'nassau';
    const ui = createUIState(world);
    expect(ui.scene.value).toEqual({
      type: 'city',
      portId: 'nassau',
    });
  });
});

describe('UIState transitions', () => {
  it('setScene updates scene without affecting panel', () => {
    const ui = createUIState(buildNewWorld());
    openPanel(ui, 'inventory');
    setScene(ui, { type: 'city', portId: 'nassau' });
    expect(ui.scene.value).toEqual({ type: 'city', portId: 'nassau' });
    expect(ui.panel.value).toBe('inventory');
  });

  it('openPanel sets the active panel', () => {
    const ui = createUIState(buildNewWorld());
    openPanel(ui, 'character');
    expect(ui.panel.value).toBe('character');
  });

  it('closePanel returns to none', () => {
    const ui = createUIState(buildNewWorld());
    openPanel(ui, 'skills');
    closePanel(ui);
    expect(ui.panel.value).toBe('none');
  });
});

describe('enterLocation', () => {
  it('transitions scene to location type', () => {
    const world = buildNewWorld();
    const ui = createUIState(world);
    enterLocation(ui, 'tavern');
    expect(ui.scene.value).toEqual({
      type: 'location',
      locationId: 'tavern',
    });
  });

  it('closes any open panel', () => {
    const world = buildNewWorld();
    const ui = createUIState(world);
    openPanel(ui, 'inventory');
    enterLocation(ui, 'tavern');
    expect(ui.panel.value).toBe('none');
  });
});

describe('returnToCity', () => {
  it('transitions scene back to city type', () => {
    const world = buildNewWorld();
    const ui = createUIState(world);
    enterLocation(ui, 'tavern');
    returnToCity(ui, 'nassau');
    expect(ui.scene.value).toEqual({
      type: 'city',
      portId: 'nassau',
    });
  });
});
