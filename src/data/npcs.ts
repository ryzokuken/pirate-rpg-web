import type { NpcPersonality } from '../components/npc.ts';

export interface NpcTemplate {
  id:          string;
  name:        string;
  role:        string;
  personality: NpcPersonality;
  respect?:    number;
  trust?:      number;
  liking?:     number;
}

export const NPC_TEMPLATES: NpcTemplate[] = [
  { id: 'bosun_hargreaves', name: 'Bosun Hargreaves', role: 'Bosun',           personality: 'pragmatic', respect: 20, trust: 25, liking: 25 },
  { id: 'cook_mara',        name: 'Cook Mara',        role: 'Cook',            personality: 'sociable',  respect: 35, trust: 40, liking: 45 },
  { id: 'old_pete',         name: 'Old Pete',         role: 'Ordinary Seaman', personality: 'loyal',     respect: 30, trust: 35, liking: 40 },
];
