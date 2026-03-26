import type { World } from '../ecs/types.ts';
import type { GameEventDef, TriggerCondition } from '../data/events.ts';
import { EVENT_DEFINITIONS } from '../data/events.ts';
import { getComponent } from '../ecs/world.ts';

function evalCondition(world: World, cond: TriggerCondition): boolean {
  switch (cond.type) {
    case 'probability':
      return Math.random() < cond.chance;
    case 'stat-below': {
      const s = getComponent(world, 'survival', world.playerId);
      return s !== undefined && (s as unknown as Record<string, number>)[cond.stat]! < cond.value;
    }
    case 'stat-above': {
      const s = getComponent(world, 'survival', world.playerId);
      return s !== undefined && (s as unknown as Record<string, number>)[cond.stat]! > cond.value;
    }
    case 'skill-above': {
      const sk = getComponent(world, 'skills', world.playerId);
      return sk !== undefined && (sk as Record<string, { level: number }>)[cond.skill]!.level > cond.level;
    }
    case 'watch-range':
      return world.state.watch >= cond.min && world.state.watch <= cond.max;
  }
}

export function evaluateTriggers(world: World): GameEventDef | null {
  const candidates = EVENT_DEFINITIONS.filter(e =>
    (e.trigger.phase === 'any' || e.trigger.phase === world.state.phase) &&
    e.trigger.conditions.every(c => evalCondition(world, c))
  );
  if (candidates.length === 0) return null;
  return candidates[Math.floor(Math.random() * candidates.length)] ?? null;
}
