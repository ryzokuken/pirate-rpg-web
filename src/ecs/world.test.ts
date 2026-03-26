import { describe, it, expect } from 'vitest';
import { createWorld, createEntity, addComponent, getComponent, queryWith } from './world.ts';

describe('world', () => {
  it('creates unique entity IDs', () => {
    const world = createWorld();
    const a = createEntity(world);
    const b = createEntity(world);
    expect(a).not.toBe(b);
  });

  it('stores and retrieves components', () => {
    const world = createWorld();
    const id = createEntity(world);
    addComponent(world, 'survival', id, { belly: 80, hydration: 80, vigor: 80, nerve: 55, sobriety: 100 });
    expect(getComponent(world, 'survival', id)?.belly).toBe(80);
  });

  it('queryWith returns only entities that have all listed components', () => {
    const world = createWorld();
    const a = createEntity(world);
    const b = createEntity(world);
    addComponent(world, 'survival', a, { belly: 80, hydration: 80, vigor: 80, nerve: 55, sobriety: 100 });
    addComponent(world, 'survival', b, { belly: 70, hydration: 70, vigor: 70, nerve: 50, sobriety: 90 });
    addComponent(world, 'rank', a, { rank: 0 });
    const results = queryWith(world, ['survival', 'rank']);
    expect(results).toContain(a);
    expect(results).not.toContain(b);
  });
});
