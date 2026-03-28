import type { World, EntityId, GameState } from './types.ts';

export function createWorld(): World {
  const defaultState: GameState = {
    phase: 'at-sea',
    day: 1,
    watch: 1,
    heading: 'NW',
    wind: 'fair',
    location: 'Caribbean Sea',
    pendingEventId: null,
  };
  return {
    nextId: 1,
    entities: [],
    components: {
      survival: {}, attributes: {}, skills: {},
      inventory: {}, wounds: {}, rank: {}, npc: {}, discovery: {},
    },
    state: defaultState,
    log: [],
    playerId: 0,
    crewIds: [],
  };
}

export function createEntity(world: World): EntityId {
  const id = world.nextId++;
  world.entities.push(id);
  return id;
}

type ComponentKey = keyof World['components'];
type ComponentType<K extends ComponentKey> = World['components'][K][number];

export function addComponent<K extends ComponentKey>(
  world: World,
  key: K,
  id: EntityId,
  component: ComponentType<K>,
): void {
  (world.components[key] as Record<number, ComponentType<K>>)[id] = component;
}

export function getComponent<K extends ComponentKey>(
  world: World,
  key: K,
  id: EntityId,
): ComponentType<K> | undefined {
  return (world.components[key] as Record<number, ComponentType<K>>)[id];
}

export function queryWith(world: World, keys: ComponentKey[]): EntityId[] {
  return world.entities.filter(id =>
    keys.every(k => id in world.components[k])
  );
}
