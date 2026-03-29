import type { SkillName } from '../components/skills.ts';

export interface RecipeDef {
  id:           string;
  label:        string;
  inputs:       Array<{ itemId: string; qty: number }>;
  output:       { itemId: string; qty: number };
  awardSkill?:  SkillName;
  awardXp?:     number;
  description:  string;
}

export const RECIPES: Record<string, RecipeDef> = {
  cook_fish: {
    id:          'cook_fish',
    label:       'Cook fresh fish',
    inputs:      [{ itemId: 'fresh_fish', qty: 1 }],
    output:      { itemId: 'cooked_fish', qty: 1 },
    awardSkill:  'cooking',
    awardXp:     8,
    description: 'Turn raw fish into a proper meal over the ship\'s fire.',
  },
};
