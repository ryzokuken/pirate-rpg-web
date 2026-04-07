/**
 * Voyage scenario balance tests.
 *
 * These are end-to-end gameplay scenarios that verify the player can
 * reach key milestones. Unlike unit tests, they test emergent balance:
 * "given a reasonable strategy, can the player achieve this goal?"
 *
 * TODO: Fill in the strategy body and arrival thresholds below.
 * These are design decisions — the numbers encode your difficulty intent.
 */
import { describe, it, expect } from 'vitest';
import { buildNewWorld } from '../bootstrap.ts';
import { simulate } from './simulate.ts';
import { getComponent } from '../ecs/world.ts';
import { NERVE_RATTLED } from '../systems/survival.ts';
import type { ActionId } from '../systems/actions.ts';

// ─── Voyage scenario ────────────────────────────────────────────────────────
//
// The core loop: player starts at sea, needs to reach Nassau before
// resources run out. 'make-port' ends the voyage in 1 watch.
//
// A standard 6-watch run: 5 watches of activity + 1 make-port.

describe('standard 6-watch voyage', () => {
  it('player survives 5 work watches and arrives at Nassau', () => {
    const world = buildNewWorld();
    const actions: ActionId[] = ['work', 'work', 'work', 'work', 'work', 'make-port'];
    let i = 0;
    simulate(world, () => actions[i++]!, 6);

    const survival = getComponent(world, 'survival', world.playerId)!;
    // Player should be depleted but alive — the game must be tense, not fatal.
    expect(survival.hydration).toBeGreaterThan(0);
    expect(survival.belly).toBeGreaterThan(0);
  });

  it('player arrives with enough nerve to socialize at port', () => {
    const world = buildNewWorld();
    const actions: ActionId[] = ['work', 'work', 'work', 'work', 'work', 'make-port'];
    let i = 0;
    simulate(world, () => actions[i++]!, 6);

    const survival = getComponent(world, 'survival', world.playerId)!;
    // Nerve must be above rattled so the player can use tavern/socialize actions.
    expect(survival.nerve).toBeGreaterThan(NERVE_RATTLED);
  });
});

// ─── TODO: Your voyage strategy ─────────────────────────────────────────────
//
// Add a `smartVoyageStrategy` function (5–10 lines) and enable the tests below.
// This strategy should mix rest and work to arrive in better shape than
// always working. Your strategy defines the expected difficulty curve.
//
//   function smartVoyageStrategy(world: World): ActionId {
//     const survival = getComponent(world, 'survival', world.playerId)!;
//     // Your logic here — consider vigor, hydration, watch count
//     ...
//   }
//
// Hints:
//   - getComponent(world, 'survival', world.playerId) reads current stats
//   - NERVE_RATTLED = 35 is the social-action floor
//   - Hydration is the critical resource (drains fastest: -12/watch on work)
//   - Consider: rest when vigor < 40, work otherwise, make-port at watch 6
//
// Then replace it.todo with it and add assertions like:
//   expect(smart.vigor).toBeGreaterThan(naive.vigor);
//   expect(survival.hydration).toBeGreaterThan(25);  ← your design choice

describe('smart voyage strategy', () => {
  it.todo('smart player arrives with better stats than naive work-only');
  it.todo('smart player arrives with hydration above a safe threshold');
});
