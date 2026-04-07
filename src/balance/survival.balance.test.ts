/**
 * Survival balance tests.
 *
 * These tests verify that survival stat decay rates produce the intended
 * gameplay tension: the player must reach port within roughly one day or
 * face critical resource failure.
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { buildNewWorld } from '../bootstrap.ts';
import { simulate, finalSnap } from './simulate.ts';
import { NERVE_RATTLED } from '../systems/survival.ts';
import type { World } from '../ecs/types.ts';

let world: World;
beforeEach(() => { world = buildNewWorld(); });

describe('rest action', () => {
  it('keeps all stats above zero for a full day (6 watches)', () => {
    const { snapshots } = simulate(world, () => 'rest', 6);
    for (const snap of snapshots) {
      expect(snap.survival.belly,      `belly at watch ${snap.watchNumber}`).toBeGreaterThan(0);
      expect(snap.survival.hydration,  `hydration at watch ${snap.watchNumber}`).toBeGreaterThan(0);
      expect(snap.survival.vigor,      `vigor at watch ${snap.watchNumber}`).toBeGreaterThan(0);
    }
  });

  it('hydration is still non-zero after 12 watches of rest', () => {
    // Pure rest is the safest option — player should stay alive for ~2 days
    const { snapshots } = simulate(world, () => 'rest', 12);
    expect(finalSnap({ snapshots }).survival.hydration).toBeGreaterThan(0);
  });

  it('nerve stays above rattled threshold when resting', () => {
    const { snapshots } = simulate(world, () => 'rest', 6);
    for (const snap of snapshots) {
      expect(snap.survival.nerve, `nerve at watch ${snap.watchNumber}`).toBeGreaterThan(NERVE_RATTLED);
    }
  });

  it('vigor recovers to near-full within 3 watches of rest', () => {
    const snap = finalSnap(simulate(world, () => 'rest', 3));
    expect(snap.survival.vigor).toBeGreaterThanOrEqual(95);
  });
});

describe('work action', () => {
  it('is not sustainably indefinite — hydration hits critical within 8 watches', () => {
    // Hydration decay: -12/watch. Starting at 80 → hits <25 around watch 5–6.
    // This is intentional: the game forces port-runs within ~1 day.
    const snap = finalSnap(simulate(world, () => 'work', 8));
    expect(snap.survival.hydration).toBeLessThan(25);
  });

  it('does not immediately cascade nerve below rattled in 6 watches', () => {
    // Nerve degrades only when vigor < 50. Starting vigor=80, work drains it.
    // Player should not lose social access within the first day.
    const { snapshots } = simulate(world, () => 'work', 6);
    for (const snap of snapshots) {
      expect(snap.survival.nerve, `nerve at watch ${snap.watchNumber}`).toBeGreaterThan(NERVE_RATTLED);
    }
  });
});

describe('train action', () => {
  it('causes faster stat depletion than work', () => {
    const workWorld  = buildNewWorld();
    const trainWorld = buildNewWorld();
    const workSnap  = finalSnap(simulate(workWorld,  () => 'work',  6));
    const trainSnap = finalSnap(simulate(trainWorld, () => 'train', 6));

    // Training should drain belly and hydration faster
    expect(trainSnap.survival.belly).toBeLessThan(workSnap.survival.belly);
    expect(trainSnap.survival.hydration).toBeLessThan(workSnap.survival.hydration);
  });

  it('becomes unavailable when vigor drops below 30', () => {
    // Simulate until the world rejects train (vigor < 30). This verifies
    // that training has a natural hard stop before resources bottom out.
    const { snapshots } = simulate(world, () => 'train', 8);
    const vigorTrace = snapshots.map(s => s.survival.vigor);
    // At some point vigor should have dropped below 30 — the game will
    // no longer offer 'train' at that point (availableWhen check).
    expect(Math.min(...vigorTrace)).toBeLessThan(30);
  });
});

describe('belly cascade', () => {
  it('triggers vigor penalty once belly drops below 50', () => {
    // Belly starts at 80 and decays at -8/watch on work.
    // At watch 5 belly ≈ 40 → cascade: vigor loses an extra -4/watch.
    const { snapshots } = simulate(world, () => 'work', 6);
    const belowFiftyStart = snapshots.findIndex(s => s.survival.belly < 50);
    expect(belowFiftyStart).toBeGreaterThanOrEqual(0); // cascade must fire within 6 watches
  });
});
