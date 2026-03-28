import { describe, it, expect } from 'vitest';
import { createUIState } from './state.ts';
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
