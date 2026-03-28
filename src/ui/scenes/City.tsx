import type { World } from '../../ecs/types.ts';
import type { UIState } from '../state.ts';
import { enterLocation } from '../state.ts';
import { getComponent } from '../../ecs/world.ts';
import { getLocationState } from '../../components/discovery.ts';
import { PORTS } from '../../data/ports.ts';
import { LOCATIONS, type DiscoveryState } from '../../data/locations.ts';

interface CityProps {
  world: World;
  ui: UIState;
  portId: string;
  onDepart: () => void;
}

function stateClass(state: DiscoveryState): string {
  if (state === 'known') return 'city-loc known';
  if (state === 'hinted') return 'city-loc hinted';
  return 'city-loc unknown';
}

export function City({ world, ui, portId, onDepart }: CityProps) {
  const port = PORTS[portId];
  if (!port) return <p>Unknown port: {portId}</p>;

  const discovery = getComponent(world, 'discovery', world.playerId);
  const { log } = world;

  return (
    <div class="city-scene">
      <div class="city-viewport">
        <h2 class="city-name">{port.name}</h2>
        <p class="city-faction">{port.faction} territory</p>
        <p class="city-desc">{port.description}</p>
        {log.length > 0 && (
          <div class="city-log" aria-live="polite">
            {log.map((line, i) => (
              <p key={i} class="city-log-line">{line}</p>
            ))}
          </div>
        )}
      </div>
      <div class="city-actions">
        <div
          class="city-grid"
          role="group"
          aria-label="Port locations"
        >
          {port.locationIds.map(locId => {
            const loc = LOCATIONS[locId];
            if (!loc) return null;
            const state = discovery
              ? getLocationState(discovery, locId)
              : 'unknown';
            const tappable = state !== 'unknown';

            return (
              <button
                key={locId}
                class={stateClass(state)}
                disabled={!tappable}
                onClick={() => enterLocation(ui, locId)}
                aria-label={
                  state === 'unknown'
                    ? 'Unknown location'
                    : loc.name
                }
              >
                <span class="city-loc-icon">
                  {state === 'unknown' ? '?' : loc.icon}
                </span>
                <span class="city-loc-name">
                  {state === 'unknown' ? '???' : loc.name}
                </span>
              </button>
            );
          })}
        </div>
        <button
          class="city-depart"
          onClick={onDepart}
          aria-label="Set sail"
        >
          Set Sail
        </button>
      </div>
    </div>
  );
}
