# MVP Phase 4: Item & Crafting Loop — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Close the item loop — fishing produces items, players can consume food/water/rum from inventory, cooking turns raw fish into meals, and the Nassau market sells supplies for coin.

**Architecture:** Extend `InventoryComponent` with `coin`, add pure helper functions there. New systems for item use and crafting stay pure (take `World`, mutate components, return result). Market shop data lives in `src/data/locations.ts` as `shopItems` on location definitions. Shop buy flows through a new `onBuyItem` callback from `main.tsx → App.tsx → Location.tsx`. Item use flows through a new `onUseItem` callback from `main.tsx → App.tsx → Inventory.tsx`.

**Tech Stack:** Preact + signals, TypeScript strict, Vitest, existing ECS/component architecture.

---

## File Map

### New files
- `src/components/inventory.test.ts` — unit tests for inventory helpers
- `src/systems/item-use.ts` — `useItem(world, itemId)` applies item consumption effects
- `src/systems/item-use.test.ts` — unit tests
- `src/data/recipes.ts` — crafting/cooking recipe definitions
- `src/systems/crafting.ts` — `craftItem(world, recipeId)` consumes inputs, produces output
- `src/systems/crafting.test.ts` — unit tests
- `src/systems/market.ts` — `buyItem(world, itemId, price)` deducts coin, adds item
- `src/systems/market.test.ts` — unit tests

### Modified files
- `src/components/inventory.ts` — add `coin: number`, add pure helper functions
- `src/data/locations.ts` — add `ShopItem` interface + `shopItems` to `LocationDef`; add shop items to market and tavern; add cook_fish craft action to docks
- `src/systems/actions.ts` — fish action adds `fresh_fish` to inventory on success
- `src/systems/location-actions.ts` — handle `type: 'craft'` in `LocationEffect`
- `src/ui/scenes/Location.tsx` — add shop section, accept `onBuyItem` prop
- `src/ui/panels/Inventory.tsx` — add "Use" button for consumable items, accept `onUseItem` prop
- `src/ui/App.tsx` — add `onBuyItem` and `onUseItem` props, thread through
- `src/main.tsx` — add `onBuyItem` and `onUseItem` callbacks wired to systems
- `src/bootstrap.ts` — give player starting coin (50) + starting items

---

## Task 1: Inventory helpers + coin

**Files:**
- Modify: `src/components/inventory.ts`
- Create: `src/components/inventory.test.ts`

- [ ] **Step 1: Write failing tests for inventory helpers**

```typescript
// src/components/inventory.test.ts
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm exec vitest run src/components/inventory.test.ts`
Expected: FAIL — `coin`, `addItem`, `removeItem`, `hasItem`, `getQuantity` not found

- [ ] **Step 3: Extend InventoryComponent with coin and helpers**

Replace `src/components/inventory.ts` with:

```typescript
export interface ItemSlot {
  itemId:   string;
  quantity: number;
}

export interface InventoryComponent {
  slots:    ItemSlot[];
  capacity: number;
  coin:     number;
}

export function createInventory(brawn: number): InventoryComponent {
  return { slots: [], capacity: 5 + brawn * 3, coin: 0 };
}

export function addItem(
  inv: InventoryComponent,
  itemId: string,
  qty: number,
): InventoryComponent {
  const existing = inv.slots.find(s => s.itemId === itemId);
  if (existing) {
    return {
      ...inv,
      slots: inv.slots.map(s =>
        s.itemId === itemId ? { ...s, quantity: s.quantity + qty } : s,
      ),
    };
  }
  return { ...inv, slots: [...inv.slots, { itemId, quantity: qty }] };
}

export function removeItem(
  inv: InventoryComponent,
  itemId: string,
  qty: number,
): InventoryComponent | null {
  const slot = inv.slots.find(s => s.itemId === itemId);
  if (!slot || slot.quantity < qty) return null;
  if (slot.quantity === qty) {
    return { ...inv, slots: inv.slots.filter(s => s.itemId !== itemId) };
  }
  return {
    ...inv,
    slots: inv.slots.map(s =>
      s.itemId === itemId ? { ...s, quantity: s.quantity - qty } : s,
    ),
  };
}

export function hasItem(
  inv: InventoryComponent,
  itemId: string,
  qty: number = 1,
): boolean {
  return getQuantity(inv, itemId) >= qty;
}

export function getQuantity(inv: InventoryComponent, itemId: string): number {
  return inv.slots.find(s => s.itemId === itemId)?.quantity ?? 0;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm exec vitest run src/components/inventory.test.ts`
