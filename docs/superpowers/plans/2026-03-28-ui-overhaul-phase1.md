# UI Overhaul Phase 1 — Preact Shell + Ocean Scene

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the vanilla DOM UI layer with Preact + signals, establishing the UIState architecture and delivering a fully working ocean scene with header and context action area.

**Architecture:** Preact functional components render from two sources: `World` (ECS game state, read-only from UI perspective) and `UIState` (scene/panel state machine, managed via signals). The ECS/systems/engine/save layers are completely untouched. The old `src/ui/` files are deleted and replaced with Preact components following the file structure in the design spec.

**Tech Stack:** Preact 10.29.0, @preact/signals 2.9.0, TypeScript with `jsxImportSource: "preact"`, Vite (existing)

---

## File Structure

```
src/
  main.tsx              — new entry point (replaces main.ts)
  styles.css            — updated with fluid type scale + new layout classes
  ui/
    state.ts            — UIState type, SceneView, PanelView, signals, transition helpers
    App.tsx             — top-level Preact component (layout shell)
    layout/
      Header.tsx        — survival meters (compact bars) + panel nav icons
    scenes/
      Ocean.tsx         — ocean viewport + compass rose + watch action strip
    components/
      Tooltip.tsx       — reusable tooltip primitive

  # Deleted (old vanilla UI):
  ui/render.ts
  ui/stats-bar.ts
  ui/narrative.ts
  ui/actions.ts
```

Files that stay untouched: everything in `src/ecs/`, `src/systems/`, `src/components/`, `src/data/`, `src/engine.ts`, `src/bootstrap.ts`, `src/save.ts`. All 25 existing tests remain passing.

---

### Task 1: Install Preact and configure build tooling

**Files:**
- Modify: `package.json`
- Modify: `tsconfig.json`
- Modify: `index.html`

- [ ] **Step 1: Install Preact dependencies**

```bash
pnpm add preact@10.29.0 @preact/signals@2.9.0
```

- [ ] **Step 2: Update tsconfig.json for Preact JSX**

Add `jsx` and `jsxImportSource` to `compilerOptions`:

```jsonc
{
  "compilerOptions": {
    // ... existing options ...
    "jsx": "react-jsx",
    "jsxImportSource": "preact",
    // ... rest unchanged ...
  }
}
```

Also add `"src/**/*.tsx"` to the include pattern — change `"include": ["src/**/*"]` which already covers `.tsx` via the `*` glob so no change needed there.

- [ ] **Step 3: Update index.html to use .tsx entry point**

Change the script tag from:
```html
<script type="module" src="/src/main.ts"></script>
```
to:
```html
<script type="module" src="/src/main.tsx"></script>
```

Simplify the `<div id="app">` — remove the three inner divs (`#stats-bar`, `#narrative`, `#actions`). Preact will render the full DOM tree:

```html
<div id="app"></div>
```

- [ ] **Step 4: Verify the build toolchain works**

Run:
```bash
pnpm typecheck
```

Expected: passes (no UI code imports yet, old files still exist but will be replaced in Task 3).

- [ ] **Step 5: Commit**

```bash
git add package.json pnpm-lock.yaml tsconfig.json index.html
git commit -m "chore: add Preact + signals, configure JSX transform"
```

---

### Task 2: Create UIState types and signals

**Files:**
- Create: `src/ui/state.ts`
- Test: `src/ui/state.test.ts`

- [ ] **Step 1: Write the failing test for UIState creation**

Create `src/ui/state.test.ts`:

```typescript
import { describe, it, expect } from 'vitest';
import { createUIState } from './state.ts';
import type { World } from '../ecs/types.ts';
import { buildNewWorld } from '../bootstrap.ts';

describe('createUIState', () => {
  it('derives ocean scene from at-sea phase', () => {
    const world = buildNewWorld();
    world.state.phase = 'at-sea';
    const ui = createUIState(world);
    expect(ui.scene.value).toEqual({ type: 'ocean' });
    expect(ui.panel.value).toBe('none');
  });

  it('derives city scene from in-port phase', () => {
    const world = buildNewWorld();
    world.state.phase = 'in-port';
    world.state.location = 'nassau';
    const ui = createUIState(world);
    expect(ui.scene.value).toEqual({
      type: 'city',
      portId: 'nassau',
    });
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
pnpm test -- src/ui/state.test.ts
```

