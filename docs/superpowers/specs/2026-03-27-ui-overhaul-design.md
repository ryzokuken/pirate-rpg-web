# UI Overhaul Design — Pirate RPG

**Date:** 2026-03-27
**Status:** Approved
**Scope:** Complete replacement of `src/ui/` — ECS, systems, engine, and save layers unchanged.

---

## Problem Statement

The current UI is a three-region text-adventure layout: a stats bar, a scrollable narrative log,
and a row of persistent action buttons. It is heavily log-driven with minimal visual differentiation
between game states. The player has no sense of location, no RPG panels, no discovery mechanics
surfaced in the interface, and the typography is too small and not fluid.

The goal is a scene-centric RPG interface where the world is always present, panels enrich it,
and the action area adapts completely to what is happening.

---

## Design Principles

- **The scene is the game.** The player always knows where they are and what state they are in.
- **Panels are deliberate interruptions.** Opening a panel is like opening a character sheet — you
  leave the world briefly, then return to exactly where you were.
- **Actions fit their context.** The action area is not a static button row; its presentation is
  determined by the current scene type.
- **Panels are the learning layer.** Every number, meter, and status has a tooltip. Players who
  dwell in panels fully understand every system.
- **Discovery is earned.** Unknown locations, items, and secrets are revealed through NPC
  conversations, exploration, crime, and treasure maps/puzzles — not handed out freely.
- **The ECS foundation is untouched.** Only `src/ui/` changes.

---

## Overall Layout

Three persistent layers stack vertically and fill the viewport:

```
┌──────────────────────────────────────────────────────────┐
│  HEADER  │ Survival meters (compact)  │ [☰][📦][✦][🗺][👥][📜] │
├──────────────────────────────────────────────────────────┤
│                                                          │
│                    SCENE VIEWPORT                        │
│         (changes entirely based on UIState.scene)        │
│                                                          │
├──────────────────────────────────────────────────────────┤
│                  CONTEXT ACTION AREA                     │
│       (presentation varies per scene type)               │
└──────────────────────────────────────────────────────────┘
```

**Header** — always visible. Left side: five survival meters in compact form (color-coded bars +
abbreviated labels). Right side: six panel nav icons (Character, Inventory, Skills, Map, Crew,
Quests). Tapping an icon pushes the corresponding full-screen panel over the entire layout.

**Scene Viewport** — reads from `UIState.scene`. Purely presentational: location context, combat
stage, activity workspace. Contains no interactive controls.

**Context Action Area** — reads from `UIState.scene`. Presentation is fully determined by scene
type. The only contract: it lives below the viewport.

**Navigation model:** Scene transitions change `UIState.scene`. Opening a panel sets
`UIState.panel` to its value; closing it returns to `'none'`. The scene is preserved across panel
open/close. One panel open at a time. No nested panel stacks.

---

## UI State Architecture

Two independent state layers:

```typescript
// Existing — unchanged
interface World { ... }  // ECS game state

// New — thin UI layer
type SceneView =
  | { type: 'ocean' }
  | { type: 'city';     portId: string }
  | { type: 'location'; locationId: string }
  | { type: 'combat' }
  | { type: 'activity'; activityType: ActivityType }

type PanelView =
  | 'none' | 'character' | 'inventory'
  | 'skills' | 'map' | 'crew' | 'quests'

interface UIState {
  scene: SceneView
  panel: PanelView
}
```

`UIState` is created fresh from `World` on page load. It does not persist to localStorage — it is
always derived from game state. All rendering reads from `UIState + World` together.

**File structure:**

```
src/ui/
  state.ts              — UIState type, createUIState(), transition helpers
  render.ts             — top-level orchestrator
  layout/
    header.ts           — survival meters + panel nav icons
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
    tooltip.ts          — reusable tooltip primitive used across all panels
```

---

## Scene Types

### Ocean Scene

**Viewport:** Current heading, wind condition, day/watch counter, atmospheric sea illustration
(CSS-rendered or static art). Running narrative of recent watch events shown as a compact log
beneath the illustration — secondary, not dominant.

