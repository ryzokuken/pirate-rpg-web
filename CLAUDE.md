# Pirate RPG — Project Guide

A browser-based RPG set in the Golden Age of Piracy (1680–1730, Atlantic). Preact + signals
for the UI layer, no other frameworks. Pure TypeScript compiled to ESM via Vite.

## Toolchain

```
pnpm check        # lint + typecheck (run before every commit)
pnpm test         # vitest run (all 30 tests)
pnpm dev          # vite dev server
pnpm build        # typecheck then vite build
```

All scripts use the tools specified in the global CLAUDE.md (`oxlint`, `vitest`, `tsc --noEmit`).
No test globals — import from `vitest` explicitly. Colocated test files (`*.test.ts`).

## Architecture

Two completely separate state layers:

```
World          (src/ecs/types.ts)   — game state, persisted to localStorage
UIState        (src/ui/state.ts)    — what the player sees, never persisted
```

`UIState` is derived from `World` on page load and discarded on reload. It has exactly two
fields: `scene: SceneView` and `panel: PanelView`. All rendering reads from both together.
Changing scene never touches `World`. Changing `World` (via engine) never touches `UIState`
directly — the UI layer reacts after the fact.

### ECS layer (`src/ecs/`)

Entities are plain numbers. Components are plain objects stored in
`Record<EntityId, ComponentType>`. Systems are pure functions — they take `World`, return
updated data, never mutate in place except for `World.log` (append-only during a watch).

`World` is fully JSON-serializable. If you add a component type, add it to `Components` in
`src/ecs/types.ts` and to `World.components`. Factory functions (`createSurvival()` etc.) live
in each component file.

### Systems (`src/systems/`)

Each system is a pure function file. The contract:
- Input: `World` and any action-specific args
- Output: updated component data or event results
- No DOM access, no localStorage, no side effects

`engine.ts` is the only place that orchestrates a full watch tick: resolve action → fire events
→ advance time → save.

### Data (`src/data/`)

Static definitions only — items, NPC templates, event definitions. No runtime logic here.
When adding a new event, add an `EventDef` to `src/data/events.ts`. When adding items, add
`ItemDef` records to `src/data/items.ts`.

### UI layer (`src/ui/`)

**Target architecture** (being built — see design spec):

```
src/ui/
  state.ts              UIState type + createUIState() + transition helpers
  render.ts             top-level orchestrator
  layout/
    header.ts           survival meters + panel nav icons
  scenes/
    ocean.ts
    city.ts
    location.ts
    combat.ts
    activity.ts
  panels/
    character.ts
    inventory.ts
    skills.ts
    map.ts
    crew.ts
    quests.ts
  components/
    tooltip.ts          reusable tooltip used across all panels
```

The five scene types and six panel types are the complete set — do not add more without a
design discussion. Scene transitions set `UIState.scene`. Panel opens set `UIState.panel`.
One panel open at a time. No nested stacks.

## Key Data Types

```typescript
// Five survival meters (0–100)
SurvivalComponent { belly, hydration, vigor, nerve, sobriety }

// Cascade: belly < 50 → vigor −4/watch; vigor < 50 → nerve −4/watch
// Nerve optimal range: 35–70. Below 35: social actions locked.

// Four attributes (1–10)
AttributesComponent { brawn, finesse, wits, swagger }

// Skill check formula:
// clamp((primary × 4) + (secondary × 2) + floor(level / 2) − penalty, 5, 95)

// 15 skills (all level 0–9, learn-by-doing):
SkillName = 'seamanship' | 'rigging' | 'navigation' | 'melee' | 'marksmanship'
          | 'intimidation' | 'sleightOfHand' | 'lockpicking' | 'stealth'
          | 'deception' | 'persuasion' | 'trade' | 'medicine' | 'cooking' | 'fishing'

// Game phases
GamePhase = 'at-sea' | 'in-port' | 'event'
```

## Game Design Constraints

These are not preferences — they are load-bearing design decisions. Push back if a feature
conflicts with them.

**Discovery is earned.** Unknown locations, NPCs, and secrets are revealed through NPC
conversation, exploration, crime (eavesdrop/pickpocket), and treasure maps. Never reveal
information automatically or through UI tooltips on the main game screen.

**No fast travel.** The world map is knowledge, not a teleport screen. Navigation choices
have weight. Distance has cost.

**Panels are the learning layer.** Every stat, meter, and modifier in the character/skills/
crew panels has a tooltip explaining what it means and what affects it. This is where system
transparency lives — not in the game screen.

**Actions fit their context.** The action area changes completely between scene types. Ocean
has a compass + watch strip. City has a location grid. Combat has a move grid. Never add
a persistent action row that appears across multiple scene types.

**Immersion over hand-holding.** The game does not tell the player where to go or what to do.
It tells them what is happening and what they can do right now. Quest objectives are vague
leads, not waypoints.

## Discovery Loop

Three vectors for unlocking unknown content — all must remain viable as player strategies:
1. NPC conversation (taverns, docks, any location)
2. Crime (eavesdrop yields dialogue; pickpocket yields documents)
3. Treasure maps and puzzles (inventory items that unlock map markers when examined/solved)

Location cards in city view have three states: **unknown** (blank/`?`), **hinted** (named,
dimmed), **known** (full, tappable). World map markers mirror this. Never skip states.

## CSS Conventions

All font sizes via CSS custom properties — no hardcoded `rem` or `px` values in components:

```css
--text-sm:   clamp(0.85rem, 1.5vw, 1rem)
--text-base: clamp(1rem,    1.8vw, 1.2rem)
--text-lg:   clamp(1.2rem,  2.2vw, 1.5rem)
--text-xl:   clamp(1.5rem,  3vw,   2rem)
```

Spacing via `--space-1` through `--space-6` (8px base unit). Three breakpoints only:
`< 600px` / `600–1100px` / `> 1100px`.

Parchment palette — do not change the core theme:
- Background: `#120d08` (dark sepia)
- Text: `#d0b890` (warm amber)
- Accent: `#c09030` (gold)
- Event highlight: `#e0c060` (amber)

## Design Docs

- `docs/superpowers/specs/2026-03-27-ui-overhaul-design.md` — approved UI overhaul spec
- `docs/superpowers/specs/2026-03-26-pirate-rpg-mvp-design.md` — MVP technical spec
- `docs/superpowers/plans/2026-03-22-pirate-rpg-core-systems-design.md` — full game vision
- `docs/superpowers/plans/2026-03-26-pirate-rpg-plan-a-foundation.md` — Phase A implementation

## Out of Scope (Current Phase)

Do not implement or stub toward these until explicitly planned:
- Faction standing system
- Ship combat / boarding
- Economy layer (fencing, prize shares)
- Rank promotion logic
- Open world map with multiple ports
- Full NPC dialogue trees
- Crafting recipe system