Expected: FAIL — `createUIState` not found.

- [ ] **Step 3: Write UIState types and createUIState**

Create `src/ui/state.ts`:

```typescript
import { signal } from '@preact/signals';
import type { Signal } from '@preact/signals';
import type { World } from '../ecs/types.ts';

export type ActivityType =
  | 'fishing' | 'crafting' | 'lockpicking';

export type SceneView =
  | { type: 'ocean' }
  | { type: 'city'; portId: string }
  | { type: 'location'; locationId: string }
  | { type: 'combat' }
  | { type: 'activity'; activityType: ActivityType };

export type PanelView =
  | 'none' | 'character' | 'inventory'
  | 'skills' | 'map' | 'crew' | 'quests';

export interface UIState {
  scene: Signal<SceneView>;
  panel: Signal<PanelView>;
}

export function deriveScene(world: World): SceneView {
  switch (world.state.phase) {
    case 'at-sea':
      return { type: 'ocean' };
    case 'in-port':
      return { type: 'city', portId: world.state.location };
    case 'event':
      return { type: 'ocean' };
  }
}

export function createUIState(world: World): UIState {
  return {
    scene: signal(deriveScene(world)),
    panel: signal<PanelView>('none'),
  };
}

export function setScene(ui: UIState, scene: SceneView): void {
  ui.scene.value = scene;
}

export function openPanel(ui: UIState, panel: PanelView): void {
  ui.panel.value = panel;
}

export function closePanel(ui: UIState): void {
  ui.panel.value = 'none';
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
pnpm test -- src/ui/state.test.ts
```

Expected: PASS (2 tests).

- [ ] **Step 5: Commit**

```bash
git add src/ui/state.ts src/ui/state.test.ts
git commit -m "feat(ui): add UIState types, signals, and createUIState"
```

---

### Task 3: Create App shell and replace main entry point

**Files:**
- Create: `src/ui/App.tsx`
- Create: `src/main.tsx`
- Delete: `src/main.ts`
- Delete: `src/ui/render.ts`
- Delete: `src/ui/stats-bar.ts`
- Delete: `src/ui/narrative.ts`
- Delete: `src/ui/actions.ts`

- [ ] **Step 1: Create the App shell component**

Create `src/ui/App.tsx`:

```tsx
import type { World } from '../ecs/types.ts';
import type { ActionId } from '../systems/actions.ts';
import type { UIState } from './state.ts';
import { Header } from './layout/Header.tsx';

interface AppProps {
  world: World;
  ui: UIState;
  onAction: (id: ActionId) => void;
}

export function App({ world, ui, onAction }: AppProps) {
  const scene = ui.scene.value;
  const panel = ui.panel.value;

  return (
    <>
      <Header world={world} ui={ui} />
      <main class="scene-viewport" aria-live="polite">
        {panel === 'none'
          ? renderScene(scene, world, onAction)
          : renderPanel(panel, world, ui)}
      </main>
    </>
  );
}

function renderScene(
  scene: UIState['scene']['value'],
  world: World,
  onAction: (id: ActionId) => void,
) {
  switch (scene.type) {
    case 'ocean':
      return <OceanPlaceholder world={world} onAction={onAction} />;
    default:
      return <p>Scene: {scene.type} (coming soon)</p>;
  }
}

function renderPanel(
  panel: string,
  _world: World,
  ui: UIState,
) {
  return (
    <div class="panel-overlay">
      <button class="panel-close" onClick={() => { ui.panel.value = 'none'; }}>
        ← Back
      </button>
      <p>Panel: {panel} (coming soon)</p>
    </div>
  );
}

function OceanPlaceholder({
  world,
  onAction,
}: {
  world: World;
  onAction: (id: ActionId) => void;
}) {
  return <p>Ocean scene placeholder — Task 5 implements this</p>;
}
```

Note: `OceanPlaceholder` and `renderPanel` are temporary — replaced in Tasks 5 and future phases. The `Header` import is created in Task 4.