Expected: 10 tests PASS

- [ ] **Step 5: Run full test suite to check no regressions**

Run: `pnpm test`
Expected: all tests pass

- [ ] **Step 6: Commit**

```bash
git add src/components/inventory.ts src/components/inventory.test.ts
git commit -m "feat(components): add coin and inventory helpers (addItem, removeItem, hasItem)"
```

---

## Task 2: Item use system

**Files:**
- Create: `src/systems/item-use.ts`
- Create: `src/systems/item-use.test.ts`

- [ ] **Step 1: Write failing tests**

```typescript
// src/systems/item-use.test.ts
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
    const inv = world.components.inventory[world.playerId]!;
    expect(inv.slots.find(s => s.itemId === 'hardtack')?.quantity).toBe(1);
  });

  it('removes slot when last item is used', () => {
    const world = testWorld();
    useItem(world, 'hardtack');
    useItem(world, 'hardtack');
    const inv = world.components.inventory[world.playerId]!;
    expect(inv.slots.find(s => s.itemId === 'hardtack')).toBeUndefined();
  });

  it('restores belly when consuming food with bellyRestore', () => {
    const world = testWorld();
    // hardtack has bellyRestore: 15
    const survivalBefore = world.components.survival[world.playerId]!;
    const bellyBefore = survivalBefore.belly;
    // Reduce belly to test restoration
    world.components.survival[world.playerId] = { ...survivalBefore, belly: 30 };
    useItem(world, 'hardtack');
    const survivalAfter = world.components.survival[world.playerId]!;
    expect(survivalAfter.belly).toBe(Math.min(100, 30 + 15));
  });

  it('applies sobriety and nerve changes from grog', () => {
    const world = testWorld();
    const pid = world.playerId;
    const invWithGrog = addItem(world.components.inventory[pid]!, 'grog', 1);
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm exec vitest run src/systems/item-use.test.ts`
Expected: FAIL — module not found

- [ ] **Step 3: Implement useItem**

```typescript
// src/systems/item-use.ts
import type { World } from '../ecs/types.ts';
import { getComponent, addComponent } from '../ecs/world.ts';
import { removeItem } from '../components/inventory.ts';
import type { SurvivalComponent } from '../components/survival.ts';
import { ITEMS } from '../data/items.ts';

export interface ItemUseResult {
  success: boolean;
  narrativeLine: string;
}

const USE_LINES: Record<string, string> = {
  hardtack:     'You gnaw on the hardtack. It tastes like salted wood, but your stomach quiets.',
  salt_pork:    'You tear into the salt pork. Fatty and preserved, but real food.',
  cooked_fish:  'You eat the cooked fish while it is still warm. Much better than hardtack.',
  citrus:       'You eat the citrus fruit. Sharp and sweet — your gums thank you.',
  water_ration: 'You drink the water ration slowly. Clean water is never wasted.',
  grog:         'You drink the grog. It burns, then spreads warm through your chest.',
  rum:          'You take a long pull of rum. The world softens a little.',
  bandages:     'You apply the bandages as best you can.',
};

export function useItem(world: World, itemId: string): ItemUseResult {
  const pid = world.playerId;
  const inventory = getComponent(world, 'inventory', pid);
  const survival = getComponent(world, 'survival', pid);

  if (!inventory || !survival) {
    return { success: false, narrativeLine: '' };
  }

  const updatedInv = removeItem(inventory, itemId, 1);
  if (!updatedInv) {
    return { success: false, narrativeLine: `You do not have any ${itemId}.` };
  }

  const def = ITEMS[itemId];
  if (!def) {
    return { success: false, narrativeLine: `Unknown item: ${itemId}.` };
  }

  const clamp = (v: number): number => Math.max(0, Math.min(100, v));
  let s: SurvivalComponent = { ...survival };

  if (def.bellyRestore     !== undefined) s = { ...s, belly:    clamp(s.belly     + def.bellyRestore) };
  if (def.hydrationRestore !== undefined) s = { ...s, hydration: clamp(s.hydration + def.hydrationRestore) };
  if (def.sobrietyChange   !== undefined) s = { ...s, sobriety:  clamp(s.sobriety  + def.sobrietyChange) };
  if (def.nerveChange      !== undefined) s = { ...s, nerve:     clamp(s.nerve     + def.nerveChange) };

  addComponent(world, 'inventory', pid, updatedInv);
  addComponent(world, 'survival', pid, s);

  const line = USE_LINES[itemId] ?? `You use the ${def.name}.`;
  return { success: true, narrativeLine: line };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm exec vitest run src/systems/item-use.test.ts`
