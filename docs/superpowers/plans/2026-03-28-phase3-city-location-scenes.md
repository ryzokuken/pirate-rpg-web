# Phase 3: City & Location Scenes — Implementation Plan ✅ COMPLETE (2026-03-29)

> All tasks verified complete. 64 tests passing. UI overhaul + Preact migration confirmed.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the City/Port scene and Location Interior scene with the data layer they require — port definitions, location definitions with actions, and a discovery state component.

**Architecture:** Two new scenes (City, Location) render from existing `SceneView` discriminants already defined in `state.ts`. A new `DiscoveryComponent` tracks per-location knowledge state (unknown/hinted/known) in the ECS. Port and location definitions live in `src/data/` as static data. Location actions resolve through a new `resolveLocationAction()` system function that mirrors the existing `resolveAction()` pattern. Scene transitions between city/location are pure signal updates; only location actions that mutate `World` go through the engine tick cycle.

**Tech Stack:** Preact 10 + @preact/signals, TypeScript (strict), Vitest, existing ECS architecture.

---

## File Map

### New files
- `src/data/ports.ts` — port definitions (locations per port, descriptions)
- `src/data/locations.ts` — location definitions with actions, skill checks, effects
- `src/components/discovery.ts` — `DiscoveryComponent` type + factory
- `src/components/discovery.test.ts` — unit tests for discovery component
- `src/systems/location-actions.ts` — `resolveLocationAction()` system function
- `src/systems/location-actions.test.ts` — unit tests for location action resolution
- `src/ui/scenes/City.tsx` — city/port scene component
- `src/ui/scenes/Location.tsx` — location interior scene component

### Modified files
- `src/ecs/types.ts` — add `discovery` to `Components` interface
- `src/bootstrap.ts` — initialize discovery component for player
- `src/engine.ts` — add `runLocationAction()` and `departPort()`
- `src/main.tsx` — add `onLocationAction` and `onDepart` callbacks, pass to App
- `src/ui/App.tsx` — wire City and Location into `renderScene()`, pass callbacks
- `src/ui/state.ts` — add `enterLocation()` and `returnToCity()` transition helpers
- `src/styles.css` — add city and location scene styles

---

## Task 1: Port Definitions

**Files:**
- Create: `src/data/ports.ts`

- [ ] **Step 1: Create port data file with Nassau definition**

```typescript
// src/data/ports.ts
export interface PortDef {
  id: string;
  name: string;
  description: string;
  faction: string;
  locationIds: string[];
}

export const PORTS: Record<string, PortDef> = {
  nassau: {
    id: 'nassau',
    name: 'Nassau',
    description:
      'A lawless harbour town on New Providence island. '
      + 'The governor is either bought or absent — pirates '
      + 'walk the streets openly.',
    faction: 'pirate',
    locationIds: ['docks', 'tavern', 'market', 'shipyard', 'governors_mansion'],
  },
};
```

- [ ] **Step 2: Verify no type errors**

Run: `pnpm exec tsc --noEmit`
Expected: clean

- [ ] **Step 3: Commit**

```bash
git add src/data/ports.ts
git commit -m "feat(data): add port definitions with Nassau"
```

---

## Task 2: Location Definitions

**Files:**
- Create: `src/data/locations.ts`

- [ ] **Step 1: Define location types and Nassau locations**

