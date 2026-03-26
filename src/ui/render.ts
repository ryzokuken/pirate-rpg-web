import type { World } from '../ecs/types.ts';
import type { ActionId } from '../systems/actions.ts';
import { renderStatsBar } from './stats-bar.ts';
import { renderLog } from './narrative.ts';
import { renderActions } from './actions.ts';

export function render(world: World, onAction: (id: ActionId) => void): void {
  renderStatsBar(world);
  renderLog(world.log);
  renderActions(world, onAction);
}
