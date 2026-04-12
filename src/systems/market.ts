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

  const isNewSlot = !inventory.slots.find(s => s.itemId === itemId);
  if (isNewSlot && inventory.slots.length >= inventory.capacity) {
    return { success: false, narrativeLine: 'Your pack is full.' };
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
