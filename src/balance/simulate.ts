/**
 * Balance simulation utilities.
 *
 * Runs game watches without localStorage or event triggers so tests can
 * isolate pure mechanical balance from RNG and persistence.
 */
import { resolveAction } from '../systems/actions.ts';
import type { ActionId } from '../systems/actions.ts';
import type { World } from '../ecs/types.ts';
import { getComponent } from '../ecs/world.ts';
import type { SurvivalComponent } from '../components/survival.ts';
import type { SkillsComponent } from '../components/skills.ts';

export interface WatchSnapshot {
  watchNumber: number;
  survival:   Readonly<SurvivalComponent>;
  /** Accumulated XP per skill at the end of this watch. */
  skillXp:    Readonly<Record<string, number>>;
  /** Skill level per skill at the end of this watch. */
  skillLevel: Readonly<Record<string, number>>;
}

/** Decides which action to take given the current world state. */
export type Strategy = (world: World) => ActionId;

export interface SimulationResult {
  snapshots: WatchSnapshot[];
}

/**
 * Run `watchCount` watches against `world` using the given strategy.
 * Does NOT call saveWorld or evaluateTriggers — pure mechanic simulation.
 */
export function simulate(
  world: World,
  strategy: Strategy,
  watchCount: number,
): SimulationResult {
  const snapshots: WatchSnapshot[] = [];

  for (let i = 0; i < watchCount; i++) {
    resolveAction(world, strategy(world));

    const survival = getComponent(world, 'survival', world.playerId)!;
    const skills   = getComponent(world, 'skills',   world.playerId)!;

    snapshots.push({
      watchNumber: i + 1,
      survival:   { ...survival },
      skillXp:    Object.fromEntries(
        Object.keys(skills).map(k => [k, (skills as SkillsComponent)[k as keyof SkillsComponent].xp]),
      ),
      skillLevel: Object.fromEntries(
        Object.keys(skills).map(k => [k, (skills as SkillsComponent)[k as keyof SkillsComponent].level]),
      ),
    });
  }

  return { snapshots };
}

/** Convenience: get the final snapshot from a simulation result. */
export function finalSnap(result: SimulationResult): WatchSnapshot {
  const last = result.snapshots.at(-1);
  if (!last) throw new Error('simulation produced no snapshots');
  return last;
}