Expected: 6 tests PASS

- [ ] **Step 5: Run full suite**

Run: `pnpm test`
Expected: all tests pass

- [ ] **Step 6: Commit**

```bash
git add src/systems/item-use.ts src/systems/item-use.test.ts
git commit -m "feat(systems): add item use system — consume food/drink/medicine from inventory"
```

---

## Task 3: Fishing produces inventory items

**Files:**
- Modify: `src/systems/actions.ts:75-82` — fish case

- [ ] **Step 1: Add inventory addItem import and fish → items logic**

In `src/systems/actions.ts`, add import at top:

```typescript
import { addItem } from '../components/inventory.ts';
```

Replace the `case 'fish':` block:

```typescript
    case 'fish': {
      const fishInventory = getComponent(world, 'inventory', playerId);
      const success = rollSkillCheck(getSkillCheck(attrs.finesse, attrs.wits, skills.fishing, penalty));
      if (success) {
        lines.push("You pull up two decent fish. Fresh catch — it will improve tonight's meal.");
        xpGains.fishing = 6;
        if (fishInventory) {
          addComponent(world, 'inventory', playerId, addItem(fishInventory, 'fresh_fish', 2));
        }
      } else {
        lines.push('The line sits in the water for an hour. Nothing takes the hook.');
        xpGains.fishing = 2;
      }
      break;
    }
```

- [ ] **Step 2: Write a test for fishing → items**

Add to `src/systems/actions.test.ts` (or create if absent — check with `ls src/systems/*.test.ts`):

```typescript
// If creating src/systems/actions.test.ts
import { describe, it, expect, vi } from 'vitest';
import { resolveAction } from './actions.ts';
import { createWorld, createEntity, addComponent } from '../ecs/world.ts';
import { createSurvival } from '../components/survival.ts';
import { createAttributes } from '../components/attributes.ts';
import { createSkills, awardXp } from './skills.ts';
import { createInventory, getQuantity } from '../components/inventory.ts';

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
});
```

If `src/systems/actions.test.ts` already exists, just add the new describe block to it.

- [ ] **Step 3: Run type check**

Run: `pnpm exec tsc --noEmit`
Expected: clean

- [ ] **Step 4: Run full test suite**

Run: `pnpm test`
Expected: all tests pass

- [ ] **Step 5: Commit**

```bash
git add src/systems/actions.ts src/systems/actions.test.ts
git commit -m "feat(systems): fishing action adds fresh_fish to inventory on success"
```

---

## Task 4: Recipes data file

**Files:**
- Create: `src/data/recipes.ts`

- [ ] **Step 1: Create recipe definitions**

```typescript
// src/data/recipes.ts
import type { SkillName } from '../components/skills.ts';

export interface RecipeDef {
  id:           string;
  label:        string;
  inputs:       Array<{ itemId: string; qty: number }>;
  output:       { itemId: string; qty: number };
  awardSkill?:  SkillName;
  awardXp?:     number;
  description:  string;
}

export const RECIPES: Record<string, RecipeDef> = {
  cook_fish: {
    id:          'cook_fish',
    label:       'Cook fresh fish',
    inputs:      [{ itemId: 'fresh_fish', qty: 1 }],
    output:      { itemId: 'cooked_fish', qty: 1 },
    awardSkill:  'cooking',
    awardXp:     8,
    description: 'Turn raw fish into a proper meal over the ship\'s fire.',
  },
};
```

- [ ] **Step 2: Verify no type errors**

Run: `pnpm exec tsc --noEmit`
Expected: clean

- [ ] **Step 3: Commit**

```bash
git add src/data/recipes.ts
git commit -m "feat(data): add crafting/cooking recipe definitions"
```

---

## Task 5: Crafting system

**Files:**
- Create: `src/systems/crafting.ts`
- Create: `src/systems/crafting.test.ts`

- [ ] **Step 1: Write failing tests**

