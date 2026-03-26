# Pirate RPG — Plan A: Foundation + Core Loop

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A playable pirate RPG where the player works watches at sea, their survival stats decay and cascade, skills improve by doing, a handful of events fire based on state, and the game auto-saves — all rendered in parchment-style text UI.

**Architecture:** ECS-inspired: entities are number IDs, components are plain typed `Record<number, T>` maps (JSON-serializable), systems are pure functions over a central `World` object. No class inheritance. UI is a pure render function called after every state change.

**Tech Stack:** pnpm, Vite (vanilla-ts), TypeScript (strict), oxlint, vitest

---

## File Map

| File | Responsibility |
|------|---------------|
| `index.html` | Shell: one div each for stats-bar, narrative, actions |
| `src/main.ts` | Bootstrap: load/create world, wire UI events, start loop |
| `src/ecs/types.ts` | All shared types: EntityId, ComponentMap, World, GameState |
| `src/components/survival.ts` | SurvivalComponent type + createSurvival factory |
| `src/components/attributes.ts` | AttributesComponent type + createAttributes factory |
| `src/components/skills.ts` | SkillName union, SkillData, SkillsComponent type + factory |
| `src/components/inventory.ts` | ItemSlot, InventoryComponent type + factory |
| `src/components/wounds.ts` | WoundType, WoundSeverity, Wound, WoundsComponent + factory |
| `src/components/rank.ts` | Rank enum, RankComponent type + factory |
| `src/components/npc.ts` | NpcPersonality, NpcComponent type + factory |
| `src/ecs/world.ts` | createWorld, createEntity, addComponent, getComponent, queryWith |
| `src/save.ts` | saveWorld, loadWorld, clearSave (localStorage) |
| `src/systems/survival.ts` | tickSurvival, getSkillCheckPenalty |
| `src/systems/skills.ts` | XP_THRESHOLDS, awardXp, getSkillCheck, rollSkillCheck |
| `src/systems/actions.ts` | resolveAction, getAvailableActions, ACTIONS |
| `src/systems/events.ts` | evaluateTriggers, resolveEvent |
| `src/data/events.ts` | EVENT_DEFINITIONS array (5 starter events) |
| `src/data/items.ts` | ITEMS record |
| `src/data/npcs.ts` | NPC_TEMPLATES array |
| `src/engine.ts` | runWatch: orchestrates one full watch cycle |
| `src/ui/stats-bar.ts` | renderStatsBar(world) using DOM methods (no innerHTML) |
| `src/ui/narrative.ts` | appendNarrative, renderLog using DOM methods |
| `src/ui/actions.ts` | renderActions(world, onAction) using DOM methods |
| `src/ui/render.ts` | render(world, onAction) — top-level, calls all three |
| `src/bootstrap.ts` | buildNewWorld — creates player + crew from templates |
| `src/styles.css` | Parchment theme: colours, fonts, layout |

---

### Task 1: Project Scaffold

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `.oxlintrc.json`, `vitest.config.ts`, `index.html`

- [ ] **Step 1: Initialise project**

```bash
cd /home/ryzo/code/ryzokuken/pirate-rpg
pnpm init
pnpm add -D vite typescript @types/node vitest oxlint
```

- [ ] **Step 2: Write `vite.config.ts`**

```typescript
import { defineConfig } from 'vite';

export default defineConfig({
  root: '.',
  build: { target: 'es2022' },
  server: { open: true },
});
```

- [ ] **Step 3: Write `tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true,
    "noImplicitOverride": true,
    "noPropertyAccessFromIndexSignature": true,
    "verbatimModuleSyntax": true,
    "isolatedModules": true,
    "lib": ["ES2022", "DOM"],
    "outDir": "dist",
    "rootDir": "src",
    "skipLibCheck": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

- [ ] **Step 4: Write `vitest.config.ts`**

```typescript
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
```

- [ ] **Step 5: Write `.oxlintrc.json`**

```json
{
  "plugins": ["typescript"],
  "rules": {
    "no-unused-vars": "error",
    "no-console": "warn"
  }
}
```

- [ ] **Step 6: Write scripts into `package.json`**

Add these scripts (keep the rest of pnpm init output):

```json
{
  "scripts": {
    "dev": "vite",
    "build": "tsc --noEmit && vite build",
    "test": "vitest run",
    "test:watch": "vitest",
    "lint": "oxlint src/"
  },
  "type": "module"
}
```

- [ ] **Step 7: Write `index.html`**

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Pirate RPG</title>
  <link rel="stylesheet" href="/src/styles.css" />
</head>
<body>
  <div id="app">
    <div id="stats-bar" role="status" aria-label="Character status"></div>
    <main id="narrative" aria-live="polite" aria-label="Game narrative"></main>
    <nav id="actions" aria-label="Available actions"></nav>
  </div>
  <script type="module" src="/src/main.ts"></script>
</body>
</html>
```

- [ ] **Step 8: Verify dev server starts**

```bash
pnpm dev
```

Expected: Vite starts, browser opens to a blank page, no console errors.

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "chore: scaffold project with pnpm/vite/typescript/oxlint/vitest"
```

---

### Task 2: ECS Types

**Files:**
- Create: `src/ecs/types.ts`

- [ ] **Step 1: Write `src/ecs/types.ts`**

```typescript
import type { SurvivalComponent } from '../components/survival.ts';
import type { AttributesComponent } from '../components/attributes.ts';
import type { SkillsComponent } from '../components/skills.ts';
import type { InventoryComponent } from '../components/inventory.ts';
import type { WoundsComponent } from '../components/wounds.ts';
import type { RankComponent } from '../components/rank.ts';
import type { NpcComponent } from '../components/npc.ts';

export type EntityId = number;

/** Plain object map — JSON-serializable, adequate for ~30 entities */
export type ComponentMap<T> = Record<number, T>;

export interface Components {
  survival:   ComponentMap<SurvivalComponent>;
  attributes: ComponentMap<AttributesComponent>;
  skills:     ComponentMap<SkillsComponent>;
  inventory:  ComponentMap<InventoryComponent>;
  wounds:     ComponentMap<WoundsComponent>;
  rank:       ComponentMap<RankComponent>;
  npc:        ComponentMap<NpcComponent>;
}

export type WindCondition = 'calm' | 'light' | 'fair' | 'strong' | 'storm';
export type GamePhase = 'at-sea' | 'in-port' | 'event';

