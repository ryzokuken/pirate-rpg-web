import type { SurvivalComponent } from '../components/survival.ts';

export const NERVE_RATTLED  = 35;
export const NERVE_UNHINGED = 75;

export type WatchAction = 'work' | 'train' | 'rest' | 'socialize' | 'explore' | 'fish' | 'make-port';

interface Decay { belly: number; hydration: number; vigor: number; }

const DECAY: Record<WatchAction, Decay> = {
  work:      { belly: -8,  hydration: -12, vigor: -10 },
  train:     { belly: -10, hydration: -14, vigor: -14 },
  rest:      { belly: -4,  hydration: -6,  vigor:  20 },
  socialize: { belly: -5,  hydration: -8,  vigor:  -5 },
  explore:   { belly: -6,  hydration: -8,  vigor:  -7 },
  fish:      { belly: -5,  hydration: -9,  vigor:  -8 },
  'make-port': { belly: 0, hydration: 0, vigor: 0 },
};

const clamp = (v: number): number => Math.max(0, Math.min(100, v));

export function tickSurvival(s: SurvivalComponent, action: WatchAction): SurvivalComponent {
  const d = DECAY[action];
  let belly      = clamp(s.belly     + d.belly);
  let hydration  = clamp(s.hydration + d.hydration);
  let vigor      = clamp(s.vigor     + d.vigor);
  let nerve      = s.nerve;
  const sobriety = s.sobriety;

  const vigorBeforeRest = s.vigor;
  if (belly  < 50) vigor = clamp(vigor - 4);  // cascade 1
  if (vigorBeforeRest < 50) nerve = clamp(nerve - 4);  // cascade 2

  if (action === 'rest' && sobriety >= 25) {
    nerve = clamp(nerve + (nerve < 55 ? 5 : -3));
  }
  if (action === 'make-port') {
    // No additional effects for making port beyond base tick.
  }
  if (sobriety < 25) nerve = clamp(nerve - 2); // cascade 3

  return { belly, hydration, vigor, nerve, sobriety };
}

export function getSkillCheckPenalty(s: SurvivalComponent): number {
  let p = 0;
  if      (s.belly < 25) p += 15;
  else if (s.belly < 50) p += 10;
  else if (s.belly < 75) p +=  5;

  if      (s.vigor < 25) p += 15;
  else if (s.vigor < 50) p += 10;
  else if (s.vigor < 75) p +=  5;

  if      (s.nerve < 25) p += 10;
  else if (s.nerve < 50) p +=  5;

  if (s.sobriety < 25) p += 10;
  return p;
}