```typescript
// src/systems/crafting.test.ts
import { describe, it, expect } from 'vitest';
import { craftItem } from './crafting.ts';
import { createWorld, createEntity, addComponent } from '../ecs/world.ts';
import { createSurvival } from '../components/survival.ts';
import { createAttributes } from '../components/attributes.ts';
import { createSkills } from './skills.ts';
import { createInventory, addItem, getQuantity } from '../components/inventory.ts';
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
    addComponent(world, 'inventory', pid, addItem(
      world.components.inventory[pid]!, 'fresh_fish', 2,
    ));
    craftItem(world, 'cook_fish');
    const inv = world.components.inventory[pid]!;
    expect(getQuantity(inv, 'fresh_fish')).toBe(1); // used 1, has 1 left
  });

  it('produces output item on success', () => {
    const world = testWorld();
    const pid = world.playerId;
    addComponent(world, 'inventory', pid, addItem(
      world.components.inventory[pid]!, 'fresh_fish', 1,
    ));
    const result = craftItem(world, 'cook_fish');
    expect(result.success).toBe(true);
    const inv = world.components.inventory[pid]!;
    expect(getQuantity(inv, 'cooked_fish')).toBe(1);
    expect(getQuantity(inv, 'fresh_fish')).toBe(0);
  });

  it('awards skill XP on success', () => {
    const world = testWorld();
    const pid = world.playerId;
    addComponent(world, 'inventory', pid, addItem(
      world.components.inventory[pid]!, 'fresh_fish', 1,
    ));
    const skillsBefore = world.components.skills[pid]!.cooking.xp;
    craftItem(world, 'cook_fish');
    const skillsAfter = world.components.skills[pid]!.cooking.xp;
    expect(skillsAfter).toBeGreaterThan(skillsBefore);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm exec vitest run src/systems/crafting.test.ts`
Expected: FAIL — module not found

- [ ] **Step 3: Implement craftItem**

```typescript
// src/systems/crafting.ts
import type { World } from '../ecs/types.ts';
import { getComponent, addComponent } from '../ecs/world.ts';
import { RECIPES } from '../data/recipes.ts';
import { hasItem, removeItem, addItem } from '../components/inventory.ts';
import { awardXp } from './skills.ts';

export interface CraftResult {
  success: boolean;
  narrativeLine: string;
}

export function craftItem(world: World, recipeId: string): CraftResult {
  const recipe = RECIPES[recipeId];
  if (!recipe) {
    return { success: false, narrativeLine: 'Unknown recipe.' };
  }

  const pid = world.playerId;
  const inventory = getComponent(world, 'inventory', pid);
  const skills = getComponent(world, 'skills', pid);

  if (!inventory || !skills) {
    return { success: false, narrativeLine: '' };
  }

  for (const input of recipe.inputs) {
    if (!hasItem(inventory, input.itemId, input.qty)) {
      return {
        success: false,
        narrativeLine: `You need ${input.qty}× ${input.itemId} to craft this.`,
      };
    }
  }

  let updatedInventory = inventory;
  for (const input of recipe.inputs) {
    const removed = removeItem(updatedInventory, input.itemId, input.qty);
    if (!removed) return { success: false, narrativeLine: 'Crafting failed.' };
    updatedInventory = removed;
  }

  updatedInventory = addItem(
    updatedInventory, recipe.output.itemId, recipe.output.qty,
  );
  addComponent(world, 'inventory', pid, updatedInventory);

  let updatedSkills = skills;
  if (recipe.awardSkill && recipe.awardXp) {
    updatedSkills = awardXp(updatedSkills, recipe.awardSkill, recipe.awardXp);
    addComponent(world, 'skills', pid, updatedSkills);
  }

  return {
    success: true,
    narrativeLine: `You cook the fish properly. The smell makes your stomach growl.`,
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm exec vitest run src/systems/crafting.test.ts`
Expected: 5 tests PASS

- [ ] **Step 5: Run full suite**

Run: `pnpm test`
Expected: all tests pass

- [ ] **Step 6: Commit**

```bash
git add src/data/recipes.ts src/systems/crafting.ts src/systems/crafting.test.ts
git commit -m "feat(systems): add crafting system with cook_fish recipe"
```

---

## Task 6: Craft effect type in location-actions

**Files:**
- Modify: `src/data/locations.ts` — extend `LocationEffect` with `type: 'craft'`
- Modify: `src/systems/location-actions.ts` — handle craft type

- [ ] **Step 1: Extend LocationEffect and add craft action to Docks**

In `src/data/locations.ts`, change:

```typescript
export interface LocationEffect {
  type: 'narrative' | 'xp' | 'survival';
  text: string;
  skill?: SkillName;
  amount?: number;
  stat?: string;
  delta?: number;
}
```

to:

```typescript
export interface LocationEffect {
  type: 'narrative' | 'xp' | 'survival' | 'craft';
  text: string;
  skill?: SkillName;
  amount?: number;
  stat?: string;
  delta?: number;
  recipeId?: string;
}
```

Then add a new action to `LOCATIONS.docks.actions` array (after the existing actions):

