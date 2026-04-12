import type { World } from '../../ecs/types.ts';
import { getComponent } from '../../ecs/world.ts';
import { constitution } from '../../components/attributes.ts';
import { RANK_NAMES } from '../../components/rank.ts';
import type { UIState } from '../state.ts';
import { Tooltip } from '../components/Tooltip.tsx';
import { PanelShell } from './PanelShell.tsx';

const ATTR_TOOLTIPS: Record<string, string> = {
  brawn:   'Affects melee, intimidation, inventory capacity. Primary for work/combat actions.',
  finesse: 'Affects seamanship, marksmanship, sleight of hand, lockpicking. Primary for most ship work.',
  wits:    'Affects navigation, medicine, cooking, fishing, trade. Primary for crafting and mental tasks.',
  swagger: 'Affects deception, persuasion, intimidation. Primary for social actions.',
};

const SURVIVAL_TOOLTIPS: Record<string, string> = {
  belly:     'Food level. Below 50: vigor recovery slowed. Below 25: −15 to all skill checks.',
  hydration: 'Water level. Drops fastest during hard work. Below 25: −15 to skill checks.',
  vigor:     'Energy and stamina. Below 50: nerve starts dropping. Rest to recover.',
  nerve:     'Mental state. Optimal 35–70. Below 35: social actions locked. Above 75: reckless.',
  sobriety:  'Alcohol level. Below 25: −10 to skill checks, nerve drops. Rises slowly over time.',
};

const SURVIVAL_LABELS: Record<string, string> = {
  belly:     'Belly',
  hydration: 'Hydration',
  vigor:     'Vigor',
  nerve:     'Nerve',
  sobriety:  'Sobriety',
};

function meterClass(value: number): string {
  if (value <= 25) return 'meter-critical';
  if (value <= 50) return 'meter-low';
  return 'meter-ok';
}

interface Props {
  world: World;
  ui: UIState;
}

export function Character({ world, ui }: Props) {
  const attrs   = getComponent(world, 'attributes', world.playerId);
  const surv    = getComponent(world, 'survival',   world.playerId);
  const wounds  = getComponent(world, 'wounds',     world.playerId);
  const rankCmp = getComponent(world, 'rank',       world.playerId);

  return (
    <PanelShell title="Character" ui={ui}>

      {/* Attributes */}
      <section class="char-section" aria-labelledby="attr-heading">
        <h3 class="char-heading" id="attr-heading">Attributes</h3>
        {attrs && (
          <dl class="char-attrs">
            {(['brawn', 'finesse', 'wits', 'swagger'] as const).map(key => (
              <div class="char-attr-row" key={key}>
                <Tooltip text={ATTR_TOOLTIPS[key]!}>
                  <dt class="char-attr-name">{key.charAt(0).toUpperCase() + key.slice(1)}</dt>
                </Tooltip>
                <dd class="char-attr-val">{attrs[key]}</dd>
              </div>
            ))}
            <div class="char-attr-row" key="constitution">
              <Tooltip text={`Derived from (Brawn + Finesse) ÷ 4 = floor((${attrs.brawn} + ${attrs.finesse}) / 4).`}>
                <dt class="char-attr-name char-attr-derived">Constitution</dt>
              </Tooltip>
              <dd class="char-attr-val char-attr-derived">{constitution(attrs)}</dd>
            </div>
          </dl>
        )}
      </section>

      {/* Survival */}
      <section class="char-section" aria-labelledby="surv-heading">
        <Tooltip text="Cascade effects: belly below 50 → vigor −4/watch; vigor below 50 → nerve −4/watch; sobriety below 25 → nerve −2/watch.">
          <h3 class="char-heading" id="surv-heading">Survival</h3>
        </Tooltip>
        {surv && (
          <dl class="char-survival">
            {(['belly', 'hydration', 'vigor', 'nerve', 'sobriety'] as const).map(key => {
              const val = surv[key];
              const cls = meterClass(val);
              return (
                <div class="char-surv-row" key={key}>
                  <Tooltip text={SURVIVAL_TOOLTIPS[key]!}>
                    <dt class="char-surv-name">{SURVIVAL_LABELS[key]}</dt>
                  </Tooltip>
                  <div class="char-surv-bar-wrap">
                    <div class="meter-bar char-surv-bar" role="progressbar" aria-valuenow={val} aria-valuemin={0} aria-valuemax={100}>
                      <div class={`meter-fill ${cls}`} style={{ width: `${val}%` }} />
                    </div>
                    <dd class={`meter-value ${cls}`}>{val}</dd>
                  </div>
                </div>
              );
            })}
          </dl>
        )}
      </section>

      {/* Wounds — only shown if any exist */}
      {wounds && wounds.wounds.length > 0 && (
        <section class="char-section" aria-labelledby="wounds-heading">
          <h3 class="char-heading char-heading-danger" id="wounds-heading">Wounds</h3>
          <ul class="char-wounds">
            {wounds.wounds.map((w, i) => (
              <li class="char-wound-row" key={i}>
                <Tooltip text={
                  w.treated
                    ? 'This wound has been treated. Rest to recover fully.'
                    : `Untreated. Will worsen in ${w.infectionTimer} watch${w.infectionTimer !== 1 ? 'es' : ''}. Find a doctor or use medicine.`
                }>
                  <span class={`char-wound-badge char-wound-${w.severity}`}>
                    {w.severity.toUpperCase()}
                  </span>
                </Tooltip>
                <span class="char-wound-type">{w.type}</span>
                {!w.treated && (
                  <span class="char-wound-timer">
                    {w.infectionTimer}w
                  </span>
                )}
                {w.treated && (
                  <span class="char-wound-treated">treated</span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Rank */}
      {rankCmp && (
        <section class="char-section" aria-labelledby="rank-heading">
          <h3 class="char-heading" id="rank-heading">Rank</h3>
          <Tooltip text="Your standing aboard the ship. Higher rank unlocks new actions and crew respect.">
            <p class="char-rank">{RANK_NAMES[rankCmp.rank]}</p>
          </Tooltip>
        </section>
      )}

    </PanelShell>
  );
}
