export interface SurvivalComponent {
  belly:      number;  // 0-100
  hydration:  number;  // 0-100
  vigor:      number;  // 0-100
  nerve:      number;  // 0-100
  sobriety:   number;  // 0-100
}

export function createSurvival(): SurvivalComponent {
  return { belly: 80, hydration: 80, vigor: 80, nerve: 55, sobriety: 100 };
}
