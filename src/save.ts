import type { World } from './ecs/types.ts';
import { createDiscovery } from './components/discovery.ts';
import { addComponent, getComponent } from './ecs/world.ts';

const SAVE_KEY = 'pirate-rpg-save';

export function saveWorld(world: World): void {
  localStorage.setItem(SAVE_KEY, JSON.stringify(world));
}

export function loadWorld(): World | null {
  const raw = localStorage.getItem(SAVE_KEY);
  if (raw === null) return null;
  try {
    const world = JSON.parse(raw) as World;
    world.components.discovery ??= {};
    if (!getComponent(world, 'discovery', world.playerId)) {
      addComponent(
        world, 'discovery', world.playerId,
        createDiscovery(['docks', 'tavern', 'market']),
      );
    }
    const inv = getComponent(world, 'inventory', world.playerId);
    if (inv) {
      inv.coin ??= 0;
    }
    return world;
  } catch {
    return null;
  }
}

export function clearSave(): void {
  localStorage.removeItem(SAVE_KEY);
}