- [ ] **Step 2: Create the new main.tsx entry point**

Create `src/main.tsx`:

```tsx
import { render } from 'preact';
import { signal } from '@preact/signals';
import './styles.css';
import { loadWorld } from './save.ts';
import { buildNewWorld } from './bootstrap.ts';
import { runWatch } from './engine.ts';
import { createUIState, deriveScene } from './ui/state.ts';
import { App } from './ui/App.tsx';
import type { ActionId } from './systems/actions.ts';

function main(): void {
  const world = loadWorld() ?? buildNewWorld();
  const ui = createUIState(world);
  const tick = signal(0);

  function onAction(actionId: ActionId): void {
    runWatch(world, actionId);
    ui.scene.value = deriveScene(world);
    tick.value++;
  }

  const root = document.getElementById('app');
  if (!root) return;

  function rerender() {
    render(
      <App world={world} ui={ui} onAction={onAction} />,
      root,
    );
  }

  tick.subscribe(rerender);
  rerender();
}

main();
```

- [ ] **Step 3: Delete old vanilla UI files**

```bash
rm src/main.ts src/ui/render.ts src/ui/stats-bar.ts src/ui/narrative.ts src/ui/actions.ts
```

- [ ] **Step 4: Verify all existing tests still pass**

```bash
pnpm test
```