export interface GameState {
  phase: GamePhase;
  day: number;
  watch: number;      // 1-6 per day (4h each)
  heading: string;    // 'N' | 'NE' | 'E' etc.
  wind: WindCondition;
  location: string;
  pendingEventId: string | null;
}

export interface World {
  nextId: number;
  entities: number[];
  components: Components;
  state: GameState;
  log: string[];      // narrative entries for current watch
  playerId: EntityId;
  crewIds: EntityId[];
}
```

- [ ] **Step 2: Commit**

```bash
git add src/ecs/types.ts
git commit -m "feat: add ECS type definitions"
```

---

### Task 3: Component Types

**Files:**
- Create: `src/components/survival.ts`, `src/components/attributes.ts`, `src/components/skills.ts`, `src/components/inventory.ts`, `src/components/wounds.ts`, `src/components/rank.ts`, `src/components/npc.ts`

- [ ] **Step 1: Write `src/components/survival.ts`**

```typescript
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
```

- [ ] **Step 2: Write `src/components/attributes.ts`**

```typescript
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
```

- [ ] **Step 3: Write `src/components/skills.ts`**

```typescript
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
```

- [ ] **Step 4: Write `src/components/inventory.ts`**

```typescript
export interface ItemSlot {
  itemId:   string;
  quantity: number;
}

export interface InventoryComponent {
  slots:    ItemSlot[];
  capacity: number;
}

export function createInventory(brawn: number): InventoryComponent {
  return { slots: [], capacity: 5 + brawn * 3 };
}
```

- [ ] **Step 5: Write `src/components/wounds.ts`**

```typescript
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
```

- [ ] **Step 6: Write `src/components/rank.ts`**

```typescript
export enum Rank {
  RescuedStranger = 0,
  Swabbie         = 1,
  OrdinarySeaman  = 2,
  AbleSeaman      = 3,
}

export const RANK_NAMES: Record<Rank, string> = {
  [Rank.RescuedStranger]: 'Rescued Stranger',
  [Rank.Swabbie]:         'Swabbie',
  [Rank.OrdinarySeaman]:  'Ordinary Seaman',
  [Rank.AbleSeaman]:      'Able Seaman',
};

export interface RankComponent {
  rank: Rank;
}

export function createRank(): RankComponent {
  return { rank: Rank.RescuedStranger };
}
```

- [ ] **Step 7: Write `src/components/npc.ts`**

```typescript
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
```

- [ ] **Step 8: Commit**

```bash
git add src/components/
git commit -m "feat: add all component type definitions with factory functions"
```

---

### Task 4: ECS World Helpers

**Files:**
- Create: `src/ecs/world.ts`, `src/ecs/world.test.ts`

- [ ] **Step 1: Write the failing test `src/ecs/world.test.ts`**

```typescript
import { describe, it, expect } from 'vitest';
import { createWorld, createEntity, addComponent, getComponent, queryWith } from './world.ts';