```typescript
// src/data/locations.ts
import type { SkillName } from '../components/skills.ts';

export type DiscoveryState = 'unknown' | 'hinted' | 'known';

export interface LocationEffect {
  type: 'narrative' | 'xp' | 'survival';
  text: string;
  skill?: SkillName;
  amount?: number;
  stat?: string;
  delta?: number;
}

export interface LocationActionDef {
  id: string;
  label: string;
  description: string;
  skillCheck?: { skill: SkillName; difficulty: number };
  effects: LocationEffect[];
  discoveryReveals?: string[];
}

export interface LocationDef {
  id: string;
  name: string;
  icon: string;
  description: string;
  npcsPresent?: string[];
  actions: LocationActionDef[];
}

export const LOCATIONS: Record<string, LocationDef> = {
  docks: {
    id: 'docks',
    name: 'The Docks',
    icon: '\u2693',
    description:
      'Salt-crusted pilings and coiled rope. Ships of every '
      + 'size creak against the wharf. Dockhands haul cargo '
      + 'under a blistering sun.',
    actions: [
      {
        id: 'dock_resupply',
        label: 'Buy fresh water',
        description: 'Refill your water stores from the dockside cistern',
        effects: [
          {
            type: 'survival', stat: 'hydration',
            delta: 20, text: 'You fill your waterskin. Clean water — a luxury.',
          },
        ],
      },
      {
        id: 'dock_eavesdrop',
        label: 'Eavesdrop on the stevedores',
        description: 'Tests Stealth — might learn something useful',
        skillCheck: { skill: 'stealth', difficulty: 25 },
        effects: [
          {
            type: 'xp', skill: 'stealth',
            amount: 5, text: 'You linger near the cargo stacks, ears sharp.',
          },
        ],
        discoveryReveals: ['shipyard'],
      },
    ],
  },
  tavern: {
    id: 'tavern',
    name: 'The Rusty Anchor',
    icon: '\uD83C\uDF7A',
    description:
      'Smoke, spilled rum, and the low hum of dangerous men '
      + 'pretending to be at ease. A fiddler plays something '
      + 'mournful in the corner.',
    npcsPresent: ['old_pete'],
    actions: [
      {
        id: 'tavern_drink',
        label: 'Buy a drink',
        description: 'Rum is cheap here. Nerve steadies, sobriety drops.',
        effects: [
          {
            type: 'survival', stat: 'nerve',
            delta: 10, text: 'The rum burns going down. Your hands stop shaking.',
          },
          {
            type: 'survival', stat: 'sobriety',
            delta: -15, text: 'The room tilts slightly.',
          },
        ],
      },
      {
        id: 'tavern_talk',
        label: 'Talk to the locals',
        description: 'Tests Persuasion — sailors love to gossip',
        skillCheck: { skill: 'persuasion', difficulty: 20 },
        effects: [
          {
            type: 'xp', skill: 'persuasion',
            amount: 4, text: 'You buy a round and the stories start flowing.',
          },
          {
            type: 'narrative',
            text: 'A drunk sailor mutters about a hidden cove '
              + 'south of the island. Could be nothing.',
          },
        ],
        discoveryReveals: ['governors_mansion'],
      },
      {
        id: 'tavern_eavesdrop',
        label: 'Listen from the shadows',
        description: 'Tests Stealth — overhear a private conversation',
        skillCheck: { skill: 'stealth', difficulty: 30 },
        effects: [
          {
            type: 'xp', skill: 'stealth',
            amount: 6, text: 'You press yourself into the booth and keep still.',
          },
        ],
      },
    ],
  },
  market: {
    id: 'market',
    name: 'The Market',
    icon: '\uD83D\uDCE6',
    description:
      'A noisy square of awnings and barrel-stalls. '
      + 'You can find almost anything here — for a price.',
    actions: [
      {
        id: 'market_browse',
        label: 'Browse the stalls',
        description: 'See what the merchants have today',
        effects: [
          {
            type: 'narrative',
            text: 'Salt pork, rope, bandages, citrus — the usual '
              + 'provisions. Nothing exotic today.',
          },
        ],
      },
      {
        id: 'market_haggle',
        label: 'Haggle for supplies',
        description: 'Tests Trade — get a better deal',
        skillCheck: { skill: 'trade', difficulty: 25 },
        effects: [
          {
            type: 'xp', skill: 'trade',
            amount: 5, text: 'You talk the merchant down. A small victory.',
          },
        ],
      },
    ],
  },
  shipyard: {
    id: 'shipyard',
    name: 'The Shipyard',
    icon: '\uD83D\uDD28',
    description:
      'Timber frames rise like ribs from the dry dock. '
      + 'The master shipwright eyes your vessel with '
      + 'professional interest.',
    actions: [
      {
        id: 'shipyard_inspect',
        label: 'Inspect the hull',
        description: 'Tests Seamanship — assess your ship\'s condition',
        skillCheck: { skill: 'seamanship', difficulty: 20 },
        effects: [
          {
            type: 'xp', skill: 'seamanship',
            amount: 4,
            text: 'You run your hands along the waterline, checking '
              + 'for rot and worm damage.',
          },
        ],
      },
    ],
  },
  governors_mansion: {
    id: 'governors_mansion',
    name: 'Governor\'s Mansion',
    icon: '\uD83C\uDFDB',
    description:
      'An imposing stone house behind iron gates. '
      + 'Guards loiter at the entrance, bored but armed.',
    actions: [
      {
        id: 'mansion_persuade',
        label: 'Request an audience',
        description: 'Tests Persuasion — the guards are not impressed',
        skillCheck: { skill: 'persuasion', difficulty: 40 },
        effects: [
          {
            type: 'xp', skill: 'persuasion',
            amount: 8,
            text: 'You state your case. The guard looks you over slowly.',
          },
        ],
      },
    ],
  },
};
```

- [ ] **Step 2: Verify no type errors**

Run: `pnpm exec tsc --noEmit`
Expected: clean

- [ ] **Step 3: Commit**

```bash
git add src/data/locations.ts
git commit -m "feat(data): add location definitions with Nassau locations"
```

---

## Task 3: Discovery Component

**Files:**
- Create: `src/components/discovery.ts`
- Create: `src/components/discovery.test.ts`
- Modify: `src/ecs/types.ts:14-22` — add discovery to Components
- Modify: `src/bootstrap.ts` — initialize discovery for player

- [ ] **Step 1: Write the failing test for discovery component**

```typescript
// src/components/discovery.test.ts
import { describe, it, expect } from 'vitest';
import {
  createDiscovery,
  getLocationState,
  revealLocation,
  hintLocation,
} from './discovery.ts';

describe('discovery component', () => {
  it('creates with initial known locations', () => {
    const d = createDiscovery(['docks', 'tavern']);
    expect(getLocationState(d, 'docks')).toBe('known');
    expect(getLocationState(d, 'tavern')).toBe('known');
    expect(getLocationState(d, 'shipyard')).toBe('unknown');
  });

  it('reveals an unknown location to known', () => {
    const d = createDiscovery([]);
    const updated = revealLocation(d, 'docks');
    expect(getLocationState(updated, 'docks')).toBe('known');
  });

  it('hints an unknown location', () => {
    const d = createDiscovery([]);
    const updated = hintLocation(d, 'shipyard');
    expect(getLocationState(updated, 'shipyard')).toBe('hinted');
  });

  it('reveal overrides hinted state', () => {
    const d = createDiscovery([]);
    const hinted = hintLocation(d, 'shipyard');
    const revealed = revealLocation(hinted, 'shipyard');
    expect(getLocationState(revealed, 'shipyard')).toBe('known');
  });

  it('hint does not downgrade known state', () => {
    const d = createDiscovery(['docks']);
    const updated = hintLocation(d, 'docks');
    expect(getLocationState(updated, 'docks')).toBe('known');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm exec vitest run src/components/discovery.test.ts`
