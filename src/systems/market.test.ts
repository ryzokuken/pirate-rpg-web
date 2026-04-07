import { describe, it, expect } from 'vitest';
import { buyItem } from './market.ts';
import { createWorld, createEntity, addComponent } from '../ecs/world.ts';
import { createInventory, getQuantity } from '../components/inventory.ts';
import type { World } from '../ecs/types.ts';

function testWorld(coin: number): World {
  const world = createWorld();
  const pid = createEntity(world);
  world.playerId = pid;
  addComponent(world, 'inventory', pid, { ...createInventory(3), coin });
  return world;
}

describe('buyItem', () => {
  it('returns failure when player cannot afford item', () => {
    const world = testWorld(1);
    const result = buyItem(world, 'salt_pork', 5);
    expect(result.success).toBe(false);
    expect(result.narrativeLine).toContain('coin');
  });

  it('deducts coin from player on purchase', () => {
    const world = testWorld(20);
    buyItem(world, 'hardtack', 2);
    const inv = world.components.inventory[world.playerId]!;
    expect(inv.coin).toBe(18);
  });

  it('adds item to inventory on purchase', () => {
    const world = testWorld(20);
    buyItem(world, 'hardtack', 2);
    const inv = world.components.inventory[world.playerId]!;
    expect(getQuantity(inv, 'hardtack')).toBe(1);
  });

  it('rejects purchase when inventory is full and item is new', () => {
    const world = createWorld();
    const pid = createEntity(world);
    world.playerId = pid;
    // capacity 1, already holding one distinct item
    addComponent(world, 'inventory', pid, {
      capacity: 1,
      coin: 20,
      slots: [{ itemId: 'hardtack', quantity: 3 }],
    });
    const result = buyItem(world, 'rope', 8);
    expect(result.success).toBe(false);
    expect(result.narrativeLine).toContain('full');
  });

  it('allows buying more of an already-held item when full', () => {
    const world = createWorld();
    const pid = createEntity(world);
    world.playerId = pid;
    addComponent(world, 'inventory', pid, {
      capacity: 1,
      coin: 20,
      slots: [{ itemId: 'hardtack', quantity: 3 }],
    });
    const result = buyItem(world, 'hardtack', 2);
    expect(result.success).toBe(true);
  });

  it('returns success narrative on purchase', () => {
    const world = testWorld(20);
    const result = buyItem(world, 'water_ration', 2);
    expect(result.success).toBe(true);
    expect(result.narrativeLine.length).toBeGreaterThan(0);
  });
});
