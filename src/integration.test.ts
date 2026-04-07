/**
 * Integration smoke tests: item/craft loop end-to-end.
 * Uses buildNewWorld() and real engine functions — no mocks.
 */
import { describe, it, expect } from 'vitest';
import { buildNewWorld } from './bootstrap.ts';
import { runBuyItem, runUseItem } from './engine.ts';
import { addComponent, getComponent } from './ecs/world.ts';
import { addItem, getQuantity } from './components/inventory.ts';
import { craftItem } from './systems/crafting.ts';
import { resolveLocationAction } from './systems/location-actions.ts';
import { LOCATIONS } from './data/locations.ts';

// save.ts uses localStorage — stub it for tests
const store: Record<string, string> = {};
global.localStorage = {
  getItem:    (k: string) => store[k] ?? null,
  setItem:    (k: string, v: string) => { store[k] = v; },
  removeItem: (k: string) => { delete store[k]; },
  clear:      () => { for (const k of Object.keys(store)) delete store[k]; },
  length: 0,
  key: () => null,
};

describe('bootstrap', () => {
  it('new world starts with 50 coin', () => {
    const world = buildNewWorld();
    const inv = getComponent(world, 'inventory', world.playerId)!;
    expect(inv.coin).toBe(50);
  });

  it('new world has starting supplies', () => {
    const world = buildNewWorld();
    const inv = getComponent(world, 'inventory', world.playerId)!;
    expect(getQuantity(inv, 'hardtack')).toBe(3);
    expect(getQuantity(inv, 'water_ration')).toBe(2);
    expect(getQuantity(inv, 'bandages')).toBe(1);
  });
});

describe('buy → use loop', () => {
  it('player can buy salt_pork and use it to restore belly', () => {
    const world = buildNewWorld();
    const pid = world.playerId;

    runBuyItem(world, 'salt_pork', 5);
    expect(getQuantity(getComponent(world, 'inventory', pid)!, 'salt_pork')).toBe(1);
    expect(getComponent(world, 'inventory', pid)!.coin).toBe(45);

    // Set belly to 0 so the restore is measurable
    const survival = getComponent(world, 'survival', pid)!;
    addComponent(world, 'survival', pid, { ...survival, belly: 0 });

    runUseItem(world, 'salt_pork');
    expect(getQuantity(getComponent(world, 'inventory', pid)!, 'salt_pork')).toBe(0);
    expect(getComponent(world, 'survival', pid)!.belly).toBeGreaterThan(0);
  });

  it('use fails gracefully when player has no item', () => {
    const world = buildNewWorld();
    runUseItem(world, 'rum'); // not in starting inventory
    expect(world.log[0]).toContain('have'); // "You don't have..."
  });
});

describe('fish → cook loop', () => {
  it('crafting cook_fish converts fresh_fish to cooked_fish', () => {
    const world = buildNewWorld();
    const pid = world.playerId;
    addComponent(world, 'inventory', pid,
      addItem(getComponent(world, 'inventory', pid)!, 'fresh_fish', 1));

    const result = craftItem(world, 'cook_fish');
    expect(result.success).toBe(true);
    expect(getQuantity(getComponent(world, 'inventory', pid)!, 'fresh_fish')).toBe(0);
    expect(getQuantity(getComponent(world, 'inventory', pid)!, 'cooked_fish')).toBe(1);
  });

  it('docks cook_fish action produces cooked_fish when fresh_fish is present', () => {
    const world = buildNewWorld();
    const pid = world.playerId;
    addComponent(world, 'inventory', pid,
      addItem(getComponent(world, 'inventory', pid)!, 'fresh_fish', 1));

    const cookAction = LOCATIONS['docks']!.actions.find(a => a.id === 'docks_cook_fish')!;
    resolveLocationAction(world, cookAction);

    expect(getQuantity(getComponent(world, 'inventory', pid)!, 'cooked_fish')).toBe(1);
    expect(getQuantity(getComponent(world, 'inventory', pid)!, 'fresh_fish')).toBe(0);
  });

  it('cook_fish action fails gracefully without fresh_fish', () => {
    const world = buildNewWorld();
    const cookAction = LOCATIONS['docks']!.actions.find(a => a.id === 'docks_cook_fish')!;
    const result = resolveLocationAction(world, cookAction);
    expect(result.narrativeLines.some(l => l.includes('fresh_fish'))).toBe(true);
  });
});

describe('market capacity guard', () => {
  it('buy fails when inventory is full for a new item', () => {
    const world = buildNewWorld();
    const pid = world.playerId;
    const inv = getComponent(world, 'inventory', pid)!;
    // Seal inventory by setting capacity to current slot count
    addComponent(world, 'inventory', pid, { ...inv, capacity: inv.slots.length });

    runBuyItem(world, 'rope', 8); // rope not yet in inventory
    expect(world.log[0]).toContain('full');
  });
});