Expected: FAIL — module not found

- [ ] **Step 3: Implement the discovery component**

```typescript
// src/components/discovery.ts
import type { DiscoveryState } from '../data/locations.ts';

export interface DiscoveryComponent {
  locations: Record<string, DiscoveryState>;
}

export function createDiscovery(
  knownIds: string[],
): DiscoveryComponent {
  const locations: Record<string, DiscoveryState> = {};
  for (const id of knownIds) {
    locations[id] = 'known';
  }
  return { locations };
}

export function getLocationState(
  d: DiscoveryComponent,
  locationId: string,
): DiscoveryState {
  return d.locations[locationId] ?? 'unknown';
}

export function revealLocation(
  d: DiscoveryComponent,
  locationId: string,
): DiscoveryComponent {
  return {
    locations: { ...d.locations, [locationId]: 'known' },
  };
}

export function hintLocation(
  d: DiscoveryComponent,
  locationId: string,
): DiscoveryComponent {
  if (d.locations[locationId] === 'known') return d;
  return {
    locations: { ...d.locations, [locationId]: 'hinted' },
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm exec vitest run src/components/discovery.test.ts`
Expected: 5 tests PASS

- [ ] **Step 5: Add discovery to ECS Components interface**

In `src/ecs/types.ts`, add the import and component map entry:

```typescript
// Add import at top
import type { DiscoveryComponent } from '../components/discovery.ts';

// Add to Components interface after npc line
discovery: ComponentMap<DiscoveryComponent>;
```

- [ ] **Step 6: Add discovery initialization to createWorld**

In `src/ecs/world.ts`, add `discovery: {}` to the `components` object inside `createWorld()`.

- [ ] **Step 7: Initialize player discovery in bootstrap**

In `src/bootstrap.ts`, add:

```typescript
// Add import
import { createDiscovery } from './components/discovery.ts';

// After the existing addComponent calls for the player:
addComponent(world, 'discovery', playerId, createDiscovery(['docks', 'tavern', 'market']));
```

The player starts knowing 3 of Nassau's 5 locations: Docks, Tavern, Market. Shipyard is discoverable via eavesdropping at the docks; Governor's Mansion via tavern gossip.

- [ ] **Step 8: Run full test suite**

Run: `pnpm test`
Expected: all existing tests pass + 5 new discovery tests

- [ ] **Step 9: Commit**

```bash
git add src/components/discovery.ts src/components/discovery.test.ts src/ecs/types.ts src/ecs/world.ts src/bootstrap.ts
git commit -m "feat(ecs): add discovery component for location knowledge tracking"
```

---

## Task 4: Location Action Resolution System

**Files:**
- Create: `src/systems/location-actions.ts`
- Create: `src/systems/location-actions.test.ts`

- [ ] **Step 1: Write the failing tests**

```typescript
// src/systems/location-actions.test.ts
import { describe, it, expect } from 'vitest';
import { resolveLocationAction } from './location-actions.ts';
import { createWorld, createEntity, addComponent } from '../ecs/world.ts';
import { createSurvival } from '../components/survival.ts';
import { createAttributes } from '../components/attributes.ts';
import { createSkills } from '../components/skills.ts';
import { createDiscovery } from '../components/discovery.ts';
import { LOCATIONS } from '../data/locations.ts';
import type { World } from '../ecs/types.ts';

function testWorld(): World {
  const world = createWorld();
  const pid = createEntity(world);
  world.playerId = pid;
  addComponent(world, 'survival', pid, createSurvival());
  addComponent(world, 'attributes', pid, createAttributes());
  addComponent(world, 'skills', pid, createSkills());
  addComponent(world, 'discovery', pid, createDiscovery([]));
  return world;
}

describe('resolveLocationAction', () => {
  it('produces narrative lines from effects', () => {
    const world = testWorld();
    const action = LOCATIONS.docks.actions[0]; // dock_resupply
    const result = resolveLocationAction(world, action);
    expect(result.narrativeLines.length).toBeGreaterThan(0);
  });

  it('applies survival effects', () => {
    const world = testWorld();
    const before = world.components.survival[world.playerId];
    const hydBefore = before.hydration;
    const action = LOCATIONS.docks.actions[0]; // dock_resupply: +20 hydration
    resolveLocationAction(world, action);
    const after = world.components.survival[world.playerId];
    expect(after.hydration).toBe(Math.min(100, hydBefore + 20));
  });

  it('awards xp from effects', () => {
    const world = testWorld();
    const action = LOCATIONS.tavern.actions[1]; // tavern_talk: persuasion xp
    const result = resolveLocationAction(world, action);
    expect(result.xpGains.persuasion).toBe(4);
  });

  it('reveals locations from discoveryReveals', () => {
    const world = testWorld();
    const action = LOCATIONS.docks.actions[1]; // dock_eavesdrop: reveals shipyard
    resolveLocationAction(world, action);
    const disc = world.components.discovery[world.playerId];
    expect(disc.locations.shipyard).toBe('hinted');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm exec vitest run src/systems/location-actions.test.ts`