```typescript
      {
        id: 'docks_cook_fish',
        label: 'Cook your catch',
        description: 'Turn raw fish into a proper meal (requires fresh fish)',
        effects: [
          {
            type: 'craft',
            recipeId: 'cook_fish',
            text: 'You set up your cook pot on the dock.',
          },
        ],
      },
```

- [ ] **Step 2: Handle craft type in resolveLocationAction**

In `src/systems/location-actions.ts`, add import at top:

```typescript
import { craftItem } from './crafting.ts';
```

In the effect loop in `resolveLocationAction`, add after the existing survival block:

```typescript
    if (effect.type === 'craft' && effect.recipeId) {
      const craftResult = craftItem(world, effect.recipeId);
      if (craftResult.narrativeLine) lines.push(craftResult.narrativeLine);
    }
```

- [ ] **Step 3: Run type check**

Run: `pnpm exec tsc --noEmit`
Expected: clean

- [ ] **Step 4: Run full suite**

Run: `pnpm test`
Expected: all tests pass

- [ ] **Step 5: Commit**

```bash
git add src/data/locations.ts src/systems/location-actions.ts
git commit -m "feat: add craft effect type and cook fish action at docks"
```

---

## Task 7: Market buy system

**Files:**
- Create: `src/systems/market.ts`
- Create: `src/systems/market.test.ts`
- Modify: `src/data/locations.ts` — add `ShopItem` + `shopItems` to `LocationDef`; add shop items to market and tavern

- [ ] **Step 1: Write failing tests**

```typescript
// src/systems/market.test.ts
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

  it('returns success narrative on purchase', () => {
    const world = testWorld(20);
    const result = buyItem(world, 'water_ration', 2);
    expect(result.success).toBe(true);
    expect(result.narrativeLine.length).toBeGreaterThan(0);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm exec vitest run src/systems/market.test.ts`
Expected: FAIL — module not found

- [ ] **Step 3: Implement buyItem**

```typescript
// src/systems/market.ts
import type { World } from '../ecs/types.ts';
import { getComponent, addComponent } from '../ecs/world.ts';
import { addItem } from '../components/inventory.ts';
import { ITEMS } from '../data/items.ts';

export interface BuyResult {
  success: boolean;
  narrativeLine: string;
}

export function buyItem(
  world: World,
  itemId: string,
  price: number,
): BuyResult {
  const pid = world.playerId;
  const inventory = getComponent(world, 'inventory', pid);
  const def = ITEMS[itemId];

  if (!inventory || !def) {
    return { success: false, narrativeLine: 'Cannot complete purchase.' };
  }

  if (inventory.coin < price) {
    return {
      success: false,
      narrativeLine: `You need ${price} coin for ${def.name}, but only have ${inventory.coin}.`,
    };
  }

  const updated = addItem(
    { ...inventory, coin: inventory.coin - price },
    itemId,
    1,
  );
  addComponent(world, 'inventory', pid, updated);

  return {
    success: true,
    narrativeLine: `You buy ${def.name} for ${price} coin.`,
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm exec vitest run src/systems/market.test.ts`
Expected: 4 tests PASS

- [ ] **Step 5: Add ShopItem + shopItems to LocationDef and populate market and tavern**

In `src/data/locations.ts`, add after the `LocationActionDef` interface:

```typescript
export interface ShopItem {
  itemId: string;
  price:  number;
}
```

Add `shopItems?: ShopItem[];` to `LocationDef`:

```typescript
export interface LocationDef {
  id:           string;
  name:         string;
  icon:         string;
  description:  string;
  npcsPresent?: string[];
  actions:      LocationActionDef[];
  shopItems?:   ShopItem[];
}
```

Add `shopItems` to the `market` entry in `LOCATIONS`:

```typescript
    shopItems: [
      { itemId: 'hardtack',     price: 2 },
      { itemId: 'salt_pork',    price: 5 },
      { itemId: 'water_ration', price: 2 },
      { itemId: 'bandages',     price: 4 },
      { itemId: 'citrus',       price: 6 },
      { itemId: 'rope',         price: 8 },
      { itemId: 'fishing_line', price: 3 },
    ],
```

Add `shopItems` to the `tavern` entry in `LOCATIONS`:

```typescript
    shopItems: [
      { itemId: 'grog', price: 3 },
      { itemId: 'rum',  price: 5 },
    ],
```

- [ ] **Step 6: Run type check**

Run: `pnpm exec tsc --noEmit`
Expected: clean

- [ ] **Step 7: Run full suite**

Run: `pnpm test`
Expected: all tests pass

- [ ] **Step 8: Commit**

