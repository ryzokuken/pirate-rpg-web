# Session Handoff — 2026-03-28

## Branch State

**Branch:** `feat/ui-overhaul-preact` — 19 commits ahead of `main`
**All checks green:** 30/30 tests, 0 lint errors, 0 type errors

## What Was Built

### Phase 1 (complete)
- Preact 10.29.0 + @preact/signals 2.8.2 added as runtime deps
- @preact/preset-vite 2.10.5 for Fast Refresh + optimized builds
- UIState signal layer (`src/ui/state.ts`) — scene/panel state machine
- App shell (`src/ui/App.tsx`) — layout orchestrator
- Header (`src/ui/layout/Header.tsx`) — 5 survival meter bars + 6 panel nav toggles
- Ocean scene (`src/ui/scenes/Ocean.tsx`) — compass rose (3x3 CSS grid) + watch action strip (3x2 grid)
- Tooltip (`src/ui/components/Tooltip.tsx`) — uses `useState` from preact/hooks
- Old vanilla UI files deleted (render.ts, stats-bar.ts, narrative.ts, actions.ts, main.ts)

### Phase 2 (complete)
- PanelShell (`src/ui/panels/PanelShell.tsx`) — shared close + title wrapper
- Character panel — attributes, survival meters with cascade tooltips, wounds, rank, constitution
- Skills panel — 15 skills in 5 categories, XP bars, check formula tooltips, unused dimmed
- Inventory panel — item grid with tag icons, click-to-select detail view, capacity indicator
- Crew panel — 3 NPC cards, 3 relationship bars, personality-based primary track highlighting
- Map panel — stub with flavor text
- Quests panel — stub with flavor text
- All wired into App.tsx renderPanel() switch

### Hygiene (complete)
- Re-enabled pnpm lockfile (removed `package-lock=false` from `.npmrc`)
- Relicensed to GPL-3.0-or-later
- Merged vitest.config.ts into vite.config.ts
- Updated CLAUDE.md to reflect Preact, 30 test count

## What's Next — Phase 3

The remaining UI overhaul work from the design spec (`docs/superpowers/specs/2026-03-27-ui-overhaul-design.md`):

1. **City/Port scene** (`src/ui/scenes/City.tsx`) — location grid with discovery states (unknown/hinted/known). Needs a port data structure (locations per port) that doesn't exist yet in ECS.
2. **Location Interior scene** (`src/ui/scenes/Location.tsx`) — contextual action list with skill test descriptions. Needs location-specific action definitions.
3. **Combat scene** (`src/ui/scenes/Combat.tsx`) — 2x3 action grid, combatant display. Needs combat system (out of scope per CLAUDE.md).
4. **Activity scene** (`src/ui/scenes/Activity.tsx`) — activity-specific workspace. Needs activity systems (out of scope per CLAUDE.md).

**Recommendation:** City + Location scenes are the realistic next targets. Combat and Activity scenes depend on unbuilt game systems. Consider writing a Phase 3 plan focused on City/Location + any needed data layer additions (port definitions, location actions).

## Architecture Decisions to Preserve

- `World` is mutated in place by `runWatch()`. Preact doesn't see this. A `tick` signal in `main.tsx` increments after each action to trigger re-renders.
- `UIState` has exactly two signals: `scene` and `panel`. Scene transitions are `ui.scene.value = deriveScene(world)`. Panel toggles are `ui.panel.value = panel`.
- Panels read `World` but never write to it. They are purely presentational.
- One panel open at a time. No nested stacks. Closing returns to current scene.
- CSS uses fluid type scale (`--text-sm` through `--text-xl`) and spacing tokens (`--space-1` through `--space-6`). No hardcoded font sizes or spacing.

## Known Rough Edges

- `.scene-viewport` has padding that stacks with `.ocean-viewport` padding — cosmetic only
- `@preact/signals` is 2.8.2 not 2.9.0 (24h publish cooldown at time of install — API identical)
- The `event` game phase falls back to ocean scene in `deriveScene()` — intentional stub
- Inventory panel is functional but player starts with 0 items, so you only see the empty state until item acquisition is implemented
- UI/UX needs a polish pass (spacing, typography consistency, mobile responsiveness) but all structural components are in place

## Execution Preferences

- Use separate chats with clean contexts and lighter models for implementation
- Simplicity > complexity — minimal cruft, no speculative abstractions
- Subagent-driven development with batched tasks works well (4 batches for 8 tasks)
- sonnet for moderate complexity, haiku for mechanical tasks
- Skip ceremony — pack all context into task descriptions, keep coordinator session lean
