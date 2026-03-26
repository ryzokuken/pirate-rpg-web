export interface ItemSlot {
  itemId:   string;
  quantity: number;
}

export interface InventoryComponent {
  slots:    ItemSlot[];
  capacity: number;
}

export function createInventory(brawn: number): InventoryComponent {
  return { slots: [], capacity: 5 + brawn * 3 };
}
