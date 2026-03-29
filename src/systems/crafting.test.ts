import { describe, it, expect } from 'vitest';
import { craftItem } from './crafting.ts';
import { createWorld, createEntity, addComponent } from '../ecs/world.ts';
import { createSurvival } from '../components/survival.ts';
import { createAttributes } from '../components/attributes.ts';
import { createSkills } from '../components/skills.ts';
import {
  createInventory,
  addItem,
  getQuantity,
} from '../components/inventory.ts';
import type { World } from '../ecs/types.ts';

function testWorld(): World {
  const world = createWorld();
  const pid = createEntity(world);
  world.playerId = pid;
  addComponent(world, 'survival', pid, createSurvival());
  addComponent(world, 'attributes', pid, createAttributes());
  addComponent(world, 'skills', pid, createSkills());
  addComponent(world, 'inventory', pid, createInventory(3));
  return world;
}

describe('craftItem', () => {
  it('returns failure for unknown recipe', () => {
    const world = testWorld();
    const result = craftItem(world, 'nonexistent_recipe');
    expect(result.success).toBe(false);
  });

  it('returns failure when inputs are missing', () => {
    const world = testWorld();
    // No fresh_fish in inventory
    const result = craftItem(world, 'cook_fish');
    expect(result.success).toBe(false);
    expect(result.narrativeLine).toContain('fresh_fish');
  });

  it('consumes input items on success', () => {
    const world = testWorld();
    const pid = world.playerId;
    const inv = world.components.inventory[pid]!;
    const invWithFish = addItem(inv, 'fresh_fish', 2);
    addComponent(world, 'inventory', pid, invWithFish);
    craftItem(world, 'cook_fish');
    const invAfter = world.components.inventory[pid]!;
    expect(getQuantity(invAfter, 'fresh_fish')).toBe(1); // used 1, has 1 left
  });

  it('produces output item on success', () => {
    const world = testWorld();
    const pid = world.playerId;
    const inv = world.components.inventory[pid]!;
    const invWithFish = addItem(inv, 'fresh_fish', 1);
    addComponent(world, 'inventory', pid, invWithFish);
    const result = craftItem(world, 'cook_fish');
    expect(result.success).toBe(true);
    const invAfter = world.components.inventory[pid]!;
    expect(getQuantity(invAfter, 'cooked_fish')).toBe(1);
    expect(getQuantity(invAfter, 'fresh_fish')).toBe(0);
  });

  it('awards skill XP on success', () => {
    const world = testWorld();
    const pid = world.playerId;
    const inv = world.components.inventory[pid]!;
    const invWithFish = addItem(inv, 'fresh_fish', 1);
    addComponent(world, 'inventory', pid, invWithFish);
    const skillsBefore = world.components.skills[pid]!.cooking.xp;
    craftItem(world, 'cook_fish');
    const skillsAfter = world.components.skills[pid]!.cooking.xp;
    expect(skillsAfter).toBeGreaterThan(skillsBefore);
  });
});
