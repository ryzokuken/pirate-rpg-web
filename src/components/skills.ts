export const SKILL_NAMES = [
  'seamanship', 'rigging', 'navigation',
  'melee', 'marksmanship', 'intimidation',
  'sleightOfHand', 'lockpicking', 'stealth',
  'deception', 'persuasion', 'trade',
  'medicine', 'cooking', 'fishing',
] as const;

export type SkillName = typeof SKILL_NAMES[number];

export interface SkillData {
  level: number;  // 0-9
  xp:    number;
}

export type SkillsComponent = Record<SkillName, SkillData>;

export function createSkills(): SkillsComponent {
  return Object.fromEntries(
    SKILL_NAMES.map(name => [name, { level: 0, xp: 0 }])
  ) as SkillsComponent;
}
