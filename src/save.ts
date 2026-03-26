import type { World } from './ecs/types.ts';

const SAVE_KEY = 'pirate-rpg-save';

export function saveWorld(world: World): void {
  localStorage.setItem(SAVE_KEY, JSON.stringify(world));
}

export function loadWorld(): World | null {
  const raw = localStorage.getItem(SAVE_KEY);
  if (raw === null) return null;
  try {
    return JSON.parse(raw) as World;
  } catch {
    return null;
  }
}

export function clearSave(): void {
  localStorage.removeItem(SAVE_KEY);
}
