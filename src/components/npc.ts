export type NpcPersonality = 'pragmatic' | 'paranoid' | 'sociable' | 'loyal' | 'ambitious';

export interface NpcRelationship {
  respect: number;  // 0-100
  trust:   number;  // 0-100
  liking:  number;  // 0-100
}

/** Which track this personality weighs most heavily */
export const PERSONALITY_WEIGHTS: Record<NpcPersonality, keyof NpcRelationship> = {
  pragmatic:  'respect',
  paranoid:   'trust',
  sociable:   'liking',
  loyal:      'trust',
  ambitious:  'respect',
};

export interface NpcComponent extends NpcRelationship {
  name:        string;
  role:        string;
  personality: NpcPersonality;
  isUnstable:  boolean;
  templateId:  string;
}

export function createNpc(
  name: string,
  role: string,
  personality: NpcPersonality,
  templateId: string,
): NpcComponent {
  return { name, role, personality, templateId, respect: 30, trust: 30, liking: 30, isUnstable: false };
}
