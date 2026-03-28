import { render } from 'preact';
import { signal } from '@preact/signals';
import './styles.css';
import { loadWorld } from './save.ts';
import { buildNewWorld } from './bootstrap.ts';
import { runWatch } from './engine.ts';
import { createUIState, deriveScene } from './ui/state.ts';
import { App } from './ui/App.tsx';
import type { ActionId } from './systems/actions.ts';

function main(): void {
  const world = loadWorld() ?? buildNewWorld();
  const ui = createUIState(world);
  const tick = signal(0);

  function onAction(actionId: ActionId): void {
    runWatch(world, actionId);
    ui.scene.value = deriveScene(world);
    tick.value++;
  }

  const root = document.getElementById('app');
  if (root == null) return;

  function rerender() {
    // root is non-null — guarded above, TS loses the narrowing across the closure boundary
    render(<App world={world} ui={ui} onAction={onAction} />, root as HTMLElement);
  }

  tick.subscribe(rerender);
  rerender();
}

main();
