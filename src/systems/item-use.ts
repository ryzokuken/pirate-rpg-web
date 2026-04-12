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
  hardtack:
    'You gnaw on the hardtack. It tastes like salted wood, but your stomach quiets.',
  salt_pork:
    'You tear into the salt pork. Fatty and preserved, but real food.',
  cooked_fish:
    'You eat the cooked fish while it is still warm. Much better than hardtack.',
  citrus: 'You eat the citrus fruit. Sharp and sweet — your gums thank you.',
  water_ration:
    'You drink the water ration slowly. Clean water is never wasted.',
  grog: 'You drink the grog. It burns, then spreads warm through your chest.',
  rum: 'You take a long pull of rum. The world softens a little.',
  // TODO: bandages are a no-op until ItemDef gains vigorRestore/woundClear fields
  bandages: 'You apply the bandages as best you can.',
};

export function useItem(world: World, itemId: string): ItemUseResult {
  const pid = world.playerId;
  const inventory = getComponent(world, 'inventory', pid);
  const survival = getComponent(world, 'survival', pid);

  if (!inventory || !survival) {
    return { success: false, narrativeLine: '' };
  }

  const def = ITEMS[itemId];
  if (!def) {
    return { success: false, narrativeLine: `Unknown item: ${itemId}.` };
  }

  const updatedInv = removeItem(inventory, itemId, 1);
  if (!updatedInv) {
    return { success: false, narrativeLine: `You do not have any ${def.name}.` };
  }

  const clamp = (v: number): number => Math.max(0, Math.min(100, v));
  let s: SurvivalComponent = { ...survival };

  if (def.bellyRestore !== undefined) {
    s = { ...s, belly: clamp(s.belly + def.bellyRestore) };
  }
  if (def.hydrationRestore !== undefined) {
    s = { ...s, hydration: clamp(s.hydration + def.hydrationRestore) };
  }
  if (def.sobrietyChange !== undefined) {
    s = { ...s, sobriety: clamp(s.sobriety + def.sobrietyChange) };
  }
  if (def.nerveChange !== undefined) {
    s = { ...s, nerve: clamp(s.nerve + def.nerveChange) };
  }

  addComponent(world, 'inventory', pid, updatedInv);
  addComponent(world, 'survival', pid, s);

  const line = USE_LINES[itemId] ?? `You use the ${def.name}.`;
  return { success: true, narrativeLine: line };
}