Expected: all 25 existing tests pass (they don't import any UI files). The 2 new `state.test.ts` tests also pass.

- [ ] **Step 5: Verify typecheck passes**

```bash
pnpm typecheck
```

Expected: passes. (App.tsx will have a missing import for `Header` — create an empty stub first if needed, but Task 4 follows immediately.)

Note: If typecheck fails on the missing `Header` import, create the stub in this step:

```bash
mkdir -p src/ui/layout
```

Create `src/ui/layout/Header.tsx`:

```tsx
import type { World } from '../../ecs/types.ts';
import type { UIState } from '../state.ts';

interface HeaderProps {
  world: World;
  ui: UIState;
}

export function Header({ world, ui }: HeaderProps) {
  return <header class="header">Header placeholder</header>;
}
```

- [ ] **Step 6: Commit**

```bash
git add src/main.tsx src/ui/App.tsx src/ui/layout/Header.tsx
git add -u  # stages deletions of old files
git commit -m "feat(ui): replace vanilla DOM with Preact App shell

Deletes old render.ts, stats-bar.ts, narrative.ts, actions.ts.
New Preact entry point with UIState signals driving re-renders."
```

---

### Task 4: Build the Header component (survival meters + panel nav)

**Files:**
- Modify: `src/ui/layout/Header.tsx`
- Modify: `src/styles.css`

- [ ] **Step 1: Implement the Header component**

Replace the stub in `src/ui/layout/Header.tsx` with the full implementation:

```tsx
import type { World } from '../../ecs/types.ts';
import { getComponent } from '../../ecs/world.ts';
import type { UIState, PanelView } from '../state.ts';

const METERS: { key: string; label: string }[] = [
  { key: 'belly', label: 'BLY' },
  { key: 'hydration', label: 'HYD' },
  { key: 'vigor', label: 'VGR' },
  { key: 'nerve', label: 'NRV' },
  { key: 'sobriety', label: 'SOB' },
];

function meterClass(value: number): string {
  if (value < 25) return 'meter-critical';
  if (value < 50) return 'meter-low';
  return 'meter-ok';
}

const PANEL_ICONS: { panel: PanelView; icon: string; label: string }[] = [
  { panel: 'character', icon: '☰', label: 'Character' },
  { panel: 'inventory', icon: '📦', label: 'Inventory' },
  { panel: 'skills', icon: '✦', label: 'Skills' },
  { panel: 'map', icon: '🗺', label: 'Map' },
  { panel: 'crew', icon: '👥', label: 'Crew' },
  { panel: 'quests', icon: '📜', label: 'Quests' },
];

interface HeaderProps {
  world: World;
  ui: UIState;
}

export function Header({ world, ui }: HeaderProps) {
  const survival = getComponent(world, 'survival', world.playerId);

  return (
    <header class="header" role="banner">
      <div class="header-meters">
        {survival && METERS.map(({ key, label }) => {
          const val = Math.round(
            survival[key as keyof typeof survival] as number,
          );
          return (
            <span class="meter" key={key}>
              <span class="meter-label">{label}</span>
              <span class="meter-bar">
                <span
                  class={`meter-fill ${meterClass(val)}`}
                  style={{ width: `${val}%` }}
                />
              </span>
              <span class={`meter-value ${meterClass(val)}`}>
                {val}
              </span>
            </span>
          );
        })}
      </div>
      <nav class="header-nav" aria-label="Game panels">
        {PANEL_ICONS.map(({ panel, icon, label }) => (
          <button
            key={panel}
            class={`panel-btn${ui.panel.value === panel ? ' active' : ''}`}
            onClick={() => {
              ui.panel.value = ui.panel.value === panel ? 'none' : panel;
            }}
            aria-label={label}
            title={label}
          >
            {icon}
          </button>
        ))}
      </nav>
    </header>
  );
}
```

- [ ] **Step 2: Add Header and meter CSS to styles.css**

Append to `src/styles.css` — replace the old `#stats-bar` block and add fluid type tokens + header styles. The full CSS replacement is done here, incorporating the spec's type scale and spacing system:

Add these CSS custom properties to `:root`:

```css
  /* Fluid type scale */
  --text-sm:   clamp(0.85rem, 1.5vw, 1rem);
  --text-base: clamp(1rem,    1.8vw, 1.2rem);
  --text-lg:   clamp(1.2rem,  2.2vw, 1.5rem);
  --text-xl:   clamp(1.5rem,  3vw,   2rem);

  /* Spacing (8px base) */
  --space-1: 0.5rem;
  --space-2: 1rem;
  --space-3: 1.5rem;
  --space-4: 2rem;
  --space-5: 2.5rem;
  --space-6: 3rem;
```

Remove old `#stats-bar`, `.stat-group`, `.stat-label`, `.stat-value`, `.stat-sep`, `.world-info` rules.

Remove old `#narrative`, `.narrative-line` rules (will be replaced by scene-specific styles).

Remove old `#actions`, `.action-btn` rules (will be replaced by context action area styles).

Add new layout and header rules:

```css
/* Layout */
.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-1) var(--space-2);
  background: var(--bg-panel);
  border-bottom: 1px solid var(--border);
  flex-shrink: 0;
  gap: var(--space-2);
}

.header-meters {
  display: flex;
  gap: var(--space-1);
  flex-wrap: wrap;
  align-items: center;
}

.meter {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  font-family: 'Courier New', monospace;
  font-size: var(--text-sm);
}

.meter-label {
  color: var(--text-muted);
  font-size: 0.65rem;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  width: 2rem;
}

.meter-bar {
  width: 3rem;
  height: 0.4rem;
  background: var(--border);
  border-radius: 2px;
  overflow: hidden;
}

.meter-fill {
  height: 100%;
  border-radius: 2px;
  transition: width 0.3s ease;
}

.meter-fill.meter-ok       { background: var(--accent-gold); }
.meter-fill.meter-low      { background: #c09030; opacity: 0.7; }
.meter-fill.meter-critical  { background: #c03030; }

.meter-value {
  font-weight: bold;
  min-width: 1.5rem;
  text-align: right;
  font-size: 0.7rem;
}

.meter-value.meter-ok       { color: var(--text-primary); }
.meter-value.meter-low      { color: var(--accent-gold); }
.meter-value.meter-critical { color: #c03030; }

/* Panel nav */
.header-nav {
  display: flex;
  gap: 0.25rem;
}

.panel-btn {
  background: none;
  border: 1px solid transparent;
  color: var(--text-dim);
  font-size: var(--text-base);
  padding: 0.25rem 0.4rem;
  cursor: pointer;
  border-radius: 2px;
  transition: color 0.15s, border-color 0.15s;
}

.panel-btn:hover {
  color: var(--accent-amber);
  border-color: var(--border);
}

.panel-btn.active {
  color: var(--accent-gold);
  border-color: var(--accent-gold);
}

.panel-btn:focus-visible {
  outline: 2px solid var(--accent-gold);
  outline-offset: 2px;
}

/* Scene viewport */
.scene-viewport {
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  scrollbar-width: thin;
  scrollbar-color: var(--border) transparent;
}

/* Panel overlay */
.panel-overlay {
  padding: var(--space-3);
}

.panel-close {
  background: none;
  border: 1px solid var(--border);
  color: var(--text-primary);
  font-family: 'Courier New', monospace;
  font-size: var(--text-sm);
  padding: 0.3rem 0.6rem;
  cursor: pointer;
  border-radius: 2px;
  margin-bottom: var(--space-2);
}

.panel-close:hover {
  border-color: var(--accent-gold);
  color: var(--accent-amber);
}

/* Responsive */
@media (max-width: 600px) {
  .header {
    flex-direction: column;
    gap: var(--space-1);
  }
  .meter-bar { width: 2rem; }
  .meter-label { width: 1.8rem; font-size: 0.6rem; }
}
```

- [ ] **Step 3: Verify typecheck and dev server**

```bash
pnpm typecheck && pnpm dev
```

Expected: typecheck passes. Dev server shows header with 5 survival meter bars and 6 panel nav icons. Clicking panel icons toggles the panel overlay placeholder.

- [ ] **Step 4: Commit**

```bash
git add src/ui/layout/Header.tsx src/styles.css
git commit -m "feat(ui): Header component with survival meters and panel nav"
```

---

### Task 5: Build the Ocean Scene (viewport + action area)

**Files:**
- Create: `src/ui/scenes/Ocean.tsx`
- Modify: `src/ui/App.tsx` — replace `OceanPlaceholder` with real import
- Modify: `src/styles.css` — add ocean scene styles

- [ ] **Step 1: Create the Ocean scene component**

Create `src/ui/scenes/Ocean.tsx`:

```tsx
import type { World } from '../../ecs/types.ts';
import type { ActionId } from '../../systems/actions.ts';
import { getAvailableActions, ACTIONS } from '../../systems/actions.ts';

const COMPASS_DIRS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'] as const;

const WATCH_ACTIONS: { id: ActionId; label: string; short: string }[] = [
  { id: 'work', label: 'Work', short: 'WRK' },
  { id: 'rest', label: 'Rest', short: 'RST' },
  { id: 'train', label: 'Train', short: 'TRN' },
  { id: 'fish', label: 'Fish', short: 'FSH' },
  { id: 'socialize', label: 'Socialize', short: 'SOC' },
  { id: 'explore', label: 'Explore', short: 'EXP' },
];

interface OceanProps {
  world: World;
  onAction: (id: ActionId) => void;
}

export function Ocean({ world, onAction }: OceanProps) {
  const { state, log } = world;
  const available = new Set(
    getAvailableActions(world).map(a => a.id),
  );

  return (
    <div class="ocean-scene">
      <div class="ocean-viewport">
        <div class="ocean-heading">
          <span class="ocean-course">
            Heading {state.heading}
          </span>
          <span class="ocean-conditions">
            {state.wind} wind
          </span>
        </div>
        <div class="ocean-day">
          Day {state.day} · Watch {state.watch}/6
        </div>
        {log.length > 0 && (
          <div class="ocean-log" aria-live="polite">
            {log.map((line, i) => (
              <p
                key={i}
                class={`ocean-log-line${line.startsWith('—') ? ' dim' : ''}${line === '' ? ' spacer' : ''}`}
              >
                {line}
              </p>
            ))}
          </div>
        )}
      </div>
      <div class="ocean-actions">
        <div class="compass-rose" role="group" aria-label="Navigation compass">
          {COMPASS_DIRS.map(dir => (
            <button
              key={dir}
              class={`compass-dir${state.heading === dir ? ' current' : ''}`}
              disabled
              aria-label={`Head ${dir}`}
              title={`Head ${dir} (navigation not yet available)`}
            >
              {dir}
            </button>
          ))}
        </div>
        <div class="watch-strip" role="group" aria-label="Watch actions">
          {WATCH_ACTIONS.map(({ id, label, short }) => {
            const def = ACTIONS.find(a => a.id === id);
            const enabled = available.has(id);
            return (
              <button
                key={id}
                class="watch-action"
                disabled={!enabled}
                onClick={() => onAction(id)}
                title={def?.description ?? ''}
                aria-label={label}
              >
                <span class="watch-action-label">{label}</span>
                <span class="watch-action-short">{short}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Update App.tsx to import Ocean**

In `src/ui/App.tsx`, replace the `OceanPlaceholder` function and its usage:

Replace the import section — add:
```tsx
import { Ocean } from './scenes/Ocean.tsx';
```

In `renderScene`, replace the ocean case:
```tsx
case 'ocean':
  return <Ocean world={world} onAction={onAction} />;
```

Delete the `OceanPlaceholder` function entirely.

- [ ] **Step 3: Add ocean scene CSS to styles.css**

Append to `src/styles.css`:

```css
/* Ocean scene */
.ocean-scene {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.ocean-viewport {
  flex: 1;
  padding: var(--space-3) var(--space-2);
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.ocean-heading {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  font-family: 'Courier New', monospace;
}

.ocean-course {
  font-size: var(--text-lg);
  color: var(--accent-gold);
  font-weight: bold;
}

.ocean-conditions {
  font-size: var(--text-sm);
  color: var(--text-dim);
}

.ocean-day {
  font-family: 'Courier New', monospace;
  font-size: var(--text-sm);
  color: var(--text-muted);
}

.ocean-log {
  margin-top: var(--space-2);
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.ocean-log-line {
  font-size: var(--text-base);
  line-height: 1.75;
  color: var(--text-primary);
}

.ocean-log-line.dim {
  color: var(--text-dim);
  font-style: italic;
  font-size: var(--text-sm);
}

.ocean-log-line.spacer {
  height: 0.5rem;
}

/* Ocean actions */
.ocean-actions {
  display: flex;
  gap: var(--space-3);
  padding: var(--space-2);
  background: var(--bg-panel);
  border-top: 1px solid var(--border);
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  flex-wrap: wrap;
}

/* Compass rose */
.compass-rose {
  display: grid;
  grid-template-columns: repeat(3, 2.2rem);
  grid-template-rows: repeat(3, 2.2rem);
  gap: 2px;
}

/* Position compass directions in a 3x3 grid */
.compass-dir:nth-child(1) { grid-area: 1 / 2; }  /* N */
.compass-dir:nth-child(2) { grid-area: 1 / 3; }  /* NE */
.compass-dir:nth-child(3) { grid-area: 2 / 3; }  /* E */
.compass-dir:nth-child(4) { grid-area: 3 / 3; }  /* SE */
.compass-dir:nth-child(5) { grid-area: 3 / 2; }  /* S */
.compass-dir:nth-child(6) { grid-area: 3 / 1; }  /* SW */
.compass-dir:nth-child(7) { grid-area: 2 / 1; }  /* W */
.compass-dir:nth-child(8) { grid-area: 1 / 1; }  /* NW */

.compass-dir {
  background: var(--btn-sea);
  border: 1px solid var(--btn-border);
  color: var(--text-dim);
  font-family: 'Courier New', monospace;
  font-size: 0.65rem;
  cursor: default;
  border-radius: 2px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
}

.compass-dir.current {
  color: var(--accent-gold);
  border-color: var(--accent-gold);
  font-weight: bold;
}

.compass-dir:disabled {
  opacity: 0.5;
}

.compass-dir.current:disabled {
  opacity: 1;
}

/* Watch action strip */
.watch-strip {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.35rem;
}

.watch-action {
  background: var(--btn-sea);
  border: 1px solid var(--btn-border);
  color: var(--text-primary);
  font-family: 'Courier New', monospace;
  padding: 0.5rem 0.8rem;
  cursor: pointer;
  border-radius: 2px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.15rem;
  transition: background 0.1s, color 0.1s, border-color 0.1s;
}

.watch-action:hover:not(:disabled) {
  background: var(--bg-hover);
  color: var(--accent-amber);
  border-color: var(--accent-gold);
}

.watch-action:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

.watch-action:focus-visible {
  outline: 2px solid var(--accent-gold);
  outline-offset: 2px;
}

.watch-action-label {
  font-size: var(--text-sm);
}

.watch-action-short {
  font-size: 0.6rem;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

/* Responsive ocean */
@media (max-width: 600px) {
  .ocean-actions {
    flex-direction: column;
    gap: var(--space-1);
  }
  .watch-strip {
    grid-template-columns: repeat(3, 1fr);
    width: 100%;
  }
  .compass-rose {
    grid-template-columns: repeat(3, 2rem);
    grid-template-rows: repeat(3, 2rem);
  }
}
```

- [ ] **Step 4: Verify the full app works**

```bash
pnpm typecheck
pnpm test
pnpm dev
```

Expected: typecheck passes, all 27 tests pass (25 existing + 2 new UIState tests), dev server shows the full ocean scene with header, compass rose, narrative log, and watch action strip. Clicking watch actions triggers game logic and updates the display.

- [ ] **Step 5: Commit**

```bash
git add src/ui/scenes/Ocean.tsx src/ui/App.tsx src/styles.css
git commit -m "feat(ui): ocean scene with compass rose and watch action strip"
```

---

### Task 6: Create Tooltip component

**Files:**
- Create: `src/ui/components/Tooltip.tsx`
- Modify: `src/styles.css`

- [ ] **Step 1: Create the Tooltip component**

Create `src/ui/components/Tooltip.tsx`:

```tsx
import { useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';

interface TooltipProps {
  text: string;
  children: ComponentChildren;
}

export function Tooltip({ text, children }: TooltipProps) {
  const [visible, setVisible] = useState(false);

  return (
    <span
      class="tooltip-anchor"
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onFocus={() => setVisible(true)}
      onBlur={() => setVisible(false)}
      tabIndex={0}
    >
      {children}
      {visible && (
        <span class="tooltip-bubble" role="tooltip">
          {text}
        </span>
      )}
    </span>
  );
}
```

- [ ] **Step 2: Add tooltip CSS**

Append to `src/styles.css`:

```css
/* Tooltip */
.tooltip-anchor {
  position: relative;
  display: inline-flex;
  cursor: help;
}

.tooltip-bubble {
  position: absolute;
  bottom: calc(100% + 0.4rem);
  left: 50%;
  transform: translateX(-50%);
  background: var(--bg-hover);
  border: 1px solid var(--border);
  color: var(--text-primary);
  font-size: var(--text-sm);
  font-family: Georgia, 'Times New Roman', serif;
  padding: 0.4rem 0.6rem;
  border-radius: 3px;
  white-space: nowrap;
  max-width: 20rem;
  white-space: normal;
  z-index: 10;
  pointer-events: none;
}
```

- [ ] **Step 3: Verify**

```bash
pnpm typecheck
```

Expected: passes. Tooltip is not yet wired into any component — it's ready for panels (Phase 2).

- [ ] **Step 4: Commit**

```bash
git add src/ui/components/Tooltip.tsx src/styles.css
git commit -m "feat(ui): reusable Tooltip component for panel system"
```

---

### Task 7: Final verification and cleanup

- [ ] **Step 1: Run full test suite**

```bash
pnpm test
```

Expected: all tests pass (25 existing + 2 new).

- [ ] **Step 2: Run lint and typecheck**

```bash
pnpm check
```

Expected: zero errors, zero warnings.

- [ ] **Step 3: Verify dev server end-to-end**

```bash
pnpm dev
```

Manual check:
- Header shows 5 compact survival meters with color-coded bars
- 6 panel nav icons in the header (clicking toggles panel placeholder)
- Ocean viewport shows heading, wind, day/watch, narrative log
- Compass rose shows 8 directions with current heading highlighted
- Watch action strip has 6 action tiles — clicking them advances the game
- Disabled actions (e.g. Train when vigor < 30) are grayed out
- Layout is responsive: narrow viewport stacks header and actions vertically

- [ ] **Step 4: Commit any final fixes**

Only if cleanup was needed. Otherwise skip.

---

## What Phase 2 covers (next plan)

- City/Port scene with location grid and discovery states
- Location Interior scene with contextual action list
- Character panel with tooltipped stats
- Skills panel with XP bars
- Inventory panel with item detail view
- Remaining panels (map, crew, quests) as stubs
