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
  if (qty <= 0) return null;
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
