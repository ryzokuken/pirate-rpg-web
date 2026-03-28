import type { World } from '../../ecs/types.ts';
import type { ActionId } from '../../systems/actions.ts';
import { getAvailableActions, ACTIONS } from '../../systems/actions.ts';

const COMPASS_DIRS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'] as const;

const WATCH_ACTIONS: { id: ActionId; label: string; short: string }[] = [
  { id: 'work',      label: 'Work',      short: 'WRK' },
  { id: 'rest',      label: 'Rest',      short: 'RST' },
  { id: 'train',     label: 'Train',     short: 'TRN' },
  { id: 'fish',      label: 'Fish',      short: 'FSH' },
  { id: 'socialize', label: 'Socialize', short: 'SOC' },
  { id: 'explore',   label: 'Explore',   short: 'EXP' },
  { id: 'make-port', label: 'Make Port', short: 'PRT' },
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
        <div class="compass-rose" role="group" aria-label="Navigation compass">
          {COMPASS_DIRS.map(dir => (
            <button
              key={dir}
              class={`compass-dir${state.heading === dir ? ' current' : ''}`}
              disabled
              aria-label={`Head ${dir}`}
              title={`Head ${dir} (navigation not yet available)`}
            >
              {dir}
            </button>
          ))}
        </div>
        <div class="watch-strip" role="group" aria-label="Watch actions">
          {WATCH_ACTIONS.map(({ id, label, short }) => {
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
                <span class="watch-action-short">{short}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
