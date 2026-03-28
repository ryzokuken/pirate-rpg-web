import type { World } from '../ecs/types.ts';
import type { ActionId } from '../systems/actions.ts';
import type { UIState, PanelView } from './state.ts';
import { Header } from './layout/Header.tsx';
import { Ocean } from './scenes/Ocean.tsx';
import { Character } from './panels/Character.tsx';
import { Skills } from './panels/Skills.tsx';
import { Inventory } from './panels/Inventory.tsx';
import { Crew } from './panels/Crew.tsx';
import { Map } from './panels/Map.tsx';
import { Quests } from './panels/Quests.tsx';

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
          : renderPanel(panel, world, ui)}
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

function renderPanel(panel: PanelView, world: World, ui: UIState) {
  switch (panel) {
    case 'character':
      return <Character world={world} ui={ui} />;
    case 'skills':
      return <Skills world={world} ui={ui} />;
    case 'inventory':
      return <Inventory world={world} ui={ui} />;
    case 'crew':
      return <Crew world={world} ui={ui} />;
    case 'map':
      return <Map ui={ui} />;
    case 'quests':
      return <Quests ui={ui} />;
    case 'none':
      return null;
  }
}
