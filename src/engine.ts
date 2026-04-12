import type { World } from './ecs/types.ts';
import type { ActionId } from './systems/actions.ts';
import { resolveAction } from './systems/actions.ts';
import { evaluateTriggers } from './systems/events.ts';
import { saveWorld } from './save.ts';
import { resolveLocationAction } from './systems/location-actions.ts';
import type { LocationActionDef } from './data/locations.ts';
import { buyItem } from './systems/market.ts';
import { useItem } from './systems/item-use.ts';

export function runWatch(world: World, actionId: ActionId): void {
  world.log = [];
  const result = resolveAction(world, actionId);
  world.log.push(...result.narrativeLines);
  if (actionId === 'make-port') {
    world.state.phase = 'in-port';
    world.state.location = 'nassau';
  } else {
    const event = evaluateTriggers(world);
    if (event !== null) {
      world.state.pendingEventId = event.id;
      world.log.push('');
      world.log.push(event.description);
    }
  }
  world.state.watch = (world.state.watch % 6) + 1;
  if (world.state.watch === 1) world.state.day++;
  saveWorld(world);
}

export function runLocationAction(
  world: World,
  action: LocationActionDef,
): void {
  world.log = [];
  const result = resolveLocationAction(world, action);
  world.log.push(...result.narrativeLines);
  world.state.watch = (world.state.watch % 6) + 1;
  if (world.state.watch === 1) world.state.day++;
  saveWorld(world);
}

export function departPort(world: World): void {
  world.log = [];
  world.state.phase = 'at-sea';
  world.state.location = 'Caribbean Sea';
  world.log.push(
    'The lines are cast off. The harbour shrinks behind you '
    + 'as the sails fill.',
  );
  saveWorld(world);
}

export function runBuyItem(
  world: World,
  itemId: string,
  price: number,
): void {
  world.log = [];
  const result = buyItem(world, itemId, price);
  if (result.narrativeLine) world.log.push(result.narrativeLine);
  saveWorld(world);
}

export function runUseItem(world: World, itemId: string): void {
  world.log = [];
  const result = useItem(world, itemId);
  if (result.narrativeLine) world.log.push(result.narrativeLine);
  saveWorld(world);
}

export function arriveAtPort(
  world: World,
  portId: string,
): void {
  world.log = [];
  world.state.phase = 'in-port';
  world.state.location = portId;
  world.log.push(
    'Land ho! The harbour comes into view as you round the headland.',
  );
  saveWorld(world);
}
