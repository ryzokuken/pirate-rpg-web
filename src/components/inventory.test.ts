import { describe, it, expect } from 'vitest';
import {
  createInventory,
  addItem,
  removeItem,
  hasItem,
  getQuantity,
} from './inventory.ts';

describe('inventory helpers', () => {
  it('createInventory starts with 0 coin and empty slots', () => {
    const inv = createInventory(3);
    expect(inv.coin).toBe(0);
    expect(inv.slots).toHaveLength(0);
    expect(inv.capacity).toBe(14); // 5 + 3*3
  });

  it('addItem creates a new slot', () => {
    const inv = createInventory(3);
    const updated = addItem(inv, 'hardtack', 2);
    expect(updated.slots).toHaveLength(1);
    expect(updated.slots[0]!.itemId).toBe('hardtack');
    expect(updated.slots[0]!.quantity).toBe(2);
  });

  it('addItem stacks onto existing slot', () => {
    const inv = createInventory(3);
    const first = addItem(inv, 'hardtack', 2);
    const stacked = addItem(first, 'hardtack', 3);
    expect(stacked.slots).toHaveLength(1);
    expect(stacked.slots[0]!.quantity).toBe(5);
  });

  it('addItem keeps different items in separate slots', () => {
    const inv = createInventory(3);
    const withFood = addItem(inv, 'hardtack', 1);
    const withBoth = addItem(withFood, 'water_ration', 2);
    expect(withBoth.slots).toHaveLength(2);
  });

  it('removeItem reduces quantity', () => {
    const inv = addItem(createInventory(3), 'hardtack', 5);
    const result = removeItem(inv, 'hardtack', 2);
    expect(result).not.toBeNull();
    expect(result!.slots[0]!.quantity).toBe(3);
  });

  it('removeItem removes slot when quantity reaches 0', () => {
    const inv = addItem(createInventory(3), 'hardtack', 2);
    const result = removeItem(inv, 'hardtack', 2);
    expect(result).not.toBeNull();
    expect(result!.slots).toHaveLength(0);
  });

  it('removeItem returns null when insufficient quantity', () => {
    const inv = addItem(createInventory(3), 'hardtack', 1);
    const result = removeItem(inv, 'hardtack', 5);
    expect(result).toBeNull();
  });

  it('removeItem returns null for absent item', () => {
    const inv = createInventory(3);
    const result = removeItem(inv, 'hardtack', 1);
    expect(result).toBeNull();
  });

  it('hasItem returns true when item present in sufficient quantity', () => {
    const inv = addItem(createInventory(3), 'hardtack', 3);
    expect(hasItem(inv, 'hardtack', 3)).toBe(true);
    expect(hasItem(inv, 'hardtack', 4)).toBe(false);
  });

  it('getQuantity returns 0 for absent item', () => {
    expect(getQuantity(createInventory(3), 'hardtack')).toBe(0);
  });
});
