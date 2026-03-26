import type { World } from './ecs/types.ts';
import type { ActionId } from './systems/actions.ts';
import { resolveAction } from './systems/actions.ts';
import { evaluateTriggers } from './systems/events.ts';
import { saveWorld } from './save.ts';

export function runWatch(world: World, actionId: ActionId): void {
  world.log = [];
  const result = resolveAction(world, actionId);
  world.log.push(...result.narrativeLines);
  const event = evaluateTriggers(world);
  if (event !== null) {
    world.state.pendingEventId = event.id;
    world.log.push('');
    world.log.push(event.description);
  }
  world.state.watch = (world.state.watch % 6) + 1;
  if (world.state.watch === 1) world.state.day++;
  saveWorld(world);
}
