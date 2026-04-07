import type { World } from '../ecs/types.ts';
import type { ActionId } from '../systems/actions.ts';
import type { LocationActionDef } from '../data/locations.ts';
import type { UIState, PanelView } from './state.ts';
import { Header } from './layout/Header.tsx';
import { Ocean } from './scenes/Ocean.tsx';
import { City } from './scenes/City.tsx';
import { Location } from './scenes/Location.tsx';
import { Character } from './panels/Character.tsx';
import { Skills } from './panels/Skills.tsx';
import { Inventory } from './panels/Inventory.tsx';
import { Crew } from './panels/Crew.tsx';
import { Map } from './panels/Map.tsx';
import { Quests } from './panels/Quests.tsx';

interface AppProps {
  world: World;
  ui: UIState;
  tick: number;
  onAction: (id: ActionId) => void;
  onLocationAction: (action: LocationActionDef) => void;
  onBuyItem: (itemId: string, price: number) => void;
  onUseItem: (itemId: string) => void;
  onDepart: () => void;
}

export function App({
  world, ui, onAction, onLocationAction, onBuyItem, onUseItem, onDepart,
}: AppProps) {
  const scene = ui.scene.value;
  const panel = ui.panel.value;

  return (
    <>
      <Header world={world} ui={ui} />
      <main class="scene-viewport" aria-live="polite">
        {panel === 'none'
          ? renderScene(
            scene, world, ui, onAction, onLocationAction, onBuyItem, onDepart,
          )
          : renderPanel(panel, world, ui, onUseItem)}
      </main>
    </>
  );
}

function renderScene(
  scene: UIState['scene']['value'],
  world: World,
  ui: UIState,
  onAction: (id: ActionId) => void,
  onLocationAction: (action: LocationActionDef) => void,
  onBuyItem: (itemId: string, price: number) => void,
  onDepart: () => void,
) {
  switch (scene.type) {
    case 'ocean':
      return <Ocean world={world} onAction={onAction} />;
    case 'city':
      return (
        <City
          world={world}
          ui={ui}
          portId={scene.portId}
          onDepart={onDepart}
        />
      );
    case 'location':
      return (
        <Location
          world={world}
          ui={ui}
          locationId={scene.locationId}
          onLocationAction={onLocationAction}
          onBuyItem={onBuyItem}
        />
      );
    default:
      return <p>Scene: {(scene as { type: string }).type} (coming soon)</p>;
  }
}

function renderPanel(
  panel: PanelView,
  world: World,
  ui: UIState,
  onUseItem: (itemId: string) => void,
) {
  switch (panel) {
    case 'character':
      return <Character world={world} ui={ui} />;
    case 'skills':
      return <Skills world={world} ui={ui} />;
    case 'inventory':
      return <Inventory world={world} ui={ui} onUseItem={onUseItem} />;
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
