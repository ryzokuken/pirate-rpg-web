import { describe, it, expect } from 'vitest';
import { tickSurvival, getSkillCheckPenalty, NERVE_RATTLED, NERVE_UNHINGED } from './survival.ts';
import type { SurvivalComponent } from '../components/survival.ts';

function s(overrides: Partial<SurvivalComponent> = {}): SurvivalComponent {
  return { belly: 80, hydration: 80, vigor: 80, nerve: 55, sobriety: 100, ...overrides };
}

describe('tickSurvival', () => {
  it('decays belly and hydration on work', () => {
    const result = tickSurvival(s(), 'work');
    expect(result.belly).toBeLessThan(80);
    expect(result.hydration).toBeLessThan(80);
  });

  it('cascade: belly < 50 drains vigor faster than normal', () => {
    const lowBelly  = tickSurvival(s({ belly: 40, vigor: 60 }), 'rest');
    const highBelly = tickSurvival(s({ belly: 80, vigor: 60 }), 'rest');
    expect(lowBelly.vigor).toBeLessThan(highBelly.vigor);
  });

  it('cascade: vigor < 50 drains nerve faster than normal', () => {
    const lowVigor  = tickSurvival(s({ vigor: 40, nerve: 60 }), 'rest');
    const highVigor = tickSurvival(s({ vigor: 80, nerve: 60 }), 'rest');
    expect(lowVigor.nerve).toBeLessThan(highVigor.nerve);
  });

  it('cascade: sobriety < 25 prevents nerve recovery on rest', () => {
    const drunk = tickSurvival(s({ sobriety: 20, nerve: 50 }), 'rest');
    expect(drunk.nerve).toBeLessThanOrEqual(50);
  });

  it('clamps all values to [0, 100]', () => {
    const result = tickSurvival(s({ belly: 1, hydration: 1, vigor: 1 }), 'work');
    expect(result.belly).toBeGreaterThanOrEqual(0);
    expect(result.vigor).toBeGreaterThanOrEqual(0);
  });
});

describe('getSkillCheckPenalty', () => {
  it('returns 0 for healthy stats', () => {
    expect(getSkillCheckPenalty(s())).toBe(0);
  });

  it('accumulates multiple penalties', () => {
    expect(getSkillCheckPenalty(s({ belly: 20, vigor: 20, nerve: 20, sobriety: 20 }))).toBeGreaterThan(30);
  });
});

describe('constants', () => {
  it('exports correct nerve thresholds', () => {
    expect(NERVE_RATTLED).toBe(35);
    expect(NERVE_UNHINGED).toBe(75);
  });
});
