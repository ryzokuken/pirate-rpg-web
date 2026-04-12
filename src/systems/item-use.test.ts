import { describe, it, expect } from 'vitest';
import { useItem } from './item-use.ts';
import { createWorld, createEntity, addComponent } from '../ecs/world.ts';
import { createSurvival } from '../components/survival.ts';
import { createInventory, addItem } from '../components/inventory.ts';
import type { World } from '../ecs/types.ts';

function testWorld(): World {
  const world = createWorld();
  const pid = createEntity(world);
  world.playerId = pid;
  addComponent(world, 'survival', pid, createSurvival());
  const inv = addItem(createInventory(3), 'hardtack', 2);
  addComponent(world, 'inventory', pid, { ...inv, coin: 20 });
  return world;
}

describe('useItem', () => {
  it('returns failure if item not in inventory', () => {
    const world = testWorld();
    const result = useItem(world, 'water_ration');
    expect(result.success).toBe(false);
  });

  it('consumes one unit of the item from inventory', () => {
    const world = testWorld();
    useItem(world, 'hardtack');
    const inv = world.components.inventory[world.playerId];
    expect(inv!.slots.find(s => s.itemId === 'hardtack')?.quantity).toBe(1);
  });

  it('removes slot when last item is used', () => {
    const world = testWorld();
    useItem(world, 'hardtack');
    useItem(world, 'hardtack');
    const inv = world.components.inventory[world.playerId];
    expect(inv!.slots.find(s => s.itemId === 'hardtack')).toBeUndefined();
  });

  it('restores belly when consuming food with bellyRestore', () => {
    const world = testWorld();
    // hardtack has bellyRestore: 15
    const survivalBefore = world.components.survival[world.playerId]!;
    world.components.survival[world.playerId] = {
      ...survivalBefore,
      belly: 30,
    };
    useItem(world, 'hardtack');
    const survivalAfter = world.components.survival[world.playerId]!;
    expect(survivalAfter.belly).toBe(Math.min(100, 30 + 15));
  });

  it('applies sobriety and nerve changes from grog', () => {
    const world = testWorld();
    const pid = world.playerId;
    const invWithGrog = addItem(
      world.components.inventory[pid]!,
      'grog',
      1,
    );
    addComponent(world, 'inventory', pid, invWithGrog);
    const before = world.components.survival[pid]!;
    useItem(world, 'grog');
    const after = world.components.survival[pid]!;
    // grog: sobrietyChange: -25, nerveChange: 5
    expect(after.sobriety).toBe(Math.max(0, before.sobriety - 25));
    expect(after.nerve).toBe(Math.min(100, before.nerve + 5));
  });

  it('returns a narrative line on success', () => {
    const world = testWorld();
    const result = useItem(world, 'hardtack');
    expect(result.success).toBe(true);
    expect(result.narrativeLine.length).toBeGreaterThan(0);
  });
});
