import type { World, EntityId } from '../ecs/types.ts';
import { getComponent, addComponent } from '../ecs/world.ts';
import { tickSurvival, NERVE_RATTLED, getSkillCheckPenalty, type WatchAction } from './survival.ts';
import { awardXp, rollSkillCheck, getSkillCheck } from './skills.ts';
import type { SkillName } from '../components/skills.ts';
import { addItem } from '../components/inventory.ts';

export type ActionId = WatchAction;

export interface ActionDef {
  id:            ActionId;
  label:         string;
  description:   string;
  availableWhen: (world: World, playerId: EntityId) => boolean;
}

export const ACTIONS: ActionDef[] = [
  {
    id: 'work', label: 'Work your post',
    description: 'Keep up with your duties. Earns seamanship XP, maintains crew standing.',
    availableWhen: () => true,
  },
  {
    id: 'train', label: 'Train deliberately',
    description: 'Push yourself harder. Faster XP, costs extra vigor.',
    availableWhen: (w, id) => (getComponent(w, 'survival', id)?.vigor ?? 0) >= 30,
  },
  {
    id: 'rest', label: 'Rest',
    description: 'Recover vigor and let nerve settle.',
    availableWhen: () => true,
  },
  {
    id: 'socialize', label: 'Socialize',
    description: 'Spend time with a crewmate. Builds relationships.',
    availableWhen: (w, id) => (getComponent(w, 'survival', id)?.nerve ?? 0) > NERVE_RATTLED,
  },
  {
    id: 'explore', label: 'Explore / Snoop',
    description: 'Wander the ship. Overhear things.',
    availableWhen: (w, id) => (getComponent(w, 'survival', id)?.nerve ?? 0) > NERVE_RATTLED,
  },
  {
    id: 'fish', label: 'Fish off the side',
    description: 'Drop a line. Best when the ship is slow.',
    availableWhen: (w) => w.state.phase === 'at-sea',
  },
  {
    id: 'make-port', label: 'Make port',
    description: 'Steer for Nassau harbour. A port means rest, supplies, and trouble.',
    availableWhen: (w) => w.state.phase === 'at-sea',
  },
];

export function getAvailableActions(world: World): ActionDef[] {
  return ACTIONS.filter(a => a.availableWhen(world, world.playerId));
}

export interface ActionResult {
  narrativeLines: string[];
  xpGains:        Partial<Record<SkillName, number>>;
}

export function resolveAction(world: World, actionId: ActionId): ActionResult {
  const playerId = world.playerId;
  const survival = getComponent(world, 'survival', playerId);
  const skills   = getComponent(world, 'skills',   playerId);
  const attrs    = getComponent(world, 'attributes', playerId);

  if (!survival || !skills || !attrs) return { narrativeLines: [], xpGains: {} };

  const penalty = getSkillCheckPenalty(survival);
  const lines:   string[] = [];
  const xpGains: Partial<Record<SkillName, number>> = {};

  switch (actionId) {
    case 'work': {
      const success = rollSkillCheck(getSkillCheck(attrs.finesse, attrs.brawn, skills.seamanship, penalty));
      lines.push(success
        ? 'You pull your weight on watch. The lines are set right, the deck is clear.'
        : 'You fumble through the watch. Nothing goes wrong, but nothing goes right either.'
      );
      xpGains.seamanship = 5;
      break;
    }
    case 'train': {
      lines.push('You push yourself hard through the watch, drilling the basics until your hands move without thinking.');
      xpGains.seamanship = 10;
      xpGains.rigging    = 4;
      break;
    }
    case 'rest': {
      lines.push('You find a corner out of the wind and sleep. The ship does not wait for the weary, but it tolerates them.');
      break;
    }
    case 'socialize': {
      lines.push('You spend the watch in conversation. The sea is long and people remember who makes it bearable.');
      break;
    }
    case 'explore': {
      lines.push('You wander the ship, ears open. Ships have no secrets, only secrets waiting to be found.');
      xpGains.stealth = 2;
      break;
    }
    case 'fish': {
      const fishInventory = getComponent(world, 'inventory', playerId);
      const success = rollSkillCheck(getSkillCheck(attrs.finesse, attrs.wits, skills.fishing, penalty));
      if (success) {
        lines.push("You pull up two decent fish. Fresh catch — it will improve tonight's meal.");
        xpGains.fishing = 6;
        if (fishInventory) {
          addComponent(world, 'inventory', playerId, addItem(fishInventory, 'fresh_fish', 2));
        }
      } else {
        lines.push('The line sits in the water for an hour. Nothing takes the hook.');
        xpGains.fishing = 2;
      }
      break;
    }
    case 'make-port': {
      lines.push('You sight land on the horizon. The harbour of Nassau opens before you.');
      break;
    }
  }

  addComponent(world, 'survival', playerId, tickSurvival(survival, actionId));

  let updated = skills;
  for (const [skill, xp] of Object.entries(xpGains) as [SkillName, number][]) {
    updated = awardXp(updated, skill, xp);
  }
  addComponent(world, 'skills', playerId, updated);

  return { narrativeLines: lines, xpGains };
}