**Action area:** A compass rose at center with clickable directional segments (N/NE/E/SE/S/SW/W/NW).
Segments gray out when no destination exists in that direction. Flanking the compass, a compact
**watch action strip** — Work, Rest, Train, Fish — as labeled tiles. The compass answers
*where can I go*; the strip answers *what do I do while sailing*.

---

### City / Port Scene

**Viewport:** Port name, faction banner, atmospheric description, any current rumors or warnings
visible to the player (based on knowledge state).

**Action area:** A **location grid** of tappable cards — one per district or place in the port
(e.g. Docks, Tavern, Market, Shipyard, Governor's Mansion). Each card shows an icon and name.

Discovery states for location cards:
- **Known:** full name and icon, tappable.
- **Hinted:** name shown (heard from NPC or found on document), icon dimmed, tappable.
- **Unknown:** card slot is blank or shows `?` — exists but player has no knowledge of it yet.

---

### Location Interior Scene

**Viewport:** Location name, short atmospheric description, NPCs present (names and roles if known,
`stranger` if not yet introduced).

**Action area:** A **contextual action list** — labeled rows with a short descriptor per action.
Format: `[Action name] — [what it involves or tests]`. Examples:
- `Buy supplies — Merchant has rum, salt pork, rope`
- `Eavesdrop on the corner table — Tests Stealth`
- `Challenge to arm-wrestle — Tests Brawn`

Crime actions (pickpocket, eavesdrop) yield knowledge as well as items. A stolen letter or
overheard conversation can unlock map markers, reveal hidden locations, or add entries to the
Knowledge panel.

---

### Combat Scene

**Viewport:** Combatants shown with portrait placeholders, health/wound status, active effects.
Running combat log of the last 3–4 exchanges.

**Action area:** A 2×3 action grid — Attack, Defend, Use Item, Special Move, Flee, Negotiate.
Each tile shows: action name, skill it uses, and current success odds. Flee and Negotiate are
always available but may have low odds. Combat must be resolved (enemies incapacitated, player
escapes, or player defeated) before returning to the previous scene.

---

### Activity Scene (fishing, crafting, lockpicking, etc.)

**Viewport:** Activity-specific workspace. Fishing shows a line and depth indicator. Crafting
shows ingredient slots and a recipe list. Lockpicking shows a lock diagram with tension/pick
controls.

**Action area:** Activity-specific controls unique to each activity. Each activity has a clear
exit action (abandon, finish).

---

## Full-Screen Panels

All panels are full-screen overlays. They have a close affordance (back arrow or × button) that
returns the player to the previous scene. Every numeric value, status, and meter in every panel
has a tooltip. The tooltip explains what the value means, what raises or lowers it, and what
consequences flow from it.

### Character Sheet

- Attributes (Brawn, Finesse, Wits, Swagger): current value 1–10, tooltip lists every skill and
  action each attribute feeds into.
- Survival meters: expanded form with exact values, status labels, and tooltip showing active
  cascade effects (e.g. "Low Belly is reducing Vigor recovery and applying −10 to all skill
  checks").
- Active wounds: severity, infection timer countdown, tooltip explaining which actions worsen
  infection.
- Rank: current rank with name and description, progression requirements shown explicitly.
- Constitution: derived score with tooltip showing the formula.

### Skills

All 15 skills grouped by category (Seamanship, Combat, Roguery, Social, Craft). Each skill shows:
- Current level (0–9) and XP bar to next level.
- Tooltip: check formula, which attributes contribute, what the skill unlocks or improves at each
  level tier.
- Skills never used appear dimmed but visible — the full system is legible from day one.

### Inventory

Item grid with capacity indicator (used / max slots). Each item shows name and category icon
(weapon, consumable, tool, document, treasure). Selecting an item opens a detail view with:
description, effects, and available actions (use, equip, drop, examine). Documents and treasure
maps have an **examine** action that adds entries to the Knowledge panel and may unlock map
markers.

### World Map

Starts mostly fogged. Reveals progressively through play:
- **Visited ports:** fully revealed with name, faction, and notes.
- **Mentioned locations:** named vague marker (source noted: "heard from drunk sailor in Nassau").
- **Rumored locations:** `?` marker with flavor label.
- **Treasure puzzle solutions:** pinned markers with auto-generated notes derived from the
  puzzle item's text (e.g. "Three paces east of the hanging tree — from *The Tortuga Cipher*").
- **Faction territory:** color-washed where known.

The map is knowledge, not a teleport screen. No fast travel.

### Ship & Crew

- Ship status: hull integrity, sail condition, cannon count, cargo capacity.
- Crew roster: each NPC with name, role, and three relationship tracks (Respect / Trust / Liking)
  shown as labeled bars. Tooltip per track explains what raises and lowers it specifically for
  that NPC's personality.
- Crew assignments: who is on watch, resting, or assigned to a task.
- Morale summary with active modifiers listed.

### Quests & Knowledge

Two tabs:

**Quests** — active objectives and completed ones. Each quest shows its current step and any
known leads.

**Knowledge** — the discovery log. Every entry has a source tag
(e.g. *"Bosun Hargreaves, Day 4"*, *"Stolen letter, Port Royal"*) so the player can trace what
they know and how they learned it. Categories: Rumors, Locations, Treasure Leads, Documents Read.
Entries that relate to a map marker or inventory item are linked — tapping the link opens the
relevant panel at that item or marker.

---

## Discovery Loop

The three primary vectors for unlocking unknown content:

1. **NPC conversation** — random NPCs in taverns, docks, and other locations can reveal location
   names, faction rumors, treasure leads, and secrets. Some knowledge requires building
   Relationship tracks first (Trust unlocks deeper information from crew).

2. **Crime actions** — eavesdropping in a location yields overheard dialogue that may name
   unknown locations or NPCs. Pickpocketing may yield documents that unlock map markers or
   Knowledge entries.

3. **Treasure maps and puzzles** — collectible items in Inventory. Examining them adds puzzle
   clues to Knowledge and eventually unlocks pinned map markers when solved.

Unknown location cards in the city scene and `?` markers on the world map are the visual
payoff of this loop. The player always has a reason to talk to strangers and take risks.

---

## Typography & Responsive Scaling

**Fluid type scale (CSS custom properties):**

```css
--text-sm:   clamp(0.85rem, 1.5vw, 1rem);    /* stats, labels, tooltips */
--text-base: clamp(1rem,    1.8vw, 1.2rem);  /* body, actions, panel content */
--text-lg:   clamp(1.2rem,  2.2vw, 1.5rem);  /* location names, panel headings */
--text-xl:   clamp(1.5rem,  3vw,   2rem);    /* scene titles, port names */
```

No hardcoded font sizes in any component. All components reference these tokens.

**Spacing system:** 8px base unit via `--space-1` through `--space-6`. Replaces ad-hoc pixel
values throughout `styles.css`.

**Three breakpoints:**

```
< 600px    mobile:  single column, header compresses meters to icon+value pairs, actions stack
600–1100px tablet:  current proportions, fluid type
> 1100px   wide:    generous padding, larger scene art, panels at comfortable reading width
```

**Theme:** The parchment palette (dark sepia background, amber text, gold accents) is preserved
and extended across all new scene types and panels. Serif body / monospace data pairing is kept.

---

## Out of Scope (This Phase)

The following are in the game design vision but deferred past this UI overhaul:

- Full NPC dialogue trees (stubs sufficient for this phase)
- Open world map navigation with multiple ports (single port + ocean sufficient)
- Faction standing system
- Ship combat and boarding
- Economy layer (fencing, prize shares)
- Rank progression logic
- Crafting recipe system beyond stubs

The UI architecture is designed to accommodate all of these without structural changes — new
scene types, new panel tabs, and new action rows drop into the existing layout.

---

## Success Criteria

- Player always knows where they are and what game state they are in.
- Every stat, meter, and modifier in the panels has a tooltip that fully explains it.
- The action area presents differently for each of the five scene types.
- Unknown locations and items exist in the UI with distinct visual states (unknown / hinted /
  known).
- Typography scales fluidly from 375px mobile to 2560px wide display.
- All existing tests continue to pass — no ECS/systems changes.
