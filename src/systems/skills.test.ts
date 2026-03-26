import { describe, it, expect } from 'vitest';
import { awardXp, getSkillCheck, rollSkillCheck, XP_THRESHOLDS } from './skills.ts';
import { createSkills } from '../components/skills.ts';

describe('awardXp', () => {
  it('increases xp on the target skill', () => {
    const result = awardXp(createSkills(), 'seamanship', 10);
    expect(result.seamanship.xp).toBe(10);
  });

  it('levels up when xp crosses a threshold', () => {
    const result = awardXp(createSkills(), 'seamanship', XP_THRESHOLDS[1]);
    expect(result.seamanship.level).toBe(1);
  });

  it('caps at level 9', () => {
    const result = awardXp(createSkills(), 'fishing', 99999);
    expect(result.fishing.level).toBe(9);
  });

  it('does not mutate the original skills object', () => {
    const skills = createSkills();
    awardXp(skills, 'cooking', 50);
    expect(skills.cooking.xp).toBe(0);
  });
});

describe('getSkillCheck', () => {
  it('clamps to [5, 95]', () => {
    const v = getSkillCheck(1, 1, { level: 0, xp: 0 }, 0);
    expect(v).toBeGreaterThanOrEqual(5);
    expect(v).toBeLessThanOrEqual(95);
  });

  it('higher primary attr produces higher check value', () => {
    const skill = { level: 0, xp: 0 };
    expect(getSkillCheck(8, 2, skill, 0)).toBeGreaterThan(getSkillCheck(2, 2, skill, 0));
  });

  it('penalties reduce check value', () => {
    const skill = { level: 0, xp: 0 };
    expect(getSkillCheck(5, 3, skill, 20)).toBeLessThan(getSkillCheck(5, 3, skill, 0));
  });
});

describe('rollSkillCheck', () => {
  it('always succeeds with check value of 95', () => {
    for (let i = 0; i < 100; i++) expect(rollSkillCheck(95)).toBe(true);
  });

  it('almost always fails with check value of 5', () => {
    let failures = 0;
    for (let i = 0; i < 1000; i++) if (!rollSkillCheck(5)) failures++;
    expect(failures).toBeGreaterThan(900);
  });
});
