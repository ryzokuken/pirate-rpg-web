import { describe, it, expect } from 'vitest';
import { resolveAction } from './actions.ts';
import { createWorld, createEntity, addComponent } from '../ecs/world.ts';
import { createSurvival } from '../components/survival.ts';
import { createAttributes } from '../components/attributes.ts';
import { createSkills } from '../components/skills.ts';
import {
  createInventory,
  getQuantity,
} from '../components/inventory.ts';

function testWorld() {
  const world = createWorld();
  const pid = createEntity(world);
  world.playerId = pid;
  addComponent(world, 'survival', pid, createSurvival());
  addComponent(world, 'attributes', pid, createAttributes());
  addComponent(world, 'skills', pid, createSkills());
  addComponent(world, 'inventory', pid, createInventory(3));
  return world;
}

describe('fish action', () => {
  it('awards fishing XP regardless of outcome', () => {
    const world = testWorld();
    const result = resolveAction(world, 'fish');
    expect(result.xpGains.fishing).toBeGreaterThan(0);
  });

  it('adds fresh_fish to inventory on success', () => {
    const world = testWorld();
    // Set high finesse/wits to guarantee success
    const attrs = world.components.attributes[world.playerId];
    if (attrs) {
      attrs.finesse = 10;
      attrs.wits = 10;
    }
    resolveAction(world, 'fish');
    const inv = world.components.inventory[world.playerId];
    if (inv) {
      expect(getQuantity(inv, 'fresh_fish')).toBe(2);
    }
  });
});
