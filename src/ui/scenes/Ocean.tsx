import type { World } from '../../ecs/types.ts';
import type { ActionId } from '../../systems/actions.ts';
import { getAvailableActions, ACTIONS } from '../../systems/actions.ts';

const COMPASS_DIRS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'] as const;

const WATCH_ACTIONS: { id: ActionId; label: string }[] = [
  { id: 'work',      label: 'Work'      },
  { id: 'rest',      label: 'Rest'      },
  { id: 'train',     label: 'Train'     },
  { id: 'fish',      label: 'Fish'      },
  { id: 'socialize', label: 'Socialize' },
  { id: 'explore',   label: 'Explore'   },
  { id: 'make-port', label: 'Make Port' },
];

interface OceanProps {
  world: World;
  onAction: (id: ActionId) => void;
}

export function Ocean({ world, onAction }: OceanProps) {
  const { state, log } = world;
  const available = new Set(getAvailableActions(world).map(a => a.id));

  return (
    <div class="ocean-scene">
      <div class="ocean-viewport">
        <div class="ocean-heading">
          <span class="ocean-course">Heading {state.heading}</span>
          <span class="ocean-conditions">{state.wind} wind</span>
        </div>
        <div class="ocean-day">Day {state.day} · Watch {state.watch}/6</div>
        {log.length > 0 && (
          <div class="ocean-log" aria-live="polite">
            {log.map((line, i) => (
              <p
                key={i}
                class={`ocean-log-line${line.startsWith('—') ? ' dim' : ''}${line === '' ? ' spacer' : ''}`}
              >
                {line}
              </p>
            ))}
          </div>
        )}
      </div>
      <div class="ocean-actions">
        <div class="compass-rose" role="img" aria-label={`Heading ${state.heading}`}>
          {COMPASS_DIRS.map(dir => (
            <div
              key={dir}
              class={`compass-dir${state.heading === dir ? ' current' : ''}`}
              aria-hidden="true"
            >
              {dir}
            </div>
          ))}
        </div>
        <div class="watch-strip" role="group" aria-label="Watch actions">
          {WATCH_ACTIONS.map(({ id, label }) => {
            const def = ACTIONS.find(a => a.id === id);
            const enabled = available.has(id);
            return (
              <button
                key={id}
                class="watch-action"
                disabled={!enabled}
                onClick={() => onAction(id)}
                title={def?.description ?? ''}
                aria-label={label}
              >
                <span class="watch-action-label">{label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
