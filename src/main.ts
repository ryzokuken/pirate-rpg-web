import './styles.css';
import { loadWorld } from './save.ts';
import { buildNewWorld } from './bootstrap.ts';
import { runWatch } from './engine.ts';
import { render } from './ui/render.ts';
import type { ActionId } from './systems/actions.ts';

function main(): void {
  let world = loadWorld() ?? buildNewWorld();

  function onAction(actionId: ActionId): void {
    runWatch(world, actionId);
    render(world, onAction);
  }

  render(world, onAction);
}

main();
