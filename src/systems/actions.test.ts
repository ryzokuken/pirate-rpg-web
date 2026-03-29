import { describe, it, expect, vi } from 'vitest';
import { resolveAction } from './actions.ts';
import * as skillsModule from './skills.ts';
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
    vi.spyOn(skillsModule, 'rollSkillCheck').mockReturnValue(true);
    const world = testWorld();
    resolveAction(world, 'fish');
    vi.restoreAllMocks();
    expect(getQuantity(world.components.inventory[world.playerId]!, 'fresh_fish')).toBe(2);
  });

  it('does not add fish to inventory on failure', () => {
    vi.spyOn(skillsModule, 'rollSkillCheck').mockReturnValue(false);
    const world = testWorld();
    resolveAction(world, 'fish');
    vi.restoreAllMocks();
    expect(getQuantity(world.components.inventory[world.playerId]!, 'fresh_fish')).toBe(0);
  });
});