Expected: FAIL — module not found

- [ ] **Step 3: Implement resolveLocationAction**

```typescript
// src/systems/location-actions.ts
import type { World } from '../ecs/types.ts';
import type { SkillName } from '../components/skills.ts';
import type { LocationActionDef } from '../data/locations.ts';
import { getComponent, addComponent } from '../ecs/world.ts';
import { awardXp } from './skills.ts';
import { hintLocation } from '../components/discovery.ts';
import type { SurvivalComponent } from '../components/survival.ts';

export interface LocationActionResult {
  narrativeLines: string[];
  xpGains: Partial<Record<SkillName, number>>;
}

function clampStat(value: number): number {
  return Math.max(0, Math.min(100, value));
}

export function resolveLocationAction(
  world: World,
  action: LocationActionDef,
): LocationActionResult {
  const pid = world.playerId;
  const survival = getComponent(world, 'survival', pid);
  const skills = getComponent(world, 'skills', pid);
  const discovery = getComponent(world, 'discovery', pid);

  if (!survival || !skills || !discovery) {
    return { narrativeLines: [], xpGains: {} };
  }

  const lines: string[] = [];
  const xpGains: Partial<Record<SkillName, number>> = {};
  let updatedSurvival: SurvivalComponent = { ...survival };

  for (const effect of action.effects) {
    if (effect.text) lines.push(effect.text);

    if (effect.type === 'xp' && effect.skill && effect.amount) {
      xpGains[effect.skill] = (xpGains[effect.skill] ?? 0)
        + effect.amount;
    }

    if (effect.type === 'survival' && effect.stat && effect.delta) {
      const stat = effect.stat as keyof SurvivalComponent;
      updatedSurvival = {
        ...updatedSurvival,
        [stat]: clampStat(updatedSurvival[stat] + effect.delta),
      };
    }
  }

  addComponent(world, 'survival', pid, updatedSurvival);

  let updatedSkills = skills;
  for (const [skill, xp] of
    Object.entries(xpGains) as [SkillName, number][]
  ) {
    updatedSkills = awardXp(updatedSkills, skill, xp);
  }
  addComponent(world, 'skills', pid, updatedSkills);

  if (action.discoveryReveals) {
    let updatedDiscovery = discovery;
    for (const locId of action.discoveryReveals) {
      updatedDiscovery = hintLocation(updatedDiscovery, locId);
    }
    addComponent(world, 'discovery', pid, updatedDiscovery);
  }

  return { narrativeLines: lines, xpGains };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm exec vitest run src/systems/location-actions.test.ts`
Expected: 4 tests PASS

- [ ] **Step 5: Run full test suite**

Run: `pnpm test`
Expected: all tests pass

- [ ] **Step 6: Commit**

```bash
git add src/systems/location-actions.ts src/systems/location-actions.test.ts
git commit -m "feat(systems): add location action resolution with discovery reveals"
```

---

## Task 5: UI State Transition Helpers

**Files:**
- Modify: `src/ui/state.ts:42-53`
- Modify: `src/ui/state.test.ts` (add new tests)

- [ ] **Step 1: Write failing tests for new transition helpers**

Add to `src/ui/state.test.ts`:

```typescript
import {
  deriveScene, createUIState, setScene,
  openPanel, closePanel,
  enterLocation, returnToCity,
} from './state.ts';

// ... existing tests ...

describe('enterLocation', () => {
  it('transitions scene to location type', () => {
    const world = buildNewWorld();
    const ui = createUIState(world);
    enterLocation(ui, 'tavern');
    expect(ui.scene.value).toEqual({
      type: 'location',
      locationId: 'tavern',
    });
  });

  it('closes any open panel', () => {
    const world = buildNewWorld();
    const ui = createUIState(world);
    openPanel(ui, 'inventory');
    enterLocation(ui, 'tavern');
    expect(ui.panel.value).toBe('none');
  });
});

describe('returnToCity', () => {
  it('transitions scene back to city type', () => {
    const world = buildNewWorld();
    const ui = createUIState(world);
    enterLocation(ui, 'tavern');
    returnToCity(ui, 'nassau');
    expect(ui.scene.value).toEqual({
      type: 'city',
      portId: 'nassau',
    });
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm exec vitest run src/ui/state.test.ts`
Expected: FAIL — enterLocation/returnToCity not exported

- [ ] **Step 3: Add transition helpers to state.ts**

Add to the end of `src/ui/state.ts`:

```typescript
export function enterLocation(
  ui: UIState,
  locationId: string,
): void {
  ui.panel.value = 'none';
  ui.scene.value = { type: 'location', locationId };
}

export function returnToCity(
  ui: UIState,
  portId: string,
): void {
  ui.scene.value = { type: 'city', portId };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm exec vitest run src/ui/state.test.ts`
Expected: all tests PASS

- [ ] **Step 5: Commit**

```bash
git add src/ui/state.ts src/ui/state.test.ts
git commit -m "feat(ui): add enterLocation and returnToCity scene transitions"
```

---

## Task 6: Engine — Location Action Runner and Port Departure

