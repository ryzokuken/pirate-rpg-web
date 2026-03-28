import type { World } from '../ecs/types.ts';
import type { ActionId } from '../systems/actions.ts';
import type { UIState } from './state.ts';
import { Header } from './layout/Header.tsx';
import { Ocean } from './scenes/Ocean.tsx';

interface AppProps {
  world: World;
  ui: UIState;
  onAction: (id: ActionId) => void;
}

export function App({ world, ui, onAction }: AppProps) {
  const scene = ui.scene.value;
  const panel = ui.panel.value;

  return (
    <>
      <Header world={world} ui={ui} />
      <main class="scene-viewport" aria-live="polite">
        {panel === 'none'
          ? renderScene(scene, world, onAction)
          : renderPanel(panel, ui)}
      </main>
    </>
  );
}

function renderScene(
  scene: UIState['scene']['value'],
  world: World,
  onAction: (id: ActionId) => void,
) {
  switch (scene.type) {
    case 'ocean':
      return <Ocean world={world} onAction={onAction} />;
    default:
      return <p>Scene: {scene.type} (coming soon)</p>;
  }
}

function renderPanel(panel: string, ui: UIState) {
  return (
    <div class="panel-overlay">
      <button
        class="panel-close"
        onClick={() => {
          ui.panel.value = 'none';
        }}
      >
        ← Back
      </button>
      <p>Panel: {panel} (coming soon)</p>
    </div>
  );
}
