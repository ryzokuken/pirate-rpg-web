# Pirate RPG — MVP Technical Design
*2026-03-26*

---

## Scope

A browser-based, text-interface pirate RPG set in the Atlantic golden age (1680–1730). MVP delivers a playable vertical slice: the core watch loop, all five survival systems, NPC relationships, skills, crafting/cooking/fishing, and one thin port. Sufficient to evaluate the game's direction and identify what to build next.

**In scope:**
- Full watch loop (at sea: work/train/rest/socialize/explore/fish)
- All five survival meters with cascade effects and skill check penalties
- Nerve system with optimal range mechanics
- Learn-by-doing skill progression (Seamanship, Rigging, Melee, Stealth, Deception, Persuasion, Trade, Medicine, Cooking, Fishing)
- NPC relationship tracks (Respect / Trust / Liking) with instability
- Rank progression from Rescued Stranger to Able Seaman
- Simple crafting system (item combination recipes)
- Cooking skill (food quality affects Belly restoration)
- Fishing (off the side of the ship, skill-gated)
- One starting port: buy/resupply/one tavern for socializing + rumors
- Auto-save to localStorage after every action
- Placeholder-friendly NPC and event data files

**Out of scope for MVP:**
- Open world map / multiple ports
- Faction standing system
- Economy / fencing stolen goods
- Ship combat / boarding
- Rank above Able Seaman
- Pirate Articles system

---

## Layout & Visual Style

- **Layout B — Immersive Strip**: stats condensed in top bar, large narrative center, action buttons pinned to bottom
- **Style — Aged Parchment**: warm sepia/amber palette, Georgia serif for narrative text, monospace for stats and UI chrome
- Dark background (~`#1a140e`), amber narrative text (~`#d0b890`), warm stat colors per meter

---

## Toolchain

| Tool | Purpose |
|------|---------|
| `pnpm` | Package manager |
| `vite` (vanilla-ts) | Dev server + bundler, no framework |
| `typescript` | Full strict mode |
| `oxlint` | Linting |
| `vitest` | Unit tests for systems logic |

