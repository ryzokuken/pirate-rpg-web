import { render } from 'preact';
import { signal } from '@preact/signals';
import './styles.css';
import { loadWorld } from './save.ts';
import { buildNewWorld } from './bootstrap.ts';
import {
  runWatch, runLocationAction, departPort,
} from './engine.ts';
import { createUIState, deriveScene } from './ui/state.ts';
import { App } from './ui/App.tsx';
import type { ActionId } from './systems/actions.ts';
import type { LocationActionDef } from './data/locations.ts';

function main(): void {
  const world = loadWorld() ?? buildNewWorld();
  const ui = createUIState(world);
  const tick = signal(0);

  function onAction(actionId: ActionId): void {
    runWatch(world, actionId);
    ui.scene.value = deriveScene(world);
    tick.value++;
  }

  function onLocationAction(action: LocationActionDef): void {
    runLocationAction(world, action);
    tick.value++;
  }

  function onDepart(): void {
    departPort(world);
    ui.scene.value = deriveScene(world);
    tick.value++;
  }

  const root = document.querySelector('#app');
  if (root == null) return;

  function rerender() {
    render(
      <App
        world={world}
        ui={ui}
        tick={tick.value}
        onAction={onAction}
        onLocationAction={onLocationAction}
        onDepart={onDepart}
      />,
      root as HTMLElement,
    );
  }

  tick.subscribe(rerender);
  rerender();
}

main();