**Files:**
- Modify: `src/engine.ts`

- [ ] **Step 1: Add runLocationAction and departPort to engine**

```typescript
// Add to imports in src/engine.ts
import { resolveLocationAction } from './systems/location-actions.ts';
import type { LocationActionDef } from './data/locations.ts';

// Add after existing runWatch function:
export function runLocationAction(
  world: World,
  action: LocationActionDef,
): void {
  world.log = [];
  const result = resolveLocationAction(world, action);
  world.log.push(...result.narrativeLines);
  world.state.watch = (world.state.watch % 6) + 1;
  if (world.state.watch === 1) world.state.day++;
  saveWorld(world);
}

export function departPort(world: World): void {
  world.log = [];
  world.state.phase = 'at-sea';
  world.state.location = 'Caribbean Sea';
  world.log.push(
    'The lines are cast off. The harbour shrinks behind you '
    + 'as the sails fill.',
  );
  saveWorld(world);
}

export function arriveAtPort(
  world: World,
  portId: string,
): void {
  world.log = [];
  world.state.phase = 'in-port';
  world.state.location = portId;
  world.log.push(
    'Land ho! The harbour comes into view as you round the headland.',
  );
  saveWorld(world);
}
```

- [ ] **Step 2: Verify no type errors**

Run: `pnpm exec tsc --noEmit`
Expected: clean

- [ ] **Step 3: Run full test suite**

Run: `pnpm test`
Expected: all tests pass

- [ ] **Step 4: Commit**

```bash
git add src/engine.ts
git commit -m "feat(engine): add runLocationAction, departPort, arriveAtPort"
```

---

## Task 7: City Scene Component

**Files:**
- Create: `src/ui/scenes/City.tsx`
- Modify: `src/styles.css` — add city scene styles

- [ ] **Step 1: Implement City scene component**

```tsx
// src/ui/scenes/City.tsx
import type { World } from '../../ecs/types.ts';
import type { UIState } from '../state.ts';
import { enterLocation } from '../state.ts';
import { getComponent } from '../../ecs/world.ts';
import { getLocationState } from '../../components/discovery.ts';
import { PORTS } from '../../data/ports.ts';
import { LOCATIONS, type DiscoveryState } from '../../data/locations.ts';

interface CityProps {
  world: World;
  ui: UIState;
  portId: string;
  onDepart: () => void;
}

function stateClass(state: DiscoveryState): string {
  if (state === 'known') return 'city-loc known';
  if (state === 'hinted') return 'city-loc hinted';
  return 'city-loc unknown';
}

export function City({ world, ui, portId, onDepart }: CityProps) {
  const port = PORTS[portId];
  if (!port) return <p>Unknown port: {portId}</p>;

  const discovery = getComponent(world, 'discovery', world.playerId);
  const { log } = world;

  return (
    <div class="city-scene">
      <div class="city-viewport">
        <h2 class="city-name">{port.name}</h2>
        <p class="city-faction">{port.faction} territory</p>
        <p class="city-desc">{port.description}</p>
        {log.length > 0 && (
          <div class="city-log" aria-live="polite">
            {log.map((line, i) => (
              <p key={i} class="city-log-line">{line}</p>
            ))}
          </div>
        )}
      </div>
      <div class="city-actions">
        <div
          class="city-grid"
          role="group"
          aria-label="Port locations"
        >
          {port.locationIds.map(locId => {
            const loc = LOCATIONS[locId];
            if (!loc) return null;
            const state = discovery
              ? getLocationState(discovery, locId)
              : 'unknown';
            const tappable = state !== 'unknown';

            return (
              <button
                key={locId}
                class={stateClass(state)}
                disabled={!tappable}
                onClick={() => enterLocation(ui, locId)}
                aria-label={
                  state === 'unknown'
                    ? 'Unknown location'
                    : loc.name
                }
              >
                <span class="city-loc-icon">
                  {state === 'unknown' ? '?' : loc.icon}
                </span>
                <span class="city-loc-name">
                  {state === 'unknown' ? '???' : loc.name}
                </span>
              </button>
            );
          })}
        </div>
        <button
          class="city-depart"
          onClick={onDepart}
          aria-label="Set sail"
        >
          Set Sail
        </button>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Add city scene CSS to styles.css**

Append to `src/styles.css`:

```css
/* City scene */
.city-scene {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.city-viewport {
  flex: 1;
  padding: var(--space-3) var(--space-2);
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.city-name {
  font-family: Georgia, 'Times New Roman', serif;
  font-size: var(--text-xl);
  color: var(--accent-gold);
  font-weight: normal;
}

.city-faction {
  font-family: 'Courier New', monospace;
  font-size: var(--text-sm);
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.1em;
}

.city-desc {
  font-size: var(--text-base);
  color: var(--text-dim);
  line-height: 1.7;
  font-style: italic;
}

.city-log {
  margin-top: var(--space-2);
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.city-log-line {
  font-size: var(--text-base);
  line-height: 1.75;
  color: var(--text-primary);
}

.city-actions {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-2);
  background: var(--bg-panel);
  border-top: 1px solid var(--border);
  flex-shrink: 0;
}

.city-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(7rem, 1fr));
  gap: 0.5rem;
}