**TypeScript config:** `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `verbatimModuleSyntax`, `isolatedModules`, `noImplicitOverride`, `noPropertyAccessFromIndexSignature`.

---

## Architecture — ECS-Inspired

Entities are `number` IDs. Components are typed plain-data records. Systems are pure functions `(world: World) => void | Effect[]`. No class inheritance. The `World` object is the entire game state and is fully JSON-serializable for save/load.

```
EntityId = number
World = {
  nextId: number
  entities: Set<EntityId>
  components: {
    survival:  Map<EntityId, SurvivalComponent>
    skills:    Map<EntityId, SkillsComponent>
    inventory: Map<EntityId, InventoryComponent>
    wounds:    Map<EntityId, WoundsComponent>
    rank:      Map<EntityId, RankComponent>
    npc:       Map<EntityId, NpcComponent>
    npcRole:   Map<EntityId, NpcRoleComponent>
  }
  state: GameState   // watch phase, location, day, heading, wind, etc.
  log:   string[]    // narrative log entries for current watch
}
```

---

## File Structure

```
pirate-rpg/
├── index.html
├── src/
│   ├── main.ts
│   ├── ecs/
│   │   ├── types.ts        # EntityId, ComponentStore, World, Effect
│   │   └── world.ts        # createEntity, addComponent, query, removeEntity
│   ├── components/
│   │   ├── survival.ts     # Belly/Hydration/Vigor/Nerve/Sobriety (0–100)
│   │   ├── skills.ts       # Record<SkillName, {level, xp}>
│   │   ├── inventory.ts    # ItemSlot[], capacity = 5 + Brawn*3
│   │   ├── wounds.ts       # Wound[] with type/severity/infectionTimer
│   │   ├── rank.ts         # Rank enum
│   │   └── npc.ts          # {respect, trust, liking, personality, role, isUnstable}
│   ├── systems/
│   │   ├── survival.ts     # Per-watch decay + cascade effects
│   │   ├── skills.ts       # XP gain + level threshold
│   │   ├── events.ts       # Event trigger evaluation + outcome resolution
│   │   ├── actions.ts      # Watch action resolution
│   │   └── crafting.ts     # Crafting, cooking, fishing
│   ├── data/
│   │   ├── events.ts       # Event definitions: {id, trigger, outcomes[]}
│   │   ├── recipes.ts      # Crafting + cooking recipes
│   │   ├── items.ts        # Item definitions: {id, name, weight, value, tags}
│   │   └── npcs.ts         # NPC templates (placeholder-ready)
│   ├── ui/
│   │   ├── render.ts       # Top-level render: world → DOM
│   │   ├── stats-bar.ts    # Top bar: 5 meters + world info
│   │   ├── narrative.ts    # Center: event/action narrative + log
│   │   └── actions.ts      # Bottom: context-aware action buttons
│   └── save.ts             # localStorage: saveWorld / loadWorld / clearSave
└── main.ts                 # Bootstrap: load/create world, bind UI
```

---

## Core Systems

### Survival Ticks (per watch)
Base decay rates per watch:
- Belly: −8 (−12 during labor/combat)
- Hydration: −12 (−18 in heat/labor)
- Vigor: −10 during work, −5 during rest (fully restored by sleep = 2 watches rest)
- Nerve: situational (see below)
- Sobriety: +20 per watch sober, −30 per drink

**Cascades (applied after base decay):**
1. Belly < 50 → Vigor −1 extra per hour (~−4 per watch)
2. Vigor < 50 → Nerve −1 extra per hour (~−4 per watch)
3. Sobriety < 25 → Nerve cannot recover naturally

### Nerve System
Optimal range: 35–70.
- Below 35 (Rattled): confidence dialogue options greyed out, intimidation unavailable
- Above 75 (Unhinged): deception fails, crew becomes wary
- Moves: +violence survived, +shore leave; −sustained storms, −isolation, −low sobriety over time; ±acute alcohol (small brief rise)

### Skill Check Formula
```
check = clamp((primary_attr × 4) + (secondary_attr × 2) + floor(skill_level / 2) − penalties, 5, 95)
success = random(1, 100) <= check
```
Penalties from survival stat table (−5 to −15 per threshold).

### Skills (learn-by-doing)
XP awarded on use. Level thresholds: 0/10/25/50/90/150/230/350/500/700. Max level 9. Higher levels require more uses of the skill in appropriate contexts.

### NPC Relationships
Three tracks per NPC per player: Respect (0–100), Trust (0–100), Liking (0–100). Personality type weights which track matters most. Below 25 on dominant track → NPC becomes unstable (spreads rumors, may accuse player, seed for crew conflict events).

### Crafting
Recipe: `{ inputs: ItemId[], outputItem: ItemId, skillRequired?: {skill, minLevel}, watchCost: number }`. Crafting occupies a watch action. Cooking uses the Cooking skill and affects output quality (better food = more Belly restored). Fishing uses the Fishing skill + a watch at sea, produces raw fish items.

### Rank Progression
Unlocks: Rescued Stranger → Swabbie → Ordinary Seaman → Able Seaman. Requires: minimum skill levels + minimum crew standing across N named NPCs + (optionally) a catalysing event.

---

## Port (MVP — One Location)

A named starting island port with:
- **Market stall**: buy food, water, rope, basic medicine at fixed prices
- **Tavern**: socialise with NPCs (relationship gains), hear rumors (event hints), buy rum
- **Dock**: depart back to sea (triggers new voyage)

No fencing, no recruiting, no carousing minigames in MVP.

---

## Save System

`save.ts` exports:
```ts
saveWorld(world: World): void      // JSON.stringify → localStorage['pirate-rpg-save']
loadWorld(): World | null          // parse + validate, return null if corrupt/missing
clearSave(): void
```
Called automatically in `engine.ts` after every watch resolution. No manual save UI needed.

---

## UI Rendering Model

Pure: `render(world: World) → void`. Reads world state, writes DOM. No internal state in UI modules. Called once after every action resolves. Three regions:

1. **Stats bar (top)**: all 5 meters as labelled values with color coding (amber→red as they drop), plus day / heading / wind
2. **Narrative (center)**: scrollable log of current watch events in serif parchment style; new entries append, player can scroll up
3. **Actions (bottom)**: buttons generated from available actions given current context (at sea vs. in port, rank, nerve state). Disabled states for unavailable options with tooltip explaining why.
