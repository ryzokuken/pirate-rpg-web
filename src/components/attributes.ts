export interface AttributesComponent {
  brawn:   number;  // 1-10
  finesse: number;  // 1-10
  wits:    number;  // 1-10
  swagger: number;  // 1-10
}

export function createAttributes(): AttributesComponent {
  return { brawn: 3, finesse: 3, wits: 3, swagger: 3 };
}

export function constitution(attrs: AttributesComponent): number {
  return Math.floor((attrs.brawn + attrs.finesse) / 4);
}
