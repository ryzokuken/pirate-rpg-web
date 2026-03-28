import type { World } from '../../ecs/types.ts';
import type { UIState } from '../state.ts';
import { returnToCity } from '../state.ts';
import { LOCATIONS, type LocationActionDef } from '../../data/locations.ts';

interface LocationProps {
  world: World;
  ui: UIState;
  locationId: string;
  onLocationAction: (action: LocationActionDef) => void;
}

export function Location({
  world,
  ui,
  locationId,
  onLocationAction,
}: LocationProps) {
  const loc = LOCATIONS[locationId];
  if (!loc) return <p>Unknown location: {locationId}</p>;

  const portId = world.state.location;
  const { log } = world;

  return (
    <div class="loc-scene">
      <div class="loc-viewport">
        <button
          class="loc-back"
          onClick={() => returnToCity(ui, portId)}
          aria-label="Return to port"
        >
          ← Back to port
        </button>
        <h2 class="loc-name">{loc.icon} {loc.name}</h2>
        <p class="loc-desc">{loc.description}</p>
        {loc.npcsPresent && loc.npcsPresent.length > 0 && (
          <p class="loc-npcs">
            Present: {loc.npcsPresent.join(', ')}
          </p>
        )}
        {log.length > 0 && (
          <div class="loc-log" aria-live="polite">
            {log.map((line, i) => (
              <p key={i} class="loc-log-line">{line}</p>
            ))}
          </div>
        )}
      </div>
      <div class="loc-actions">
        <ul class="loc-action-list" role="list">
          {loc.actions.map(action => (
            <li key={action.id}>
              <button
                class="loc-action"
                onClick={() => onLocationAction(action)}
                aria-label={action.label}
              >
                <span class="loc-action-name">
                  {action.label}
                </span>
                <span class="loc-action-desc">
                  {action.description}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
