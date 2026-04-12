import type { World } from '../../ecs/types.ts';
import { getComponent } from '../../ecs/world.ts';
import { PERSONALITY_WEIGHTS } from '../../components/npc.ts';
import type { NpcComponent } from '../../components/npc.ts';
import type { UIState } from '../state.ts';
import { Tooltip } from '../components/Tooltip.tsx';
import { PanelShell } from './PanelShell.tsx';

const PERSONALITY_DESCRIPTIONS: Record<string, string> = {
  pragmatic:  'Values results and competence. Respect is their primary track.',
  paranoid:   'Suspicious by nature. Trust is their primary track.',
  sociable:   'Thrives on connection. Liking is their primary track.',
  loyal:      'Devoted above all else. Trust is their primary track.',
  ambitious:  'Driven by status and advancement. Respect is their primary track.',
};

const TRACK_DESCRIPTIONS: Record<string, string> = {
  respect: 'How much they regard your skill and authority. Earned through competent decisions.',
  trust:   'How safe they feel around you. Built through honesty and reliability.',
  liking:  'How fond they are of you personally. Grows through shared hardship and kindness.',
};

function meterClass(value: number): string {
  if (value <= 25) return 'meter-critical';
  if (value <= 50) return 'meter-low';
  return 'meter-ok';
}

function RelationshipBar({
  label,
  value,
  isPrimary,
}: {
  label: string;
  value: number;
  isPrimary: boolean;
}) {
  const cls = meterClass(value);
  const desc = TRACK_DESCRIPTIONS[label.toLowerCase()] ?? '';
  const tooltipText = isPrimary
    ? `${desc} (Primary track for this personality — weighs most in relationship changes.)`
    : desc;

  return (
    <div class="crew-rel-row">
      <Tooltip text={tooltipText}>
        <dt class={`crew-rel-name${isPrimary ? ' crew-rel-primary' : ''}`}>{label}</dt>
      </Tooltip>
      <div class="crew-rel-bar-wrap">
        <div
          class="meter-bar crew-rel-bar"
          role="progressbar"
          aria-valuenow={value}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`${label}: ${value}`}
        >
          <div
            class={`meter-fill ${cls}${isPrimary ? ' crew-rel-fill-primary' : ''}`}
            style={{ width: `${value}%` }}
          />
        </div>
        <dd class={`meter-value ${cls}`}>{value}</dd>
      </div>
    </div>
  );
}

function CrewCard({ npc }: { npc: NpcComponent }) {
  const primaryTrack = PERSONALITY_WEIGHTS[npc.personality];
  const personalityDesc = PERSONALITY_DESCRIPTIONS[npc.personality] ?? npc.personality;

  return (
    <article class="crew-card">
      <div class="crew-card-header">
        <span class="crew-card-name">{npc.name}</span>
        <Tooltip text={personalityDesc}>
          <span class="crew-card-role">{npc.role}</span>
        </Tooltip>
        {npc.isUnstable && (
          <Tooltip text="This crew member is unstable. Their relationship may deteriorate rapidly.">
            <span class="crew-card-unstable" aria-label="Unstable">⚠</span>
          </Tooltip>
        )}
      </div>
      <dl class="crew-rel-list">
        {(['respect', 'trust', 'liking'] as const).map(track => (
          <RelationshipBar
            key={track}
            label={track.charAt(0).toUpperCase() + track.slice(1)}
            value={npc[track]}
            isPrimary={primaryTrack === track}
          />
        ))}
      </dl>
    </article>
  );
}

interface Props {
  world: World;
  ui: UIState;
}

export function Crew({ world, ui }: Props) {
  const crewMembers = world.crewIds
    .map(id => getComponent(world, 'npc', id))
    .filter((npc): npc is NpcComponent => npc !== undefined);

  return (
    <PanelShell title="Crew" ui={ui}>
      {crewMembers.length === 0 ? (
        <p class="inv-empty">No crew aboard.</p>
      ) : (
        <ul class="crew-list" aria-label="Crew roster">
          {crewMembers.map(npc => (
            <li key={npc.templateId}>
              <CrewCard npc={npc} />
            </li>
          ))}
        </ul>
      )}
    </PanelShell>
  );
}
