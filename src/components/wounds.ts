export type WoundType     = 'slash' | 'pistol-ball' | 'blunt' | 'infection';
export type WoundSeverity = 'light' | 'serious' | 'critical';

export interface Wound {
  type:            WoundType;
  severity:        WoundSeverity;
  infectionTimer:  number;   // watches until worsens if untreated
  treated:         boolean;
}

export interface WoundsComponent {
  wounds: Wound[];
}

export function createWounds(): WoundsComponent {
  return { wounds: [] };
}
