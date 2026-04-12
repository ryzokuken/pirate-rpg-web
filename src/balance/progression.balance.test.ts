/**
 * Skill progression balance tests.
 *
 * Verifies that skills level at a pace that feels rewarding without trivially
 * maxing out. XP thresholds: [0, 10, 25, 50, 90, 150, 230, 350, 500, 700]
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { buildNewWorld } from '../bootstrap.ts';
import { simulate, finalSnap } from './simulate.ts';
import type { World } from '../ecs/types.ts';

let world: World;
beforeEach(() => { world = buildNewWorld(); });

describe('seamanship via work (5 XP/watch)', () => {
  it('reaches level 1 within 2 watches', () => {
    // Level 1 requires 10 XP. Work gives 5 XP/watch → 2 watches.
    const snap = finalSnap(simulate(world, () => 'work', 2));
    expect(snap.skillLevel['seamanship']).toBeGreaterThanOrEqual(1);
  });

  it('reaches level 2 within 5 watches', () => {
    // Level 2 requires 25 XP. 5 watches × 5 XP = 25 XP.
    const snap = finalSnap(simulate(world, () => 'work', 5));
    expect(snap.skillLevel['seamanship']).toBeGreaterThanOrEqual(2);
  });

  it('does not reach level 3 in under 10 watches', () => {
    // Level 3 requires 50 XP. Work alone: 10 watches minimum.
    // Ensures early-game is not trivially fast at higher levels.
    const snap = finalSnap(simulate(world, () => 'work', 9));
    expect(snap.skillLevel['seamanship']).toBeLessThan(3);
  });
});

describe('seamanship via train (10 XP/watch)', () => {
  it('reaches level 1 in a single watch', () => {
    const snap = finalSnap(simulate(world, () => 'train', 1));
    expect(snap.skillLevel['seamanship']).toBeGreaterThanOrEqual(1);
  });

  it('reaches level 2 within 3 watches', () => {
    // Level 2 needs 25 XP. 3 watches × 10 XP = 30 XP → level 2.
    const snap = finalSnap(simulate(world, () => 'train', 3));
    expect(snap.skillLevel['seamanship']).toBeGreaterThanOrEqual(2);
  });

  it('also advances rigging (4 XP/watch)', () => {
    const snap = finalSnap(simulate(world, () => 'train', 3));
    // 12 XP earned, threshold for level 1 is 10 → rigging level 1
    expect(snap.skillLevel['rigging']).toBeGreaterThanOrEqual(1);
  });
});

describe('fishing skill (2 XP on fail, 6 XP on success)', () => {
  it('always awards at least some XP per watch', () => {
    const { snapshots } = simulate(world, () => 'fish', 1);
    expect(snapshots[0]!.skillXp['fishing']).toBeGreaterThanOrEqual(2);
  });

  it('can reach level 1 within 5 watches (worst case: all misses)', () => {
    // Level 1 needs 10 XP. Worst case: 2 XP/watch → 5 watches.
    const snap = finalSnap(simulate(world, () => 'fish', 5));
    expect(snap.skillLevel['fishing']).toBeGreaterThanOrEqual(1);
  });
});

describe('stealth via explore (2 XP/watch)', () => {
  it('accumulates 10 XP across 5 watches', () => {
    const snap = finalSnap(simulate(world, () => 'explore', 5));
    expect(snap.skillXp['stealth']).toBe(10);
  });

  it('reaches level 1 within 5 watches', () => {
    // Level 1 threshold is 10 XP. 5 × 2 = 10 exactly.
    const snap = finalSnap(simulate(world, () => 'explore', 5));
    expect(snap.skillLevel['stealth']).toBeGreaterThanOrEqual(1);
  });
});

describe('skill cap', () => {
  it('seamanship cannot exceed level 9 regardless of XP farmed', () => {
    // Use train to reach max faster (80 watches × 10 XP = 800 XP, past 700 cap)
    const grindWorld = buildNewWorld();
    const grindSnap = finalSnap(simulate(grindWorld, () => 'train', 80));
    expect(grindSnap.skillLevel['seamanship']).toBe(9);
  });
});
