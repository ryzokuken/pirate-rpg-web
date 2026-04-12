import type { World } from '../ecs/types.ts';
import type { SkillName } from '../components/skills.ts';
import type { LocationActionDef } from '../data/locations.ts';
import { getComponent, addComponent } from '../ecs/world.ts';
import { awardXp } from './skills.ts';
import { hintLocation } from '../components/discovery.ts';
import type { SurvivalComponent } from '../components/survival.ts';
import { craftItem } from './crafting.ts';

export interface LocationActionResult {
  narrativeLines: string[];
  xpGains: Partial<Record<SkillName, number>>;
}

function clampStat(value: number): number {
  return Math.max(0, Math.min(100, value));
}

export function resolveLocationAction(
  world: World,
  action: LocationActionDef,
): LocationActionResult {
  const pid = world.playerId;
  const survival = getComponent(world, 'survival', pid);
  const skills = getComponent(world, 'skills', pid);
  const discovery = getComponent(world, 'discovery', pid);

  if (!survival || !skills || !discovery) {
    return { narrativeLines: [], xpGains: {} };
  }

  const lines: string[] = [];
  const xpGains: Partial<Record<SkillName, number>> = {};
  let updatedSurvival: SurvivalComponent = { ...survival };

  for (const effect of action.effects) {
    if (effect.text) lines.push(effect.text);

    if (effect.type === 'xp' && effect.skill && effect.amount) {
      xpGains[effect.skill] = (xpGains[effect.skill] ?? 0)
        + effect.amount;
    }

    if (effect.type === 'survival' && effect.stat && effect.delta) {
      const stat = effect.stat as keyof SurvivalComponent;
      updatedSurvival = {
        ...updatedSurvival,
        [stat]: clampStat(updatedSurvival[stat] + effect.delta),
      };
    }

    if (effect.type === 'craft' && effect.recipeId) {
      const craftResult = craftItem(world, effect.recipeId);
      if (craftResult.narrativeLine) lines.push(craftResult.narrativeLine);
    }
  }

  addComponent(world, 'survival', pid, updatedSurvival);

  let updatedSkills = skills;
  for (const [skill, xp] of
    Object.entries(xpGains) as [SkillName, number][]
  ) {
    updatedSkills = awardXp(updatedSkills, skill, xp);
  }
  addComponent(world, 'skills', pid, updatedSkills);

  if (action.discoveryReveals) {
    let updatedDiscovery = discovery;
    for (const locId of action.discoveryReveals) {
      updatedDiscovery = hintLocation(updatedDiscovery, locId);
    }
    addComponent(world, 'discovery', pid, updatedDiscovery);
  }

  return { narrativeLines: lines, xpGains };
}
