import { describe, it, expect, beforeEach } from 'vitest';
import { saveWorld, loadWorld, clearSave } from './save.ts';
import { createWorld } from './ecs/world.ts';

const store: Record<string, string> = {};
global.localStorage = {
  getItem:    (k: string) => store[k] ?? null,
  setItem:    (k: string, v: string) => { store[k] = v; },
  removeItem: (k: string) => { delete store[k]; },
  clear:      () => { for (const k of Object.keys(store)) delete store[k]; },
  length: 0,
  key: () => null,
};

describe('save', () => {
  beforeEach(() => localStorage.clear());

  it('round-trips a world through localStorage', () => {
    const world = createWorld();
    world.state.day = 42;
    saveWorld(world);
    expect(loadWorld()?.state.day).toBe(42);
  });

  it('returns null when no save exists', () => {
    expect(loadWorld()).toBeNull();
  });

  it('clearSave removes the save', () => {
    saveWorld(createWorld());
    clearSave();
    expect(loadWorld()).toBeNull();
  });
});
