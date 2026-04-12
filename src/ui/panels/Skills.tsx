import type { World } from '../../ecs/types.ts';
import { getComponent } from '../../ecs/world.ts';
import type { SkillName } from '../../components/skills.ts';
import type { UIState } from '../state.ts';
import { XP_THRESHOLDS } from '../../systems/skills.ts';
import { Tooltip } from '../components/Tooltip.tsx';
import { PanelShell } from './PanelShell.tsx';

type SkillCategory = {
  label: string;
  skills: SkillName[];
};

const CATEGORIES: SkillCategory[] = [
  { label: 'Seamanship', skills: ['seamanship', 'rigging', 'navigation'] },
  { label: 'Combat',     skills: ['melee', 'marksmanship', 'intimidation'] },
  { label: 'Roguery',   skills: ['sleightOfHand', 'lockpicking', 'stealth'] },
  { label: 'Social',    skills: ['deception', 'persuasion', 'trade'] },
  { label: 'Craft',     skills: ['medicine', 'cooking', 'fishing'] },
];

const SKILL_TOOLTIPS: Record<SkillName, string> = {
  seamanship:    'Ship handling, sail work. Check: (Finesse×4 + Brawn×2 + level/2) − penalty.',
  rigging:       'Climbing, rope work, repairs aloft. Check: (Finesse×4 + Brawn×2 + level/2) − penalty.',
  navigation:    'Charts, stars, dead reckoning. Check: (Wits×4 + Finesse×2 + level/2) − penalty.',
  melee:         'Blades, clubs, and fists. Check: (Brawn×4 + Finesse×2 + level/2) − penalty.',
  marksmanship:  'Pistols and muskets. Check: (Finesse×4 + Wits×2 + level/2) − penalty.',
  intimidation:  'Fear and authority. Check: (Swagger×4 + Brawn×2 + level/2) − penalty.',
  sleightOfHand: 'Picking pockets, palming objects. Check: (Finesse×4 + Wits×2 + level/2) − penalty.',
  lockpicking:   'Opening locks without keys. Check: (Finesse×4 + Wits×2 + level/2) − penalty.',
  stealth:       'Moving unseen, hiding. Check: (Finesse×4 + Wits×2 + level/2) − penalty.',
  deception:     'Lies, disguises, misdirection. Check: (Swagger×4 + Wits×2 + level/2) − penalty.',
  persuasion:    'Honest influence, bargaining. Check: (Swagger×4 + Wits×2 + level/2) − penalty.',
  trade:         'Buying, selling, appraising. Check: (Wits×4 + Swagger×2 + level/2) − penalty.',
  medicine:      'Treating wounds and illness. Check: (Wits×4 + Finesse×2 + level/2) − penalty.',
  cooking:       'Preparing food from rations. Check: (Wits×4 + Brawn×2 + level/2) − penalty.',
  fishing:       'Catching fish for the crew. Check: (Wits×4 + Finesse×2 + level/2) − penalty.',
};

function formatSkillName(name: SkillName): string {
  return name
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, c => c.toUpperCase());
}

function xpProgress(level: number, xp: number): { progress: number; currentXp: number; nextXp: number } {
  const currentXp = XP_THRESHOLDS[level]!;
  const nextXp    = level < 9 ? XP_THRESHOLDS[level + 1]! : XP_THRESHOLDS[9]!;
  const progress  = level < 9 ? ((xp - currentXp) / (nextXp - currentXp)) * 100 : 100;
  return { progress, currentXp, nextXp };
}

interface Props {
  world: World;
  ui: UIState;
}

export function Skills({ world, ui }: Props) {
  const skillsCmp = getComponent(world, 'skills', world.playerId);

  return (
    <PanelShell title="Skills" ui={ui}>
      {skillsCmp && CATEGORIES.map(cat => (
        <section class="char-section" key={cat.label} aria-labelledby={`skill-cat-${cat.label}`}>
          <h3 class="char-heading" id={`skill-cat-${cat.label}`}>{cat.label}</h3>
          <ul class="skill-list">
            {cat.skills.map(name => {
              const { level, xp } = skillsCmp[name];
              const unused = level === 0 && xp === 0;
              const { progress, currentXp, nextXp } = xpProgress(level, xp);

              return (
                <li class={`skill-row${unused ? ' skill-unused' : ''}`} key={name}>
                  <Tooltip text={SKILL_TOOLTIPS[name]}>
                    <span class="skill-name">{formatSkillName(name)}</span>
                  </Tooltip>
                  <span class="skill-level">Lv {level}</span>
                  <div class="skill-xp-wrap">
                    <div
                      class="skill-xp-bar"
                      role="progressbar"
                      aria-valuenow={xp - currentXp}
                      aria-valuemin={0}
                      aria-valuemax={nextXp - currentXp}
                      aria-label={`${formatSkillName(name)} XP progress`}
                    >
                      <div class="skill-xp-fill" style={{ width: `${progress}%` }} />
                    </div>
                    <span class="skill-xp-text">{xp}/{nextXp}</span>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </PanelShell>
  );
}
