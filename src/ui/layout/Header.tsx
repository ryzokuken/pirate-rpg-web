import type { World } from '../../ecs/types.ts';
import { getComponent } from '../../ecs/world.ts';
import type { SurvivalComponent } from '../../components/survival.ts';
import type { UIState, PanelView } from '../state.ts';

const METERS: { key: keyof SurvivalComponent; label: string }[] = [
  { key: 'belly',      label: 'BLY' },
  { key: 'hydration',  label: 'HYD' },
  { key: 'vigor',      label: 'VGR' },
  { key: 'nerve',      label: 'NRV' },
  { key: 'sobriety',   label: 'SOB' },
];

function meterClass(value: number): string {
  if (value < 25) return 'meter-critical';
  if (value < 50) return 'meter-low';
  return 'meter-ok';
}

const PANEL_ICONS: { panel: PanelView; icon: string; label: string }[] = [
  { panel: 'character', icon: 'Chr', label: 'Character' },
  { panel: 'inventory', icon: 'Inv', label: 'Inventory' },
  { panel: 'skills',    icon: 'Skl', label: 'Skills'    },
  { panel: 'map',       icon: 'Map', label: 'Map'       },
  { panel: 'crew',      icon: 'Crw', label: 'Crew'      },
  { panel: 'quests',    icon: 'Qst', label: 'Quests'    },
];

interface HeaderProps {
  world: World;
  ui: UIState;
}

export function Header({ world, ui }: HeaderProps) {
  const survival = getComponent(world, 'survival', world.playerId);

  return (
    <header class="header" role="banner">
      <div class="header-meters">
        {survival != null && METERS.map(({ key, label }) => {
          const val = Math.round(survival[key]);
          return (
            <span class="meter" key={key}>
              <span class="meter-label">{label}</span>
              <span class="meter-bar">
                <span
                  class={`meter-fill ${meterClass(val)}`}
                  style={{ width: `${val}%` }}
                />
              </span>
              <span class={`meter-value ${meterClass(val)}`}>{val}</span>
            </span>
          );
        })}
      </div>
      <nav class="header-nav" aria-label="Game panels">
        {PANEL_ICONS.map(({ panel, icon, label }) => (
          <button
            key={panel}
            class={`panel-btn${ui.panel.value === panel ? ' active' : ''}`}
            onClick={() => {
              ui.panel.value = ui.panel.value === panel ? 'none' : panel;
            }}
            aria-label={label}
            title={label}
          >
            {icon}
          </button>
        ))}
      </nav>
    </header>
  );
}