```bash
git add src/systems/market.ts src/systems/market.test.ts src/data/locations.ts
git commit -m "feat(systems): add market buy system; add shop items to Nassau market and tavern"
```

---

## Task 8: Location scene shop UI + buy callback wiring

**Files:**
- Modify: `src/ui/scenes/Location.tsx` — add shop section and `onBuyItem` prop
- Modify: `src/ui/App.tsx` — add `onBuyItem` prop and thread to Location
- Modify: `src/main.tsx` — add `onBuyItem` callback
- Modify: `src/styles.css` — add shop section styles

- [ ] **Step 1: Update Location.tsx with shop rendering**

Replace `src/ui/scenes/Location.tsx` with:

```tsx
// src/ui/scenes/Location.tsx
import type { World } from '../../ecs/types.ts';
import type { UIState } from '../state.ts';
import { returnToCity } from '../state.ts';
import { getComponent } from '../../ecs/world.ts';
import { getQuantity } from '../../components/inventory.ts';
import { LOCATIONS, type LocationActionDef } from '../../data/locations.ts';
import { ITEMS } from '../../data/items.ts';

interface LocationProps {
  world: World;
  ui: UIState;
  locationId: string;
  onLocationAction: (action: LocationActionDef) => void;
  onBuyItem: (itemId: string, price: number) => void;
}

export function Location({
  world, ui, locationId, onLocationAction, onBuyItem,
}: LocationProps) {
  const loc = LOCATIONS[locationId];
  if (!loc) return <p>Unknown location: {locationId}</p>;

  const portId = world.state.location;
  const { log } = world;
  const inv = getComponent(world, 'inventory', world.playerId);
  const coin = inv?.coin ?? 0;

  return (
    <div class="loc-scene">
      <div class="loc-viewport">
        <button
          class="loc-back"
          onClick={() => returnToCity(ui, portId)}
          aria-label="Return to port"
        >
          ← Back to port
        </button>
        <h2 class="loc-name">{loc.icon} {loc.name}</h2>
        <p class="loc-desc">{loc.description}</p>
        {loc.npcsPresent && loc.npcsPresent.length > 0 && (
          <p class="loc-npcs">Present: {loc.npcsPresent.join(', ')}</p>
        )}
        {log.length > 0 && (
          <div class="loc-log" aria-live="polite">
            {log.map((line, i) => (
              <p key={i} class="loc-log-line">{line}</p>
            ))}
          </div>
        )}
      </div>

      {loc.shopItems && loc.shopItems.length > 0 && (
        <div class="loc-shop">
          <div class="loc-shop-header">
            <h3 class="loc-shop-title">Goods for Sale</h3>
            <span class="loc-shop-coin">{coin} coin</span>
          </div>
          <ul class="loc-shop-list" role="list">
            {loc.shopItems.map(shopItem => {
              const def = ITEMS[shopItem.itemId];
              if (!def) return null;
              const qty = inv ? getQuantity(inv, shopItem.itemId) : 0;
              const canAfford = coin >= shopItem.price;
              return (
                <li key={shopItem.itemId} class="loc-shop-row">
                  <span class="loc-shop-name">{def.name}</span>
                  <span class="loc-shop-qty">own: {qty}</span>
                  <button
                    class="loc-shop-buy"
                    disabled={!canAfford}
                    onClick={() => onBuyItem(shopItem.itemId, shopItem.price)}
                    aria-label={`Buy ${def.name} for ${shopItem.price} coin`}
                  >
                    {shopItem.price}¢
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <div class="loc-actions">
        <ul class="loc-action-list" role="list">
          {loc.actions.map(action => (
            <li key={action.id}>
              <button
                class="loc-action"
                onClick={() => onLocationAction(action)}
                aria-label={action.label}
              >
                <span class="loc-action-name">{action.label}</span>
                <span class="loc-action-desc">{action.description}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Add shop CSS to styles.css**

Append to `src/styles.css`:

```css
/* Location shop */
.loc-shop {
  padding: var(--space-1) var(--space-2);
  border-top: 1px solid var(--border);
  background: var(--bg-panel);
}

.loc-shop-header {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  margin-bottom: 0.4rem;
}