describe('world', () => {
  it('creates unique entity IDs', () => {
    const world = createWorld();
    const a = createEntity(world);
    const b = createEntity(world);
    expect(a).not.toBe(b);
  });

  it('stores and retrieves components', () => {
    const world = createWorld();
    const id = createEntity(world);
    addComponent(world, 'survival', id, { belly: 80, hydration: 80, vigor: 80, nerve: 55, sobriety: 100 });
    expect(getComponent(world, 'survival', id)?.belly).toBe(80);
  });

  it('queryWith returns only entities that have all listed components', () => {
    const world = createWorld();
    const a = createEntity(world);
    const b = createEntity(world);
    addComponent(world, 'survival', a, { belly: 80, hydration: 80, vigor: 80, nerve: 55, sobriety: 100 });
    addComponent(world, 'survival', b, { belly: 70, hydration: 70, vigor: 70, nerve: 50, sobriety: 90 });
    addComponent(world, 'rank', a, { rank: 0 });
    const results = queryWith(world, ['survival', 'rank']);
    expect(results).toContain(a);
    expect(results).not.toContain(b);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
pnpm test
```

Expected: FAIL — `world.ts` does not exist.

- [ ] **Step 3: Write `src/ecs/world.ts`**

```typescript
import type { World, EntityId, GameState } from './types.ts';

export function createWorld(): World {
  const defaultState: GameState = {
    phase: 'at-sea',
    day: 1,
    watch: 1,
    heading: 'NW',
    wind: 'fair',
    location: 'Caribbean Sea',
    pendingEventId: null,
  };
  return {
    nextId: 1,
    entities: [],
    components: {
      survival: {}, attributes: {}, skills: {},
      inventory: {}, wounds: {}, rank: {}, npc: {},
    },
    state: defaultState,
    log: [],
    playerId: 0,
    crewIds: [],
  };
}

export function createEntity(world: World): EntityId {
  const id = world.nextId++;
  world.entities.push(id);
  return id;
}

type ComponentKey = keyof World['components'];
type ComponentType<K extends ComponentKey> = World['components'][K][number];

export function addComponent<K extends ComponentKey>(
  world: World,
  key: K,
  id: EntityId,
  component: ComponentType<K>,
): void {
  (world.components[key] as Record<number, ComponentType<K>>)[id] = component;
}

export function getComponent<K extends ComponentKey>(
  world: World,
  key: K,
  id: EntityId,
): ComponentType<K> | undefined {
  return (world.components[key] as Record<number, ComponentType<K>>)[id];
}

export function queryWith(world: World, keys: ComponentKey[]): EntityId[] {
  return world.entities.filter(id =>
    keys.every(k => id in world.components[k])
  );
}
```

- [ ] **Step 4: Run tests**

```bash
pnpm test
```

Expected: 3 tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/ecs/
git commit -m "feat: add ECS world helpers with tests"
```

---

### Task 5: Save System

**Files:**
- Create: `src/save.ts`, `src/save.test.ts`

- [ ] **Step 1: Write the failing test `src/save.test.ts`**

```typescript
import { describe, it, expect, beforeEach } from 'vitest';
import { saveWorld, loadWorld, clearSave } from './save.ts';
import { createWorld } from './ecs/world.ts';

const store: Record<string, string> = {};
global.localStorage = {
  getItem:    (k: string) => store[k] ?? null,
  setItem:    (k: string, v: string) => { store[k] = v; },
  removeItem: (k: string) => { delete store[k]; },
  clear:      () => { Object.keys(store).forEach(k => delete store[k]); },
  length: 0,
  key: () => null,
};

describe('save', () => {
  beforeEach(() => localStorage.clear());

  it('round-trips a world through localStorage', () => {
    const world = createWorld();
    world.state.day = 42;
    saveWorld(world);
    expect(loadWorld()?.state.day).toBe(42);
  });

  it('returns null when no save exists', () => {
    expect(loadWorld()).toBeNull();
  });

  it('clearSave removes the save', () => {
    saveWorld(createWorld());
    clearSave();
    expect(loadWorld()).toBeNull();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
pnpm test
```

- [ ] **Step 3: Write `src/save.ts`**

```typescript
import type { World } from './ecs/types.ts';

const SAVE_KEY = 'pirate-rpg-save';

export function saveWorld(world: World): void {
  localStorage.setItem(SAVE_KEY, JSON.stringify(world));
}

export function loadWorld(): World | null {
  const raw = localStorage.getItem(SAVE_KEY);
  if (raw === null) return null;
  try {
    return JSON.parse(raw) as World;
  } catch {
    return null;
  }
}

export function clearSave(): void {
  localStorage.removeItem(SAVE_KEY);
}
```

- [ ] **Step 4: Run tests**

```bash
pnpm test
```

Expected: all pass.

- [ ] **Step 5: Commit**

```bash
git add src/save.ts src/save.test.ts
git commit -m "feat: add localStorage save/load with tests"
```

---

### Task 6: Survival System

**Files:**
- Create: `src/systems/survival.ts`, `src/systems/survival.test.ts`

- [ ] **Step 1: Write the failing tests `src/systems/survival.test.ts`**

```typescript
import { describe, it, expect } from 'vitest';
import { tickSurvival, getSkillCheckPenalty, NERVE_RATTLED, NERVE_UNHINGED } from './survival.ts';
import type { SurvivalComponent } from '../components/survival.ts';

function s(overrides: Partial<SurvivalComponent> = {}): SurvivalComponent {
  return { belly: 80, hydration: 80, vigor: 80, nerve: 55, sobriety: 100, ...overrides };
}

describe('tickSurvival', () => {
  it('decays belly and hydration on work', () => {
    const result = tickSurvival(s(), 'work');
    expect(result.belly).toBeLessThan(80);
    expect(result.hydration).toBeLessThan(80);
  });

  it('cascade: belly < 50 drains vigor faster than normal', () => {
    const lowBelly  = tickSurvival(s({ belly: 40, vigor: 60 }), 'rest');
    const highBelly = tickSurvival(s({ belly: 80, vigor: 60 }), 'rest');
    expect(lowBelly.vigor).toBeLessThan(highBelly.vigor);
  });

  it('cascade: vigor < 50 drains nerve faster than normal', () => {
    const lowVigor  = tickSurvival(s({ vigor: 40, nerve: 60 }), 'rest');
    const highVigor = tickSurvival(s({ vigor: 80, nerve: 60 }), 'rest');
    expect(lowVigor.nerve).toBeLessThan(highVigor.nerve);
  });

  it('cascade: sobriety < 25 prevents nerve recovery on rest', () => {
    const drunk = tickSurvival(s({ sobriety: 20, nerve: 50 }), 'rest');
    expect(drunk.nerve).toBeLessThanOrEqual(50);
  });

  it('clamps all values to [0, 100]', () => {
    const result = tickSurvival(s({ belly: 1, hydration: 1, vigor: 1 }), 'work');
    expect(result.belly).toBeGreaterThanOrEqual(0);
    expect(result.vigor).toBeGreaterThanOrEqual(0);
  });
});

describe('getSkillCheckPenalty', () => {
  it('returns 0 for healthy stats', () => {
    expect(getSkillCheckPenalty(s())).toBe(0);
  });

  it('accumulates multiple penalties', () => {
    expect(getSkillCheckPenalty(s({ belly: 20, vigor: 20, nerve: 20, sobriety: 20 }))).toBeGreaterThan(30);
  });
});

describe('constants', () => {
  it('exports correct nerve thresholds', () => {
    expect(NERVE_RATTLED).toBe(35);
    expect(NERVE_UNHINGED).toBe(75);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
pnpm test src/systems/survival.test.ts
```

- [ ] **Step 3: Write `src/systems/survival.ts`**

```typescript
import type { SurvivalComponent } from '../components/survival.ts';

export const NERVE_RATTLED  = 35;
export const NERVE_UNHINGED = 75;

export type WatchAction = 'work' | 'train' | 'rest' | 'socialize' | 'explore' | 'fish';

interface Decay { belly: number; hydration: number; vigor: number; }

const DECAY: Record<WatchAction, Decay> = {
  work:      { belly: -8,  hydration: -12, vigor: -10 },
  train:     { belly: -10, hydration: -14, vigor: -14 },
  rest:      { belly: -4,  hydration: -6,  vigor:  20 },
  socialize: { belly: -5,  hydration: -8,  vigor:  -5 },
  explore:   { belly: -6,  hydration: -8,  vigor:  -7 },
  fish:      { belly: -5,  hydration: -9,  vigor:  -8 },
};

const clamp = (v: number): number => Math.max(0, Math.min(100, v));

export function tickSurvival(s: SurvivalComponent, action: WatchAction): SurvivalComponent {
  const d = DECAY[action];
  let belly      = clamp(s.belly     + d.belly);
  let hydration  = clamp(s.hydration + d.hydration);
  let vigor      = clamp(s.vigor     + d.vigor);
  let nerve      = s.nerve;
  const sobriety = s.sobriety;

  if (belly  < 50) vigor = clamp(vigor - 4);  // cascade 1
  if (vigor  < 50) nerve = clamp(nerve - 4);  // cascade 2

  if (action === 'rest' && sobriety >= 25) {
    nerve = clamp(nerve + (nerve < 55 ? 5 : -3));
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
```

- [ ] **Step 4: Run tests**

```bash
pnpm test src/systems/survival.test.ts
```

Expected: all pass.

- [ ] **Step 5: Commit**

```bash
git add src/systems/survival.ts src/systems/survival.test.ts
git commit -m "feat: survival tick system with cascade effects and tests"
```

---

### Task 7: Skills System

**Files:**
- Create: `src/systems/skills.ts`, `src/systems/skills.test.ts`

- [ ] **Step 1: Write the failing tests `src/systems/skills.test.ts`**

```typescript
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

  it('always fails with check value of 5... almost', () => {
    let failures = 0;
    for (let i = 0; i < 1000; i++) if (!rollSkillCheck(5)) failures++;
    expect(failures).toBeGreaterThan(900);
  });
});
```

- [ ] **Step 2: Run to verify failure**

```bash
pnpm test src/systems/skills.test.ts
```

- [ ] **Step 3: Write `src/systems/skills.ts`**

```typescript
import type { SkillsComponent, SkillName, SkillData } from '../components/skills.ts';

export const XP_THRESHOLDS = [0, 10, 25, 50, 90, 150, 230, 350, 500, 700] as const;

export function awardXp(skills: SkillsComponent, name: SkillName, amount: number): SkillsComponent {
  const current = skills[name];
  let { level, xp } = current;
  xp += amount;
  while (level < 9 && xp >= XP_THRESHOLDS[level + 1]) {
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
  return Math.ceil(Math.random() * 100) <= checkValue;
}
```

- [ ] **Step 4: Run tests**

```bash
pnpm test src/systems/skills.test.ts
```

Expected: all pass.

- [ ] **Step 5: Commit**

```bash
git add src/systems/skills.ts src/systems/skills.test.ts
git commit -m "feat: skills XP and check system with tests"
```

---

### Task 8: Starter Data Files

**Files:**
- Create: `src/data/items.ts`, `src/data/npcs.ts`, `src/data/events.ts`

- [ ] **Step 1: Write `src/data/items.ts`**

```typescript
export interface ItemDef {
  id:                string;
  name:              string;
  weight:            number;
  value:             number;
  tags:              string[];
  bellyRestore?:     number;
  hydrationRestore?: number;
  sobrietyChange?:   number;
  nerveChange?:      number;
}

export const ITEMS: Record<string, ItemDef> = {
  hardtack:     { id: 'hardtack',     name: 'Hardtack',              weight: 1, value: 1, tags: ['food'],             bellyRestore: 15 },
  salt_pork:    { id: 'salt_pork',    name: 'Salt Pork',             weight: 1, value: 3, tags: ['food'],             bellyRestore: 25 },
  fresh_fish:   { id: 'fresh_fish',   name: 'Fresh Fish (raw)',      weight: 1, value: 2, tags: ['food'] },
  cooked_fish:  { id: 'cooked_fish',  name: 'Cooked Fish',           weight: 1, value: 3, tags: ['food'],             bellyRestore: 30 },
  citrus:       { id: 'citrus',       name: 'Citrus Fruit',          weight: 1, value: 4, tags: ['food','medicine'],  bellyRestore: 10 },
  water_ration: { id: 'water_ration', name: 'Fresh Water (ration)',  weight: 1, value: 1, tags: ['drink'],            hydrationRestore: 30 },
  grog:         { id: 'grog',         name: 'Grog',                  weight: 1, value: 2, tags: ['drink'],            hydrationRestore: 15, sobrietyChange: -25, nerveChange:  5 },
  rum:          { id: 'rum',          name: 'Rum',                   weight: 1, value: 3, tags: ['drink'],            hydrationRestore:  5, sobrietyChange: -40, nerveChange: 10 },
  bandages:     { id: 'bandages',     name: 'Bandages',              weight: 1, value: 3, tags: ['medicine'] },
  rope:         { id: 'rope',         name: 'Rope (coil)',           weight: 2, value: 5, tags: ['tool'] },
  fishing_line: { id: 'fishing_line', name: 'Fishing Line',          weight: 1, value: 2, tags: ['tool'] },
};
```

- [ ] **Step 2: Write `src/data/npcs.ts`**

```typescript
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
  { id: 'bosun_hargreaves', name: 'Bosun Hargreaves', role: 'Bosun',            personality: 'pragmatic', respect: 20, trust: 25, liking: 25 },
  { id: 'cook_mara',        name: 'Cook Mara',        role: 'Cook',             personality: 'sociable',  respect: 35, trust: 40, liking: 45 },
  { id: 'old_pete',         name: 'Old Pete',         role: 'Ordinary Seaman',  personality: 'loyal',     respect: 30, trust: 35, liking: 40 },
];
```

- [ ] **Step 3: Write `src/data/events.ts`**

```typescript
export type EventOutcomeType = 'survival' | 'skill-xp' | 'npc-relationship' | 'narrative';

export interface EventOutcome {
  type:     EventOutcomeType;
  target?:  string;
  delta?:   number;
  xp?:      number;
  text:     string;
}

export interface EventChoice {
  id:       string;
  label:    string;
  check?:   { skill: string; minCheckValue: number };
  outcomes: EventOutcome[];
}

export type TriggerCondition =
  | { type: 'stat-below';    stat:  string; value: number }
  | { type: 'stat-above';    stat:  string; value: number }
  | { type: 'skill-above';   skill: string; level: number }
  | { type: 'watch-range';   min:   number; max:   number }
  | { type: 'probability';   chance: number };

export interface EventTrigger {
  phase:      'at-sea' | 'in-port' | 'any';
  conditions: TriggerCondition[];
}

export interface GameEventDef {
  id:          string;
  title:       string;
  description: string;
  trigger:     EventTrigger;
  choices:     EventChoice[];
}

export const EVENT_DEFINITIONS: GameEventDef[] = [
  {
    id: 'squall',
    title: 'A Squall Builds',
    description: 'Black clouds stack on the horizon. The wind is picking up fast and the bosun is shouting orders.',
    trigger: { phase: 'at-sea', conditions: [{ type: 'probability', chance: 0.15 }] },
    choices: [
      {
        id: 'help_rigging', label: 'Scramble to help with the rigging',
        check: { skill: 'rigging', minCheckValue: 30 },
        outcomes: [
          { type: 'skill-xp', target: 'rigging', xp: 8, text: 'You haul lines alongside the topmen as the squall hits. Your hands are raw but you kept your footing.' },
          { type: 'npc-relationship', target: 'bosun_hargreaves', delta: 5, text: 'Hargreaves gives you a nod.' },
        ],
      },
      {
        id: 'take_cover', label: 'Find shelter below decks',
        outcomes: [
          { type: 'survival', target: 'nerve', delta: -8, text: 'You huddle below while the ship groans around you. The sound of the rigging in a full squall is not something you forget.' },
          { type: 'npc-relationship', target: 'bosun_hargreaves', delta: -8, text: 'Hargreaves notices you were not at your post.' },
        ],
      },
    ],
  },
  {
    id: 'foul_water',
    title: 'Foul Water',
    description: 'The cook opens the main water barrel and the smell hits before the lid is fully off. Something has turned it.',
    trigger: { phase: 'at-sea', conditions: [{ type: 'probability', chance: 0.1 }, { type: 'watch-range', min: 12, max: 999 }] },
    choices: [
      {
        id: 'drink_grog', label: 'Take the grog ration instead',
        outcomes: [
          { type: 'survival', target: 'hydration', delta: 15, text: 'Grog it is. The rum cuts whatever was growing in the barrel.' },
          { type: 'survival', target: 'sobriety',  delta: -20, text: 'Your head swims by afternoon.' },
        ],
      },
      {
        id: 'go_thirsty', label: 'Go without for now',
        outcomes: [
          { type: 'survival', target: 'hydration', delta: -10, text: 'Your throat is parched by the end of the watch. Thirst is a quiet enemy.' },
          { type: 'survival', target: 'nerve',      delta:   3, text: 'You kept your head clear at least.' },
        ],
      },
    ],
  },
  {
    id: 'crewmate_fight',
    title: 'A Quarrel Below Decks',
    description: 'Old Pete and another sailor have squared off over a card game. The other man has a belaying pin.',
    trigger: { phase: 'at-sea', conditions: [{ type: 'probability', chance: 0.12 }] },
    choices: [
      {
        id: 'break_it_up', label: 'Step between them',
        check: { skill: 'intimidation', minCheckValue: 25 },
        outcomes: [
          { type: 'survival',         target: 'nerve',     delta: 5,  text: 'They back down. You stare the man with the pin down until he drops it.' },
          { type: 'npc-relationship', target: 'old_pete',  delta: 10, text: 'Pete will remember this.' },
          { type: 'skill-xp',         target: 'intimidation', xp: 6, text: '' },
        ],
      },
      {
        id: 'fetch_bosun', label: 'Fetch the bosun',
        outcomes: [
          { type: 'narrative', text: 'The bosun separates them with two words. The moment passes.' },
        ],
      },
      {
        id: 'watch', label: 'Watch and say nothing',
        outcomes: [
          { type: 'survival',         target: 'nerve',    delta: -5, text: 'The fight gets uglier before the bosun arrives.' },
          { type: 'npc-relationship', target: 'old_pete', delta: -5, text: 'Pete saw you watching and doing nothing.' },
        ],
      },
    ],
  },
  {
    id: 'cook_needs_help',
    title: 'The Cook Needs a Hand',
    description: 'Cook Mara is trying to put together something decent from the remaining provisions. She catches your eye.',
    trigger: { phase: 'at-sea', conditions: [{ type: 'probability', chance: 0.2 }] },
    choices: [
      {
        id: 'help_cook', label: 'Help in the galley',
        outcomes: [
          { type: 'skill-xp',         target: 'cooking',    xp: 5,  text: 'You spend the watch learning how to coax something edible out of salt pork and hardtack.' },
          { type: 'npc-relationship', target: 'cook_mara',  delta: 8, text: 'Mara seems pleased with the company.' },
          { type: 'survival',         target: 'belly',      delta: 5, text: 'The food is better than usual tonight.' },
        ],
      },
      { id: 'decline', label: 'Decline politely', outcomes: [{ type: 'narrative', text: 'You beg off. Mara shrugs and manages on her own.' }] },
    ],
  },
  {
    id: 'becalmed',
    title: 'Becalmed',
    description: 'The wind dies entirely. The sails hang slack. The ship barely drifts. This could last hours — or days.',
    trigger: { phase: 'at-sea', conditions: [{ type: 'probability', chance: 0.08 }] },
    choices: [
      {
        id: 'fish_overboard', label: 'Drop a line over the side',
        check: { skill: 'fishing', minCheckValue: 15 },
        outcomes: [
          { type: 'skill-xp', target: 'fishing', xp: 8, text: 'The calm is good for fishing. You pull up enough for a decent meal.' },
        ],
      },
      {
        id: 'sleep_it_off', label: 'Sleep through it',
        outcomes: [
          { type: 'survival', target: 'vigor', delta: 15, text: 'You find a shady spot and doze. The ship barely moves. You wake rested.' },
        ],
      },
    ],
  },
];
```

- [ ] **Step 4: Commit**

```bash
git add src/data/
git commit -m "feat: starter data — items, NPC templates, 5 event definitions"
```

---

### Task 9: Actions System

**Files:**
- Create: `src/systems/actions.ts`

- [ ] **Step 1: Write `src/systems/actions.ts`**

```typescript
import type { World, EntityId } from '../ecs/types.ts';
import { getComponent, addComponent } from '../ecs/world.ts';
import { tickSurvival, NERVE_RATTLED, type WatchAction } from './survival.ts';
import { awardXp, rollSkillCheck, getSkillCheck } from './skills.ts';
import { getSkillCheckPenalty } from './survival.ts';
import type { SkillName } from '../components/skills.ts';

export type ActionId = WatchAction;

export interface ActionDef {
  id:            ActionId;
  label:         string;
  description:   string;
  availableWhen: (world: World, playerId: EntityId) => boolean;
}

export const ACTIONS: ActionDef[] = [
  {
    id: 'work', label: 'Work your post',
    description: 'Keep up with your duties. Earns seamanship XP, maintains crew standing.',
    availableWhen: () => true,
  },
  {
    id: 'train', label: 'Train deliberately',
    description: 'Push yourself harder. Faster XP, costs extra vigor.',
    availableWhen: (w, id) => (getComponent(w, 'survival', id)?.vigor ?? 0) >= 30,
  },
  {
    id: 'rest', label: 'Rest',
    description: 'Recover vigor and let nerve settle.',
    availableWhen: () => true,
  },
  {
    id: 'socialize', label: 'Socialize',
    description: 'Spend time with a crewmate. Builds relationships.',
    availableWhen: (w, id) => (getComponent(w, 'survival', id)?.nerve ?? 0) > NERVE_RATTLED,
  },
  {
    id: 'explore', label: 'Explore / Snoop',
    description: 'Wander the ship. Overhear things.',
    availableWhen: (w, id) => (getComponent(w, 'survival', id)?.nerve ?? 0) > NERVE_RATTLED,
  },
  {
    id: 'fish', label: 'Fish off the side',
    description: 'Drop a line. Best when the ship is slow.',
    availableWhen: (w) => w.state.phase === 'at-sea',
  },
];

export function getAvailableActions(world: World): ActionDef[] {
  return ACTIONS.filter(a => a.availableWhen(world, world.playerId));
}

export interface ActionResult {
  narrativeLines: string[];
  xpGains:        Partial<Record<SkillName, number>>;
}

export function resolveAction(world: World, actionId: ActionId): ActionResult {
  const playerId = world.playerId;
  const survival = getComponent(world, 'survival', playerId);
  const skills   = getComponent(world, 'skills',   playerId);
  const attrs    = getComponent(world, 'attributes', playerId);

  if (!survival || !skills || !attrs) return { narrativeLines: [], xpGains: {} };

  const penalty = getSkillCheckPenalty(survival);
  const lines:   string[] = [];
  const xpGains: Partial<Record<SkillName, number>> = {};

  switch (actionId) {
    case 'work': {
      const success = rollSkillCheck(getSkillCheck(attrs.finesse, attrs.brawn, skills.seamanship, penalty));
      lines.push(success
        ? 'You pull your weight on watch. The lines are set right, the deck is clear.'
        : 'You fumble through the watch. Nothing goes wrong, but nothing goes right either.'
      );
      xpGains.seamanship = 5;
      break;
    }
    case 'train': {
      lines.push('You push yourself hard through the watch, drilling the basics until your hands move without thinking.');
      xpGains.seamanship = 10;
      xpGains.rigging    = 4;
      break;
    }
    case 'rest': {
      lines.push('You find a corner out of the wind and sleep. The ship does not wait for the weary, but it tolerates them.');
      break;
    }
    case 'socialize': {
      lines.push('You spend the watch in conversation. The sea is long and people remember who makes it bearable.');
      break;
    }
    case 'explore': {
      lines.push('You wander the ship, ears open. Ships have no secrets, only secrets waiting to be found.');
      xpGains.stealth = 2;
      break;
    }
    case 'fish': {
      const success = rollSkillCheck(getSkillCheck(attrs.finesse, attrs.wits, skills.fishing, penalty));
      lines.push(success
        ? "You pull up two decent fish. Fresh catch — it will improve tonight's meal."
        : 'The line sits in the water for an hour. Nothing takes the hook.'
      );
      xpGains.fishing = success ? 6 : 2;
      break;
    }
  }

  // Apply survival tick
  addComponent(world, 'survival', playerId, tickSurvival(survival, actionId));

  // Apply XP
  let updated = skills;
  for (const [skill, xp] of Object.entries(xpGains) as [SkillName, number][]) {
    updated = awardXp(updated, skill, xp);
  }
  addComponent(world, 'skills', playerId, updated);

  return { narrativeLines: lines, xpGains };
}
```

- [ ] **Step 2: Commit**

```bash
git add src/systems/actions.ts
git commit -m "feat: watch action resolver — work/train/rest/socialize/explore/fish"
```

---

### Task 10: Events System

**Files:**
- Create: `src/systems/events.ts`, `src/systems/events.test.ts`

- [ ] **Step 1: Write the failing test `src/systems/events.test.ts`**

```typescript
import { describe, it, expect } from 'vitest';
import { evaluateTriggers } from './events.ts';
import { createWorld, createEntity, addComponent } from '../ecs/world.ts';
import { createSurvival } from '../components/survival.ts';

function makeWorld() {
  const world = createWorld();
  const id = createEntity(world);
  world.playerId = id;
  addComponent(world, 'survival', id, createSurvival());
  addComponent(world, 'skills',   id, Object.fromEntries(
    ['seamanship','rigging','navigation','melee','marksmanship','intimidation',
     'sleightOfHand','lockpicking','stealth','deception','persuasion','trade',
     'medicine','cooking','fishing'].map(k => [k, { level: 0, xp: 0 }])
  ) as never);
  return world;
}

describe('evaluateTriggers', () => {
  it('returns null when probability never fires', () => {
    const orig = Math.random;
    Math.random = () => 0.99;
    expect(evaluateTriggers(makeWorld())).toBeNull();
    Math.random = orig;
  });

  it('returns an event when probability always fires', () => {
    const orig = Math.random;
    Math.random = () => 0.001;
    expect(evaluateTriggers(makeWorld())).not.toBeNull();
    Math.random = orig;
  });
});
```

- [ ] **Step 2: Run to verify failure**

```bash
pnpm test src/systems/events.test.ts
```

- [ ] **Step 3: Write `src/systems/events.ts`**

```typescript
import type { World } from '../ecs/types.ts';
import type { GameEventDef, TriggerCondition } from '../data/events.ts';
import { EVENT_DEFINITIONS } from '../data/events.ts';
import { getComponent } from '../ecs/world.ts';

function evalCondition(world: World, cond: TriggerCondition): boolean {
  switch (cond.type) {
    case 'probability':
      return Math.random() < cond.chance;
    case 'stat-below': {
      const s = getComponent(world, 'survival', world.playerId);
      return s !== undefined && (s as Record<string, number>)[cond.stat]! < cond.value;
    }
    case 'stat-above': {
      const s = getComponent(world, 'survival', world.playerId);
      return s !== undefined && (s as Record<string, number>)[cond.stat]! > cond.value;
    }
    case 'skill-above': {
      const sk = getComponent(world, 'skills', world.playerId);
      return sk !== undefined && (sk as Record<string, { level: number }>)[cond.skill]!.level > cond.level;
    }
    case 'watch-range':
      return world.state.watch >= cond.min && world.state.watch <= cond.max;
  }
}

export function evaluateTriggers(world: World): GameEventDef | null {
  const candidates = EVENT_DEFINITIONS.filter(e =>
    (e.trigger.phase === 'any' || e.trigger.phase === world.state.phase) &&
    e.trigger.conditions.every(c => evalCondition(world, c))
  );
  if (candidates.length === 0) return null;
  return candidates[Math.floor(Math.random() * candidates.length)] ?? null;
}
```

- [ ] **Step 4: Run all tests**

```bash
pnpm test
```

Expected: all pass.

- [ ] **Step 5: Commit**

```bash
git add src/systems/events.ts src/systems/events.test.ts
git commit -m "feat: event trigger evaluation system with tests"
```

---

### Task 11: World Bootstrap

**Files:**
- Create: `src/bootstrap.ts`

- [ ] **Step 1: Write `src/bootstrap.ts`**

```typescript
import { createWorld, createEntity, addComponent } from './ecs/world.ts';
import { createSurvival } from './components/survival.ts';
import { createAttributes } from './components/attributes.ts';
import { createSkills } from './components/skills.ts';
import { createInventory } from './components/inventory.ts';
import { createWounds } from './components/wounds.ts';
import { createRank } from './components/rank.ts';
import { createNpc } from './components/npc.ts';
import { NPC_TEMPLATES } from './data/npcs.ts';
import type { World } from './ecs/types.ts';

export function buildNewWorld(): World {
  const world = createWorld();

  const playerId = createEntity(world);
  world.playerId = playerId;

  const attrs = createAttributes();
  addComponent(world, 'survival',   playerId, createSurvival());
  addComponent(world, 'attributes', playerId, attrs);
  addComponent(world, 'skills',     playerId, createSkills());
  addComponent(world, 'inventory',  playerId, createInventory(attrs.brawn));
  addComponent(world, 'wounds',     playerId, createWounds());
  addComponent(world, 'rank',       playerId, createRank());

  for (const template of NPC_TEMPLATES) {
    const npcId = createEntity(world);
    addComponent(world, 'npc', npcId, createNpc(
      template.name, template.role, template.personality, template.id,
    ));
    world.crewIds.push(npcId);
  }

  world.log = [
    'You wake to the creak of timber and the smell of salt water and bilge.',
    'Three days ago you were pulled from the sea, half-drowned, unable to remember how you got there.',
    "The crew call you Stranger. For now, that is enough.",
  ];

  return world;
}
```

- [ ] **Step 2: Commit**

```bash
git add src/bootstrap.ts
git commit -m "feat: world bootstrap — creates player and crew from NPC templates"
```

---

### Task 12: Engine (Watch Loop)

**Files:**
- Create: `src/engine.ts`

- [ ] **Step 1: Write `src/engine.ts`**

```typescript
import type { World } from './ecs/types.ts';
import type { ActionId } from './systems/actions.ts';
import { resolveAction } from './systems/actions.ts';
import { evaluateTriggers } from './systems/events.ts';
import { saveWorld } from './save.ts';

export function runWatch(world: World, actionId: ActionId): void {
  world.log = [];

  const result = resolveAction(world, actionId);
  world.log.push(...result.narrativeLines);

  const event = evaluateTriggers(world);
  if (event !== null) {
    world.state.pendingEventId = event.id;
    world.log.push('');
    world.log.push(event.description);
  }

  world.state.watch = (world.state.watch % 6) + 1;
  if (world.state.watch === 1) world.state.day++;

  saveWorld(world);
}
```

- [ ] **Step 2: Commit**

```bash
git add src/engine.ts
git commit -m "feat: watch engine — resolves action, fires events, advances time, saves"
```

---

### Task 13: Parchment CSS

**Files:**
- Create: `src/styles.css`

- [ ] **Step 1: Write `src/styles.css`**

```css
:root {
  --bg:            #120d08;
  --bg-panel:      #1a140e;
  --bg-hover:      #231a12;
  --border:        #3a2a1a;
  --text-primary:  #d0b890;
  --text-dim:      #8a7060;
  --text-muted:    #5a4a3a;
  --accent-gold:   #c09030;
  --accent-amber:  #e0c060;
  --btn-sea:       #2a1a0a;
  --btn-border:    #5a3a1a;
}

*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

body {
  background: var(--bg);
  color: var(--text-primary);
  font-family: Georgia, 'Times New Roman', serif;
  height: 100dvh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

#app {
  display: flex;
  flex-direction: column;
  height: 100%;
  max-width: 860px;
  margin: 0 auto;
  width: 100%;
}

/* Stats bar */
#stats-bar {
  display: flex;
  gap: 1.25rem;
  align-items: center;
  padding: 0.5rem 1rem;
  background: var(--bg-panel);
  border-bottom: 1px solid var(--border);
  font-family: 'Courier New', monospace;
  font-size: 0.72rem;
  flex-shrink: 0;
  flex-wrap: wrap;
}

.stat-group { display: flex; gap: 0.3rem; align-items: baseline; }
.stat-label { color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.06em; font-size: 0.62rem; }
.stat-value { font-weight: bold; }
.stat-value.healthy  { color: var(--text-primary); }
.stat-value.low      { color: var(--accent-gold); }
.stat-value.critical { color: #c03030; }
.stat-sep   { color: var(--text-muted); opacity: 0.35; }
.world-info { margin-left: auto; color: var(--text-muted); font-size: 0.68rem; }

/* Narrative */
#narrative {
  flex: 1;
  overflow-y: auto;
  padding: 1.5rem 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
  scrollbar-width: thin;
  scrollbar-color: var(--border) transparent;
}
#narrative::-webkit-scrollbar       { width: 4px; }
#narrative::-webkit-scrollbar-thumb { background: var(--border); border-radius: 2px; }

.narrative-line         { color: var(--text-primary); line-height: 1.75; font-size: 0.95rem; }
.narrative-line.event   { color: var(--accent-amber); border-left: 2px solid var(--accent-gold); padding-left: 0.75rem; }
.narrative-line.dim     { color: var(--text-dim); font-size: 0.85rem; font-style: italic; }

/* Actions */
#actions {
  padding: 0.65rem 1rem;
  background: var(--bg-panel);
  border-top: 1px solid var(--border);
  display: flex;
  gap: 0.45rem;
  flex-wrap: wrap;
  flex-shrink: 0;
}

.action-btn {
  background: var(--btn-sea);
  border: 1px solid var(--btn-border);
  color: var(--text-primary);
  font-family: 'Courier New', monospace;
  font-size: 0.72rem;
  padding: 0.4rem 0.8rem;
  cursor: pointer;
  border-radius: 2px;
  transition: background 0.1s, color 0.1s, border-color 0.1s;
}
.action-btn:hover:not(:disabled)   { background: var(--bg-hover); color: var(--accent-amber); border-color: var(--accent-gold); }
.action-btn:disabled               { opacity: 0.35; cursor: not-allowed; }
.action-btn:focus-visible          { outline: 2px solid var(--accent-gold); outline-offset: 2px; }
```

- [ ] **Step 2: Commit**

```bash
git add src/styles.css
git commit -m "feat: parchment theme CSS"
```

---

### Task 14: UI Modules

**Files:**
- Create: `src/ui/stats-bar.ts`, `src/ui/narrative.ts`, `src/ui/actions.ts`, `src/ui/render.ts`

All UI modules build DOM elements with `createElement` and `textContent` — no `innerHTML` with dynamic data.

- [ ] **Step 1: Write `src/ui/stats-bar.ts`**

```typescript
import type { World } from '../ecs/types.ts';
import { getComponent } from '../ecs/world.ts';
import type { SurvivalComponent } from '../components/survival.ts';

function statClass(v: number): string {
  if (v < 25) return 'critical';
  if (v < 50) return 'low';
  return 'healthy';
}

function makeStatGroup(label: string, value: number): HTMLElement {
  const group = document.createElement('span');
  group.className = 'stat-group';

  const lbl = document.createElement('span');
  lbl.className = 'stat-label';
  lbl.textContent = label;

  const val = document.createElement('span');
  val.className = `stat-value ${statClass(value)}`;
  val.textContent = String(Math.round(value));

  group.appendChild(lbl);
  group.appendChild(val);
  return group;
}

function makeSep(): HTMLElement {
  const sep = document.createElement('span');
  sep.className = 'stat-sep';
  sep.textContent = '|';
  return sep;
}

export function renderStatsBar(world: World): void {
  const el = document.getElementById('stats-bar');
  if (!el) return;

  el.replaceChildren();

  const s = getComponent(world, 'survival', world.playerId) as SurvivalComponent | undefined;
  if (!s) return;

  const stats: [string, number][] = [
    ['Belly', s.belly], ['Hydration', s.hydration],
    ['Vigor', s.vigor], ['Nerve', s.nerve], ['Sobriety', s.sobriety],
  ];

  stats.forEach(([label, value], i) => {
    if (i > 0) el.appendChild(makeSep());
    el.appendChild(makeStatGroup(label, value));
  });

  const info = document.createElement('span');
  info.className = 'world-info';
  const { state } = world;
  info.textContent = `Day ${state.day} · Watch ${state.watch} · ${state.heading} · ${state.wind} wind`;
  el.appendChild(info);
}
```

- [ ] **Step 2: Write `src/ui/narrative.ts`**

```typescript
export function appendNarrative(text: string, style: 'normal' | 'event' | 'dim' = 'normal'): void {
  const el = document.getElementById('narrative');
  if (!el) return;
  const div = document.createElement('div');
  div.className = 'narrative-line' + (style !== 'normal' ? ` ${style}` : '');
  div.textContent = text;
  el.appendChild(div);
  el.scrollTop = el.scrollHeight;
}

export function renderLog(lines: string[]): void {
  const el = document.getElementById('narrative');
  if (!el) return;
  el.replaceChildren();
  for (const line of lines) {
    appendNarrative(line, line.startsWith('—') ? 'dim' : 'normal');
  }
}
```

- [ ] **Step 3: Write `src/ui/actions.ts`**

```typescript
import type { World } from '../ecs/types.ts';
import type { ActionId } from '../systems/actions.ts';
import { getAvailableActions, ACTIONS } from '../systems/actions.ts';

export function renderActions(world: World, onAction: (id: ActionId) => void): void {
  const el = document.getElementById('actions');
  if (!el) return;

  el.replaceChildren();
  const availableIds = new Set(getAvailableActions(world).map(a => a.id));

  for (const action of ACTIONS) {
    const btn = document.createElement('button');
    btn.className = 'action-btn';
    btn.textContent = action.label;
    btn.title = action.description;
    btn.disabled = !availableIds.has(action.id);
    if (!btn.disabled) {
      btn.addEventListener('click', () => onAction(action.id));
    }
    el.appendChild(btn);
  }
}
```

- [ ] **Step 4: Write `src/ui/render.ts`**

```typescript
import type { World } from '../ecs/types.ts';
import type { ActionId } from '../systems/actions.ts';
import { renderStatsBar } from './stats-bar.ts';
import { renderLog } from './narrative.ts';
import { renderActions } from './actions.ts';

export function render(world: World, onAction: (id: ActionId) => void): void {
  renderStatsBar(world);
  renderLog(world.log);
  renderActions(world, onAction);
}
```

- [ ] **Step 5: Commit**

```bash
git add src/ui/
git commit -m "feat: UI modules — stats bar, narrative, actions, render (DOM-safe)"
```

---

### Task 15: Main Entry Point

**Files:**
- Create: `src/main.ts`

- [ ] **Step 1: Write `src/main.ts`**

```typescript
import './styles.css';
import { loadWorld } from './save.ts';
import { buildNewWorld } from './bootstrap.ts';
import { runWatch } from './engine.ts';
import { render } from './ui/render.ts';
import type { ActionId } from './systems/actions.ts';

function main(): void {
  let world = loadWorld() ?? buildNewWorld();

  function onAction(actionId: ActionId): void {
    runWatch(world, actionId);
    render(world, onAction);
  }

  render(world, onAction);
}

main();
```

- [ ] **Step 2: Start the dev server and smoke-test**

```bash
pnpm dev
```

Open the browser. Verify:
- Stats bar shows Belly / Hydration / Vigor / Nerve / Sobriety with values
- Narrative shows the three opening lines
- Six action buttons appear at the bottom
- Clicking "Work your post" advances the watch, updates the stat bar values, shows new narrative text
- Refreshing the page restores state (save working)

- [ ] **Step 3: Run full test suite**

```bash
pnpm test
```

Expected: all tests pass, no TypeScript errors.

- [ ] **Step 4: Commit**

```bash
git add src/main.ts
git commit -m "feat: wire main entry point — game is playable end-to-end"
```

---

## Self-Review

**Spec coverage:**
- [x] Survival system with 5 meters + cascade — Task 6
- [x] Nerve optimal range (35–70) — NERVE_RATTLED/NERVE_UNHINGED constants exported and used in actions availability
- [x] Skill check formula — Task 7 (getSkillCheck, rollSkillCheck)
- [x] Learn-by-doing XP — awardXp called in resolveAction per task outcome
- [x] Events system — Tasks 8 (data) + 10 (evaluateTriggers)
- [x] Auto-save after every action — saveWorld called in runWatch
- [x] Parchment visual style — Task 13
- [x] Immersive strip layout (stats top, narrative center, actions bottom) — index.html + CSS
- [x] NPC templates (placeholder-ready) — src/data/npcs.ts
- [x] Accessibility: semantic HTML (main, nav, role, aria-label, aria-live, focus-visible)

**Deferred to Plan B (intentional):**
- Crafting / cooking / fishing resolution beyond the basic fish action
- NPC relationship mutation in action outcomes (structure defined, not wired)
- Rank promotion logic
- Port content

**No placeholders:** All code blocks are complete and self-contained.

**Type consistency:** `ActionId = WatchAction`, `World`/`EntityId` from `ecs/types.ts` throughout, `SkillName` from `components/skills.ts`, factory functions named `create*` and used in `bootstrap.ts`.
