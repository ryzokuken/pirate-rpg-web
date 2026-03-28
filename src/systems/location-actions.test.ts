import { describe, it, expect } from 'vitest';
import { resolveLocationAction } from './location-actions.ts';
import { createWorld, createEntity, addComponent } from '../ecs/world.ts';
import { createSurvival } from '../components/survival.ts';
import { createAttributes } from '../components/attributes.ts';
import { createSkills } from '../components/skills.ts';
import { createDiscovery } from '../components/discovery.ts';
import { LOCATIONS } from '../data/locations.ts';
import type { World } from '../ecs/types.ts';

function testWorld(): World {
  const world = createWorld();
  const pid = createEntity(world);
  world.playerId = pid;
  addComponent(world, 'survival', pid, createSurvival());
  addComponent(world, 'attributes', pid, createAttributes());
  addComponent(world, 'skills', pid, createSkills());
  addComponent(world, 'discovery', pid, createDiscovery([]));
  return world;
}

describe('resolveLocationAction', () => {
  it('produces narrative lines from effects', () => {
    const world = testWorld();
    const action = LOCATIONS['docks']!.actions[0]!;
    const result = resolveLocationAction(world, action);
    expect(result.narrativeLines.length).toBeGreaterThan(0);
  });

  it('applies survival effects', () => {
    const world = testWorld();
    const before = world.components.survival[world.playerId]!;
    const hydBefore = before.hydration;
    const action = LOCATIONS['docks']!.actions[0]!;
    resolveLocationAction(world, action);
    const after = world.components.survival[world.playerId]!;
    expect(after.hydration).toBe(Math.min(100, hydBefore + 20));
  });

  it('awards xp from effects', () => {
    const world = testWorld();
    const action = LOCATIONS['tavern']!.actions[1]!;
    const result = resolveLocationAction(world, action);
    expect(result.xpGains.persuasion).toBe(4);
  });

  it('reveals locations from discoveryReveals', () => {
    const world = testWorld();
    const action = LOCATIONS['docks']!.actions[1]!;
    resolveLocationAction(world, action);
    const disc = world.components.discovery[world.playerId]!;
    expect(disc.locations['shipyard']).toBe('hinted');
  });
});