.city-loc {
  background: var(--btn-sea);
  border: 1px solid var(--btn-border);
  color: var(--text-primary);
  font-family: Georgia, 'Times New Roman', serif;
  padding: var(--space-2) var(--space-1);
  cursor: pointer;
  border-radius: 3px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.4rem;
  text-align: center;
  transition: background 0.1s, border-color 0.1s, color 0.1s;
}

.city-loc:hover:not(:disabled) {
  background: var(--bg-hover);
  border-color: var(--accent-gold);
  color: var(--accent-amber);
}

.city-loc:focus-visible {
  outline: 2px solid var(--accent-gold);
  outline-offset: 2px;
}

.city-loc.unknown {
  opacity: 0.3;
  cursor: not-allowed;
}

.city-loc.hinted {
  opacity: 0.6;
  border-style: dashed;
}

.city-loc-icon {
  font-size: var(--text-xl);
  line-height: 1;
}

.city-loc-name {
  font-size: var(--text-sm);
  line-height: 1.3;
}

.city-depart {
  background: var(--btn-sea);
  border: 1px solid var(--accent-gold);
  color: var(--accent-gold);
  font-family: 'Courier New', monospace;
  font-size: var(--text-base);
  padding: var(--space-1) var(--space-2);
  cursor: pointer;
  border-radius: 3px;
  text-align: center;
  transition: background 0.15s, color 0.15s;
}

.city-depart:hover {
  background: var(--accent-gold);
  color: var(--bg);
}

.city-depart:focus-visible {
  outline: 2px solid var(--accent-gold);
  outline-offset: 2px;
}
```

- [ ] **Step 3: Verify no type errors**

Run: `pnpm exec tsc --noEmit`
Expected: clean

- [ ] **Step 4: Commit**

```bash
git add src/ui/scenes/City.tsx src/styles.css
git commit -m "feat(ui): add City scene with location grid and discovery states"
```

---

## Task 8: Location Scene Component

**Files:**
- Create: `src/ui/scenes/Location.tsx`
- Modify: `src/styles.css` — add location scene styles

- [ ] **Step 1: Implement Location scene component**

```tsx
// src/ui/scenes/Location.tsx
import type { World } from '../../ecs/types.ts';
import type { UIState } from '../state.ts';
import { returnToCity } from '../state.ts';
import { LOCATIONS, type LocationActionDef } from '../../data/locations.ts';

interface LocationProps {
  world: World;
  ui: UIState;
  locationId: string;
  onLocationAction: (action: LocationActionDef) => void;
}