.loc-shop-title {
  font-family: 'Courier New', monospace;
  font-size: var(--text-sm);
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.loc-shop-coin {
  font-family: 'Courier New', monospace;
  font-size: var(--text-sm);
  color: var(--accent-gold);
}

.loc-shop-list {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
}

.loc-shop-row {
  display: flex;
  align-items: center;
  gap: var(--space-1);
}

.loc-shop-name {
  flex: 1;
  font-size: var(--text-sm);
  color: var(--text-primary);
}

.loc-shop-qty {
  font-family: 'Courier New', monospace;
  font-size: var(--text-sm);
  color: var(--text-muted);
  min-width: 3.5rem;
  text-align: right;
}

.loc-shop-buy {
  background: none;
  border: 1px solid var(--btn-border);
  color: var(--accent-gold);
  font-family: 'Courier New', monospace;
  font-size: var(--text-sm);
  padding: 0.15rem 0.5rem;
  cursor: pointer;
  border-radius: 2px;
  min-width: 3rem;
  text-align: center;
}

.loc-shop-buy:hover:not(:disabled) {
  background: var(--accent-gold);
  color: var(--bg);
  border-color: var(--accent-gold);
}

.loc-shop-buy:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

.loc-shop-buy:focus-visible {
  outline: 2px solid var(--accent-gold);
  outline-offset: 2px;
}
```

- [ ] **Step 3: Update App.tsx to add onBuyItem prop**

In `src/ui/App.tsx`:

Change the `AppProps` interface to:

```typescript
interface AppProps {
  world: World;
  ui: UIState;
  onAction: (id: ActionId) => void;
  onLocationAction: (action: LocationActionDef) => void;
  onDepart: () => void;
  onBuyItem: (itemId: string, price: number) => void;
  onUseItem: (itemId: string) => void;
}
```

Change the destructuring:

```typescript
export function App({
  world, ui, onAction, onLocationAction, onDepart, onBuyItem, onUseItem,
}: AppProps) {
```

Pass `onBuyItem` and `onUseItem` through `renderScene` and `renderPanel`:

```typescript
    {panel === 'none'
      ? renderScene(scene, world, ui, onAction, onLocationAction, onDepart, onBuyItem)
      : renderPanel(panel, world, ui, onUseItem)}
```

Update `renderScene` signature and Location render:

```typescript
function renderScene(
  scene: UIState['scene']['value'],
  world: World,
  ui: UIState,
  onAction: (id: ActionId) => void,
  onLocationAction: (action: LocationActionDef) => void,
  onDepart: () => void,
  onBuyItem: (itemId: string, price: number) => void,
) {
  // ...
  case 'location':
    return (
      <Location
        world={world}
        ui={ui}
        locationId={scene.locationId}
        onLocationAction={onLocationAction}
        onBuyItem={onBuyItem}
      />
    );
```

Update `renderPanel` signature:

```typescript
function renderPanel(panel: PanelView, world: World, ui: UIState, onUseItem: (itemId: string) => void) {
  // ...
  case 'inventory':
    return <Inventory world={world} ui={ui} onUseItem={onUseItem} />;
```

Also remove the unused `tick` prop from the interface (it was in the interface but never used).

- [ ] **Step 4: Update main.tsx**

In `src/main.tsx`, add these imports:

```typescript
import { buyItem } from './systems/market.ts';
import { useItem } from './systems/item-use.ts';
```

Add callbacks before `render()`:

```typescript
  function onBuyItem(itemId: string, price: number): void {
    const result = buyItem(world, itemId, price);
    world.log = [result.narrativeLine];
    saveWorld(world);
    tick.value++;
  }

  function onUseItem(itemId: string): void {
    const result = useItem(world, itemId);
    world.log = result.success ? [result.narrativeLine] : [];
    saveWorld(world);
    tick.value++;
  }
```

Add `onBuyItem` and `onUseItem` to the render call in `rerender()`:

```tsx
    render(
      <App
        world={world}
        ui={ui}
        onAction={onAction}
        onLocationAction={onLocationAction}
        onDepart={onDepart}
        onBuyItem={onBuyItem}
        onUseItem={onUseItem}
      />,
      root as HTMLElement,
    );
```

Also add the missing import `saveWorld` if not present:

```typescript
import { saveWorld, loadWorld } from './save.ts';
```

- [ ] **Step 5: Run type check**

Run: `pnpm exec tsc --noEmit`
Expected: clean

- [ ] **Step 6: Run full suite**

Run: `pnpm test`
Expected: all tests pass

- [ ] **Step 7: Commit**

```bash
git add src/ui/scenes/Location.tsx src/ui/App.tsx src/main.tsx src/styles.css
git commit -m "feat(ui): add shop section to Location scene with buy callback wiring"
```

---

## Task 9: Inventory panel "Use" button

**Files:**
- Modify: `src/ui/panels/Inventory.tsx` — add Use button, accept `onUseItem` prop

- [ ] **Step 1: Update Inventory.tsx to add Use button**

Replace the `Props` interface and `Inventory` function in `src/ui/panels/Inventory.tsx`:

```typescript
function isConsumable(item: ItemDef): boolean {
  return (
    item.bellyRestore !== undefined
    || item.hydrationRestore !== undefined
    || item.sobrietyChange !== undefined
    || item.nerveChange !== undefined
  );
}
```

Change the `Props` interface:

```typescript
interface Props {
  world: World;
  ui: UIState;
  onUseItem: (itemId: string) => void;
}
```

Change the function signature:

```typescript
export function Inventory({ world, ui, onUseItem }: Props) {
```

In the `inv-detail` section, add a Use button after the `inv-detail-stats` block:

```tsx
          {isConsumable(selectedItem) && (
            <button
              class="inv-use-btn"
              onClick={() => {
                onUseItem(selectedItem.id);
                setSelectedId(null);
              }}
              aria-label={`Use ${selectedItem.name}`}
            >
              Use
            </button>
          )}
```

Add the CSS for `inv-use-btn` to `src/styles.css`:

```css
.inv-use-btn {
  margin-top: var(--space-1);
  background: none;
  border: 1px solid var(--accent-gold);
  color: var(--accent-gold);
  font-family: 'Courier New', monospace;
  font-size: var(--text-sm);
  padding: 0.3rem var(--space-2);
  cursor: pointer;
  border-radius: 2px;
  align-self: flex-start;
  transition: background 0.1s, color 0.1s;
}

.inv-use-btn:hover {
  background: var(--accent-gold);
  color: var(--bg);
}

.inv-use-btn:focus-visible {
  outline: 2px solid var(--accent-gold);
  outline-offset: 2px;
}
```

- [ ] **Step 2: Run type check**

Run: `pnpm exec tsc --noEmit`
Expected: clean

- [ ] **Step 3: Run full suite**

Run: `pnpm test`
Expected: all tests pass

- [ ] **Step 4: Commit**

```bash
git add src/ui/panels/Inventory.tsx src/styles.css
git commit -m "feat(ui): add Use button to Inventory panel for consumable items"
```

---

## Task 10: Bootstrap starting gear

**Files:**
- Modify: `src/bootstrap.ts`

- [ ] **Step 1: Give player starting coin and items**

In `src/bootstrap.ts`, add imports:

```typescript
import { addItem } from './components/inventory.ts';
```

Replace the `createInventory(attrs.brawn)` line with:

```typescript
  const baseInv = createInventory(attrs.brawn);
  const startInv = addItem(
    addItem(
      addItem({ ...baseInv, coin: 50 }, 'hardtack', 3),
      'water_ration', 2,
    ),
    'bandages', 1,
  );
  addComponent(world, 'inventory', playerId, startInv);
```

Remove the old `addComponent(world, 'inventory', ...)` line.

- [ ] **Step 2: Run type check and full suite**

Run: `pnpm check && pnpm test`
Expected: 0 lint errors, 0 type errors, all tests pass

- [ ] **Step 3: Commit**

```bash
git add src/bootstrap.ts
git commit -m "feat(bootstrap): player starts with 50 coin and basic provisions"
```

---

## Task 11: Final integration smoke test

- [ ] **Step 1: Run full check pipeline**

Run: `pnpm check && pnpm test`
Expected: 0 errors, all tests pass

- [ ] **Step 2: Manual smoke test**

Run: `pnpm dev`

Verify the following flow:
1. Game starts. Open Inventory panel → shows Hardtack ×3, Water Ration ×2, Bandages ×1. Select Hardtack → "Use" button visible. Click Use → belly restores, item count drops to 2.
2. Click "Make Port" → transition to Nassau city.
3. Click Market → shop section shows goods with prices; coin display shows 50.
4. Buy Salt Pork (5 coin) → coin shows 45, inventory gains 1× Salt Pork.
5. Insufficient coin test: reduce coin by buying several items → buy button disables when broke.
6. Click Docks → "Cook your catch" action visible. No fish in inventory → clicking it shows "You need 1× fresh_fish" narrative.
7. At sea: perform fishing action. On success → inventory gains 2× Fresh Fish.
8. Make port again → Docks → Cook your catch → produces 1× Cooked Fish, consumes Fresh Fish.
9. Open Inventory → select Cooked Fish → Use button → belly restores.
10. Tavern → shop shows Grog and Rum. Buy Rum → coin deducted, rum in inventory.

- [ ] **Step 3: Commit any fixes from smoke test**

- [ ] **Step 4: Final commit**

```bash
git add -A
git commit -m "feat(mvp-phase4): item and crafting loop complete"
```
