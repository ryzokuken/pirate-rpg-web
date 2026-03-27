import type { SkillsComponent, SkillName, SkillData } from '../components/skills.ts';

export const XP_THRESHOLDS = [0, 10, 25, 50, 90, 150, 230, 350, 500, 700] as const;

export function awardXp(skills: SkillsComponent, name: SkillName, amount: number): SkillsComponent {
  const current = skills[name];
  let { level, xp } = current;
  xp += amount;
  while (level < 9 && xp >= XP_THRESHOLDS[level + 1]!) {
    level++;
  }
  if (level === 9) xp = XP_THRESHOLDS[9];
  const updated: SkillData = { level, xp };
  return { ...skills, [name]: updated };
}

export function getSkillCheck(
  primaryAttr: number,
  secondaryAttr: number,
  skill: SkillData,
  penalty: number,
): number {
  const raw = primaryAttr * 4 + secondaryAttr * 2 + Math.floor(skill.level / 2) - penalty;
  return Math.max(5, Math.min(95, raw));
}

export function rollSkillCheck(checkValue: number): boolean {
  // Roll [0, 94]; checkValue 95 always succeeds, checkValue 5 succeeds ~5%
  return Math.floor(Math.random() * 95) < checkValue;
}