export function Location({
  world,
  ui,
  locationId,
  onLocationAction,
}: LocationProps) {
  const loc = LOCATIONS[locationId];
  if (!loc) return <p>Unknown location: {locationId}</p>;

  const portId = world.state.location;
  const { log } = world;

  return (
    <div class="loc-scene">
      <div class="loc-viewport">
        <button
          class="loc-back"
          onClick={() => returnToCity(ui, portId)}
          aria-label="Return to port"
        >
          ← Back to port
        </button>
        <h2 class="loc-name">{loc.icon} {loc.name}</h2>
        <p class="loc-desc">{loc.description}</p>
        {loc.npcsPresent && loc.npcsPresent.length > 0 && (
          <p class="loc-npcs">
            Present: {loc.npcsPresent.join(', ')}
          </p>
        )}
        {log.length > 0 && (
          <div class="loc-log" aria-live="polite">
            {log.map((line, i) => (
              <p key={i} class="loc-log-line">{line}</p>
            ))}
          </div>
        )}
      </div>
      <div class="loc-actions">
        <ul class="loc-action-list" role="list">
          {loc.actions.map(action => (
            <li key={action.id}>
              <button
                class="loc-action"
                onClick={() => onLocationAction(action)}
                aria-label={action.label}
              >
                <span class="loc-action-name">
                  {action.label}
                </span>
                <span class="loc-action-desc">
                  {action.description}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Add location scene CSS to styles.css**

Append to `src/styles.css`:

```css
/* Location scene */
.loc-scene {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.loc-viewport {
  flex: 1;
  padding: var(--space-3) var(--space-2);
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.loc-back {
  background: none;
  border: 1px solid var(--border);
  color: var(--text-primary);
  font-family: 'Courier New', monospace;
  font-size: var(--text-sm);
  padding: 0.3rem 0.6rem;
  cursor: pointer;
  border-radius: 2px;
  align-self: flex-start;
}

.loc-back:hover {
  border-color: var(--accent-gold);
  color: var(--accent-amber);
}

.loc-back:focus-visible {
  outline: 2px solid var(--accent-gold);
  outline-offset: 2px;
}

.loc-name {
  font-family: Georgia, 'Times New Roman', serif;
  font-size: var(--text-xl);
  color: var(--accent-gold);
  font-weight: normal;
  margin-top: var(--space-1);
}

.loc-desc {
  font-size: var(--text-base);
  color: var(--text-dim);
  line-height: 1.7;
  font-style: italic;
}

.loc-npcs {
  font-family: 'Courier New', monospace;
  font-size: var(--text-sm);
  color: var(--text-muted);
}

.loc-log {
  margin-top: var(--space-2);
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.loc-log-line {
  font-size: var(--text-base);
  line-height: 1.75;
  color: var(--text-primary);
}

.loc-actions {
  padding: var(--space-2);
  background: var(--bg-panel);
  border-top: 1px solid var(--border);
  flex-shrink: 0;
}

.loc-action-list {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

.loc-action {
  width: 100%;
  background: var(--btn-sea);
  border: 1px solid var(--btn-border);
  color: var(--text-primary);
  font-family: Georgia, 'Times New Roman', serif;
  padding: var(--space-1) var(--space-2);
  cursor: pointer;
  border-radius: 3px;
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: var(--space-2);
  text-align: left;
  transition: background 0.1s, border-color 0.1s, color 0.1s;
}

.loc-action:hover {
  background: var(--bg-hover);
  border-color: var(--accent-gold);
  color: var(--accent-amber);
}

.loc-action:focus-visible {
  outline: 2px solid var(--accent-gold);
  outline-offset: 2px;
}

.loc-action-name {
  font-size: var(--text-base);
  font-weight: normal;
}

.loc-action-desc {
  font-size: var(--text-sm);
  color: var(--text-dim);
  font-style: italic;
  text-align: right;
  flex-shrink: 0;
}

@media (max-width: 600px) {
  .city-grid {
    grid-template-columns: repeat(auto-fill, minmax(5.5rem, 1fr));
  }
  .loc-action {
    flex-direction: column;
    gap: 0.25rem;
  }
  .loc-action-desc {
    text-align: left;
  }
}
```

- [ ] **Step 3: Verify no type errors**

Run: `pnpm exec tsc --noEmit`
Expected: clean

- [ ] **Step 4: Commit**

```bash
git add src/ui/scenes/Location.tsx src/styles.css
git commit -m "feat(ui): add Location scene with contextual action list"
```

---

## Task 9: Wire Everything Into App + Main

**Files:**
- Modify: `src/ui/App.tsx`
- Modify: `src/main.tsx`

- [ ] **Step 1: Update App.tsx to render City and Location scenes**

Replace `src/ui/App.tsx` with:

```tsx
// src/ui/App.tsx
import type { World } from '../ecs/types.ts';
import type { ActionId } from '../systems/actions.ts';
import type { LocationActionDef } from '../data/locations.ts';
import type { UIState, PanelView } from './state.ts';
import { Header } from './layout/Header.tsx';
import { Ocean } from './scenes/Ocean.tsx';
import { City } from './scenes/City.tsx';
import { Location } from './scenes/Location.tsx';
import { Character } from './panels/Character.tsx';
import { Skills } from './panels/Skills.tsx';
import { Inventory } from './panels/Inventory.tsx';
import { Crew } from './panels/Crew.tsx';
import { Map } from './panels/Map.tsx';
import { Quests } from './panels/Quests.tsx';

interface AppProps {
  world: World;
  ui: UIState;
  onAction: (id: ActionId) => void;
  onLocationAction: (action: LocationActionDef) => void;
  onDepart: () => void;
}

export function App({
  world, ui, onAction, onLocationAction, onDepart,
}: AppProps) {
  const scene = ui.scene.value;
  const panel = ui.panel.value;

  return (
    <>
      <Header world={world} ui={ui} />
      <main class="scene-viewport" aria-live="polite">
        {panel === 'none'
          ? renderScene(
            scene, world, ui, onAction, onLocationAction, onDepart,
          )
          : renderPanel(panel, world, ui)}
      </main>
    </>
  );
}

function renderScene(
  scene: UIState['scene']['value'],
  world: World,
  ui: UIState,
  onAction: (id: ActionId) => void,
  onLocationAction: (action: LocationActionDef) => void,
  onDepart: () => void,
) {
  switch (scene.type) {
    case 'ocean':
      return <Ocean world={world} onAction={onAction} />;
    case 'city':
      return (
        <City
          world={world}
          ui={ui}
          portId={scene.portId}
          onDepart={onDepart}
        />
      );
    case 'location':
      return (
        <Location
          world={world}
          ui={ui}
          locationId={scene.locationId}
          onLocationAction={onLocationAction}
        />
      );
    default:
      return <p>Scene: {(scene as { type: string }).type} (coming soon)</p>;
  }
}

function renderPanel(panel: PanelView, world: World, ui: UIState) {
  switch (panel) {
    case 'character':
      return <Character world={world} ui={ui} />;
    case 'skills':
      return <Skills world={world} ui={ui} />;
    case 'inventory':
      return <Inventory world={world} ui={ui} />;
    case 'crew':
      return <Crew world={world} ui={ui} />;
    case 'map':
      return <Map ui={ui} />;
    case 'quests':
      return <Quests ui={ui} />;
    case 'none':
      return null;
  }
}
```

- [ ] **Step 2: Update main.tsx to add new callbacks**

Replace `src/main.tsx` with:

```tsx
// src/main.tsx
import { render } from 'preact';
import { signal } from '@preact/signals';
import './styles.css';
import { loadWorld } from './save.ts';
import { buildNewWorld } from './bootstrap.ts';
import {
  runWatch, runLocationAction, departPort,
} from './engine.ts';
import { createUIState, deriveScene } from './ui/state.ts';
import { App } from './ui/App.tsx';
import type { ActionId } from './systems/actions.ts';
import type { LocationActionDef } from './data/locations.ts';

function main(): void {
  const world = loadWorld() ?? buildNewWorld();
  const ui = createUIState(world);
  const tick = signal(0);

  function onAction(actionId: ActionId): void {
    runWatch(world, actionId);
    ui.scene.value = deriveScene(world);
    tick.value++;
  }

  function onLocationAction(action: LocationActionDef): void {
    runLocationAction(world, action);
    tick.value++;
  }

  function onDepart(): void {
    departPort(world);
    ui.scene.value = deriveScene(world);
    tick.value++;
  }

  const root = document.querySelector('#app');
  if (root == null) return;

  function rerender() {
    render(
      <App
        world={world}
        ui={ui}
        onAction={onAction}
        onLocationAction={onLocationAction}
        onDepart={onDepart}
      />,
      root as HTMLElement,
    );
  }

  tick.subscribe(rerender);
  rerender();
}

main();
```

- [ ] **Step 3: Verify no type errors**

Run: `pnpm exec tsc --noEmit`
Expected: clean

- [ ] **Step 4: Run full test suite**

Run: `pnpm test`
Expected: all tests pass

- [ ] **Step 5: Commit**

```bash
git add src/ui/App.tsx src/main.tsx
git commit -m "feat(ui): wire City and Location scenes into App and main"
```

---

## Task 10: Add "Make Port" Stub to Ocean Actions

Without this, there's no way to reach the city scene during gameplay. This is a temporary bridge until proper navigation is built.

**Files:**
- Modify: `src/systems/survival.ts:6` — add `'make-port'` to WatchAction union
- Modify: `src/systems/actions.ts` — add make-port action def and resolution
- Modify: `src/ui/scenes/Ocean.tsx` — add to watch action strip
- Modify: `src/engine.ts` — handle scene transition after make-port

- [ ] **Step 1: Add 'make-port' to WatchAction type**

In `src/systems/survival.ts`, change:

```typescript
export type WatchAction = 'work' | 'train' | 'rest' | 'socialize' | 'explore' | 'fish';
```

to:

```typescript
export type WatchAction = 'work' | 'train' | 'rest' | 'socialize' | 'explore' | 'fish' | 'make-port';
```

- [ ] **Step 2: Add make-port action definition**

In `src/systems/actions.ts`, add to the `ACTIONS` array:

```typescript
  {
    id: 'make-port', label: 'Make port',
    description: 'Steer for Nassau harbour. A port means rest, supplies, and trouble.',
    availableWhen: (w) => w.state.phase === 'at-sea',
  },
```

- [ ] **Step 3: Add make-port resolution case**

In `src/systems/actions.ts`, add a case to the `resolveAction` switch:

```typescript
    case 'make-port': {
      lines.push('You sight land on the horizon. The harbour of Nassau opens before you.');
      break;
    }
```

- [ ] **Step 4: Handle make-port in engine**

In `src/engine.ts`, modify `runWatch` to handle port arrival after make-port. Change `runWatch` to:

```typescript
export function runWatch(world: World, actionId: ActionId): void {
  world.log = [];
  const result = resolveAction(world, actionId);
  world.log.push(...result.narrativeLines);
  if (actionId === 'make-port') {
    world.state.phase = 'in-port';
    world.state.location = 'nassau';
  } else {
    const event = evaluateTriggers(world);
    if (event !== null) {
      world.state.pendingEventId = event.id;
      world.log.push('');
      world.log.push(event.description);
    }
  }
  world.state.watch = (world.state.watch % 6) + 1;
  if (world.state.watch === 1) world.state.day++;
  saveWorld(world);
}
```

- [ ] **Step 5: Handle make-port in tickSurvival**

In `src/systems/survival.ts`, add `'make-port'` to the cases that behave like rest (no hunger/thirst cost beyond base). Add a case to the switch in `tickSurvival`:

```typescript
    case 'make-port':
      // No additional survival cost beyond base tick
      break;
```

- [ ] **Step 6: Add to Ocean watch strip**

In `src/ui/scenes/Ocean.tsx`, add to `WATCH_ACTIONS`:

```typescript
  { id: 'make-port', label: 'Make Port', short: 'PRT' },
```

- [ ] **Step 7: Run full test suite**

Run: `pnpm check && pnpm test`
Expected: all lint, type, and tests pass

- [ ] **Step 8: Commit**

```bash
git add src/systems/survival.ts src/systems/actions.ts src/engine.ts src/ui/scenes/Ocean.tsx
git commit -m "feat: add make-port action to reach Nassau from ocean"
```

---

## Task 11: Final Verification

- [ ] **Step 1: Run full check pipeline**

Run: `pnpm check && pnpm test`
Expected: 0 lint errors, 0 type errors, all tests pass (existing 30 + new discovery + location-action tests)

- [ ] **Step 2: Manual smoke test**

Run: `pnpm dev`

Verify the following flow:
1. Game starts at sea (ocean scene visible)
2. Click "Make Port" → transitions to City scene showing Nassau
3. Three location cards visible (Docks, Tavern, Market) as "known"
4. Shipyard card visible but dimmed (hinted after eavesdropping at docks) or unknown
5. Governor's Mansion card shows as "???" (unknown)
6. Click Docks → transitions to location interior
7. Click "Eavesdrop on the stevedores" → narrative appears, Shipyard becomes hinted
8. Click "← Back to port" → returns to city grid
9. Click "Set Sail" → returns to ocean scene
10. Panel buttons still work from any scene

- [ ] **Step 3: Commit any fixes from smoke test**

- [ ] **Step 4: Final commit**

```bash
git add -A
git commit -m "feat(phase3): City and Location scenes complete with discovery system"
```
