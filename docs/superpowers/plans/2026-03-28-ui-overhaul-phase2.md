# UI Overhaul Phase 2 — Panels Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build all six full-screen panel overlays (Character, Skills, Inventory, Crew, Map, Quests) with tooltipped stats, wired into the existing panel toggle system.

**Architecture:** Each panel is a standalone Preact component rendered inside the existing `renderPanel()` switch in `App.tsx`. Panels read from `World` (ECS state) and display data with `Tooltip` wrappers. Map and Quests panels are lightweight stubs since no backing ECS data exists yet. All panels share a common close-button pattern.

**Tech Stack:** Preact, @preact/signals, TypeScript, existing ECS types

---

## File Structure

```
src/ui/
  App.tsx                  — modify: wire panel imports into renderPanel()
  panels/
    PanelShell.tsx         — create: shared close-button + title wrapper
    Character.tsx          — create: attributes, survival, wounds, rank, constitution
    Skills.tsx             — create: 15 skills grouped by category with XP bars
    Inventory.tsx          — create: item grid + detail view
    Crew.tsx               — create: NPC roster with relationship bars
    Map.tsx                — create: stub with "coming soon" message
    Quests.tsx             — create: stub with "coming soon" message
  components/
    Tooltip.tsx            — exists: used by all panels
  styles.css               — modify: add panel-specific CSS
```

No ECS/systems/engine changes. All data is read-only from `World`.

---

### Task 1: PanelShell — shared panel wrapper

**Files:**
- Create: `src/ui/panels/PanelShell.tsx`
- Modify: `src/styles.css`

- [ ] **Step 1: Create PanelShell component**

Create `src/ui/panels/PanelShell.tsx`:

```tsx
import type { ComponentChildren } from 'preact';
import type { UIState } from '../state.ts';

interface PanelShellProps {
  title: string;
  ui: UIState;
  children: ComponentChildren;
}

export function PanelShell({ title, ui, children }: PanelShellProps) {
  return (
    <div class="panel">
      <div class="panel-header">
        <button
          class="panel-close"
          onClick={() => { ui.panel.value = 'none'; }}
          aria-label="Close panel"
        >
          ← Back
        </button>
        <h2 class="panel-title">{title}</h2>
      </div>
      <div class="panel-body">
        {children}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Add panel shell CSS**

Add to `src/styles.css` (before the `/* Responsive */` media query block):

```css
/* Panel shell */
.panel {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: var(--space-2);
}

.panel-header {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin-bottom: var(--space-3);
  flex-shrink: 0;
}

.panel-title {
  font-family: Georgia, 'Times New Roman', serif;
  font-size: var(--text-xl);
  color: var(--accent-gold);
  font-weight: normal;
}

.panel-body {
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  scrollbar-width: thin;
  scrollbar-color: var(--border) transparent;
}
```

- [ ] **Step 3: Verify typecheck**

```bash
pnpm typecheck
```

Expected: passes.

- [ ] **Step 4: Commit**

```bash
git add src/ui/panels/PanelShell.tsx src/styles.css
git commit -m "feat(ui): PanelShell shared wrapper with close + title"
```

---

### Task 2: Character panel

**Files:**
- Create: `src/ui/panels/Character.tsx`
- Modify: `src/styles.css`

- [ ] **Step 1: Create Character panel**

Create `src/ui/panels/Character.tsx`:

```tsx
import type { World } from '../../ecs/types.ts';
import { getComponent } from '../../ecs/world.ts';
import type { SurvivalComponent } from '../../components/survival.ts';
import type { AttributesComponent } from '../../components/attributes.ts';
import { constitution } from '../../components/attributes.ts';
import { Rank, RANK_NAMES } from '../../components/rank.ts';
import type { Wound } from '../../components/wounds.ts';
import { Tooltip } from '../components/Tooltip.tsx';
import type { UIState } from '../state.ts';
import { PanelShell } from './PanelShell.tsx';

const ATTR_TOOLTIPS: Record<string, string> = {
  brawn: 'Affects melee, intimidation, inventory capacity. Primary for work/combat actions.',
  finesse: 'Affects seamanship, marksmanship, sleight of hand, lockpicking. Primary for most ship work.',
  wits: 'Affects navigation, medicine, cooking, fishing, trade. Primary for crafting and mental tasks.',
  swagger: 'Affects deception, persuasion, intimidation. Primary for social actions.',
};

const SURVIVAL_TOOLTIPS: Record<string, string> = {
  belly: 'Food level. Below 50: vigor recovery slowed. Below 25: −15 to all skill checks.',
  hydration: 'Water level. Drops fastest during hard work. Below 25: −15 to skill checks.',
  vigor: 'Energy and stamina. Below 50: nerve starts dropping. Rest to recover.',
  nerve: 'Mental state. Optimal 35–70. Below 35: social actions locked. Above 75: reckless.',
  sobriety: 'Alcohol level. Below 25: −10 to skill checks, nerve drops. Rises slowly over time.',
};

function meterClass(v: number): string {
  if (v < 25) return 'meter-critical';
  if (v < 50) return 'meter-low';
  return 'meter-ok';
}

function cascadeText(s: SurvivalComponent): string {
  const effects: string[] = [];
  if (s.belly < 50) effects.push('Low Belly → Vigor recovery reduced (−4/watch)');
  if (s.vigor < 50) effects.push('Low Vigor → Nerve dropping (−4/watch)');
  if (s.sobriety < 25) effects.push('Drunk → Nerve dropping (−2/watch)');
  return effects.length > 0 ? effects.join('. ') : 'No active cascades.';
}

interface CharacterProps {
  world: World;
  ui: UIState;
}

export function Character({ world, ui }: CharacterProps) {
  const survival = getComponent(world, 'survival', world.playerId);
  const attrs = getComponent(world, 'attributes', world.playerId);
  const wounds = getComponent(world, 'wounds', world.playerId);
  const rankComp = getComponent(world, 'rank', world.playerId);

  if (!survival || !attrs || !wounds || !rankComp) return null;

  const con = constitution(attrs);

  return (
    <PanelShell title="Character" ui={ui}>
      <section class="char-section">
        <h3 class="char-heading">Attributes</h3>
        <div class="char-attrs">
          {(Object.entries(attrs) as [string, number][]).map(([key, val]) => (
            <Tooltip key={key} text={ATTR_TOOLTIPS[key] ?? key}>
              <span class="char-attr">
                <span class="char-attr-name">{key}</span>
                <span class="char-attr-value">{val}</span>
              </span>
            </Tooltip>
          ))}
          <Tooltip text={`Constitution = floor((Brawn + Finesse) / 4) = ${con}`}>
            <span class="char-attr">
              <span class="char-attr-name">constitution</span>
              <span class="char-attr-value">{con}</span>
            </span>
          </Tooltip>
        </div>
      </section>

      <section class="char-section">
        <h3 class="char-heading">
          <Tooltip text={cascadeText(survival)}>
            <span>Survival</span>
          </Tooltip>
        </h3>
        <div class="char-meters">
          {(Object.entries(survival) as [string, number][]).map(([key, val]) => (
            <Tooltip key={key} text={SURVIVAL_TOOLTIPS[key] ?? key}>
              <div class="char-meter-row">
                <span class="char-meter-name">{key}</span>
                <span class="meter-bar char-meter-bar">
                  <span
                    class={`meter-fill ${meterClass(val)}`}
                    style={{ width: `${val}%` }}
                  />
                </span>
                <span class={`meter-value ${meterClass(val)}`}>
                  {Math.round(val)}
                </span>
              </div>
            </Tooltip>
          ))}
        </div>
      </section>

      {wounds.wounds.length > 0 && (
        <section class="char-section">
          <h3 class="char-heading">Wounds</h3>
          <div class="char-wounds">
            {wounds.wounds.map((w: Wound, i: number) => (
              <Tooltip
                key={i}
                text={`${w.type} wound. ${w.treated ? 'Treated' : `Untreated — infection in ${w.infectionTimer} watches`}. Heavy work worsens infection.`}
              >
                <span class={`char-wound char-wound-${w.severity}`}>
                  {w.severity} {w.type}{w.treated ? '' : ` (${w.infectionTimer}w)`}
                </span>
              </Tooltip>
            ))}
          </div>
        </section>
      )}

      <section class="char-section">
        <h3 class="char-heading">Rank</h3>
        <Tooltip text={`Current rank: ${RANK_NAMES[rankComp.rank]}. Rank progression is based on crew standing and demonstrated skill.`}>
          <span class="char-rank">{RANK_NAMES[rankComp.rank]}</span>
        </Tooltip>
      </section>
    </PanelShell>
  );
}
```

- [ ] **Step 2: Add character panel CSS**

Add to `src/styles.css` (before the `/* Responsive */` media query):

```css
/* Character panel */
.char-section {
  border-bottom: 1px solid var(--border);
  padding-bottom: var(--space-2);
}

.char-section:last-child { border-bottom: none; }

.char-heading {
  font-family: 'Courier New', monospace;
  font-size: var(--text-lg);
  color: var(--accent-gold);
  font-weight: normal;
  margin-bottom: var(--space-1);
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.char-attrs {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.char-attr {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-width: 4rem;
}

.char-attr-name {
  font-family: 'Courier New', monospace;
  font-size: var(--text-sm);
  color: var(--text-dim);
  text-transform: capitalize;
}

.char-attr-value {
  font-family: 'Courier New', monospace;
  font-size: var(--text-lg);
  color: var(--text-primary);
  font-weight: bold;
}

.char-meters {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

.char-meter-row {
  display: flex;
  align-items: center;
  gap: var(--space-1);
}

.char-meter-name {
  font-family: 'Courier New', monospace;
  font-size: var(--text-sm);
  color: var(--text-dim);
  text-transform: capitalize;
  width: 5.5rem;
}

.char-meter-bar { width: 8rem; }

.char-wounds {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-1);
}

.char-wound {
  font-family: 'Courier New', monospace;
  font-size: var(--text-sm);
  padding: 0.2rem 0.5rem;
  border-radius: 2px;
  border: 1px solid var(--border);
  text-transform: capitalize;
}

.char-wound-light    { color: var(--text-primary); }
.char-wound-serious  { color: var(--accent-gold); }
.char-wound-critical { color: #c03030; border-color: #c03030; }

.char-rank {
  font-family: Georgia, 'Times New Roman', serif;
  font-size: var(--text-lg);
  color: var(--text-primary);
}
```

- [ ] **Step 3: Verify**

```bash
pnpm typecheck
```

Expected: passes.

- [ ] **Step 4: Commit**

```bash
git add src/ui/panels/Character.tsx src/styles.css
git commit -m "feat(ui): Character panel with tooltipped attributes, survival, wounds, rank"
```

---

### Task 3: Skills panel

**Files:**
- Create: `src/ui/panels/Skills.tsx`
- Modify: `src/styles.css`

- [ ] **Step 1: Create Skills panel**

Create `src/ui/panels/Skills.tsx`:

```tsx
import type { World } from '../../ecs/types.ts';
import { getComponent } from '../../ecs/world.ts';
import type { SkillName } from '../../components/skills.ts';
import { SKILL_NAMES } from '../../components/skills.ts';
import { XP_THRESHOLDS } from '../../systems/skills.ts';
import { Tooltip } from '../components/Tooltip.tsx';
import type { UIState } from '../state.ts';
import { PanelShell } from './PanelShell.tsx';

const SKILL_CATEGORIES: { name: string; skills: SkillName[] }[] = [
  { name: 'Seamanship', skills: ['seamanship', 'rigging', 'navigation'] },
  { name: 'Combat',     skills: ['melee', 'marksmanship', 'intimidation'] },
  { name: 'Roguery',    skills: ['sleightOfHand', 'lockpicking', 'stealth'] },
  { name: 'Social',     skills: ['deception', 'persuasion', 'trade'] },
  { name: 'Craft',      skills: ['medicine', 'cooking', 'fishing'] },
];

const SKILL_TOOLTIPS: Record<SkillName, string> = {
  seamanship:   'Ship handling, sail work. Check: (Finesse×4 + Brawn×2 + level/2) − penalty.',
  rigging:      'Rope work, mast climbing. Check: (Finesse×4 + Brawn×2 + level/2) − penalty.',
  navigation:   'Reading stars and charts. Check: (Wits×4 + Finesse×2 + level/2) − penalty.',
  melee:        'Close-quarters fighting. Check: (Brawn×4 + Finesse×2 + level/2) − penalty.',
  marksmanship: 'Pistol and musket aim. Check: (Finesse×4 + Wits×2 + level/2) − penalty.',
  intimidation: 'Threatening presence. Check: (Swagger×4 + Brawn×2 + level/2) − penalty.',
  sleightOfHand:'Pickpocketing, palming. Check: (Finesse×4 + Wits×2 + level/2) − penalty.',
  lockpicking:  'Picking locks and mechanisms. Check: (Finesse×4 + Wits×2 + level/2) − penalty.',
  stealth:      'Moving unseen and unheard. Check: (Finesse×4 + Wits×2 + level/2) − penalty.',
  deception:    'Lying convincingly. Check: (Swagger×4 + Wits×2 + level/2) − penalty.',
  persuasion:   'Convincing through charm. Check: (Swagger×4 + Wits×2 + level/2) − penalty.',
  trade:        'Buying, selling, appraising. Check: (Wits×4 + Swagger×2 + level/2) − penalty.',
  medicine:     'Treating wounds, preventing infection. Check: (Wits×4 + Finesse×2 + level/2) − penalty.',
  cooking:      'Preparing food for nutrition. Check: (Wits×4 + Finesse×2 + level/2) − penalty.',
  fishing:      'Catching fish from sea or shore. Check: (Finesse×4 + Wits×2 + level/2) − penalty.',
};

function formatSkillName(name: string): string {
  return name.replace(/([A-Z])/g, ' $1').replace(/^./, c => c.toUpperCase());
}

interface SkillsProps {
  world: World;
  ui: UIState;
}

export function Skills({ world, ui }: SkillsProps) {
  const skills = getComponent(world, 'skills', world.playerId);
  if (!skills) return null;

  return (
    <PanelShell title="Skills" ui={ui}>
      {SKILL_CATEGORIES.map(cat => (
        <section key={cat.name} class="skill-category">
          <h3 class="char-heading">{cat.name}</h3>
          <div class="skill-list">
            {cat.skills.map(name => {
              const data = skills[name];
              const nextXp = data.level < 9
                ? XP_THRESHOLDS[data.level + 1]!
                : XP_THRESHOLDS[9]!;
              const currentXp = XP_THRESHOLDS[data.level]!;
              const progress = data.level < 9
                ? ((data.xp - currentXp) / (nextXp - currentXp)) * 100
                : 100;
              const used = data.level > 0 || data.xp > 0;

              return (
                <Tooltip key={name} text={SKILL_TOOLTIPS[name]}>
                  <div class={`skill-row${used ? '' : ' skill-unused'}`}>
                    <span class="skill-name">{formatSkillName(name)}</span>
                    <span class="skill-level">Lv {data.level}</span>
                    <span class="meter-bar skill-xp-bar">
                      <span
                        class="meter-fill meter-ok"
                        style={{ width: `${progress}%` }}
                      />
                    </span>
                    <span class="skill-xp-text">
                      {data.xp}/{nextXp}
                    </span>
                  </div>
                </Tooltip>
              );
            })}
          </div>
        </section>
      ))}
    </PanelShell>
  );
}
```

- [ ] **Step 2: Add skills panel CSS**

Add to `src/styles.css` (before `/* Responsive */`):

```css
/* Skills panel */
.skill-category {
  border-bottom: 1px solid var(--border);
  padding-bottom: var(--space-2);
}

.skill-category:last-child { border-bottom: none; }

.skill-list {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.skill-row {
  display: flex;
  align-items: center;
  gap: var(--space-1);
  font-family: 'Courier New', monospace;
  font-size: var(--text-sm);
}

.skill-row.skill-unused { opacity: 0.4; }

.skill-name {
  width: 7rem;
  color: var(--text-primary);
}

.skill-level {
  width: 2.5rem;
  color: var(--accent-gold);
  text-align: center;
}

.skill-xp-bar { width: 5rem; }

.skill-xp-text {
  width: 3.5rem;
  color: var(--text-muted);
  font-size: 0.65rem;
  text-align: right;
}
```

- [ ] **Step 3: Verify**

```bash
pnpm typecheck
```

- [ ] **Step 4: Commit**

```bash
git add src/ui/panels/Skills.tsx src/styles.css
git commit -m "feat(ui): Skills panel with XP bars and skill check tooltips"
```

---

### Task 4: Inventory panel

**Files:**
- Create: `src/ui/panels/Inventory.tsx`
- Modify: `src/styles.css`

- [ ] **Step 1: Create Inventory panel**

Create `src/ui/panels/Inventory.tsx`:

```tsx
import { useState } from 'preact/hooks';
import type { World } from '../../ecs/types.ts';
import { getComponent } from '../../ecs/world.ts';
import type { ItemSlot } from '../../components/inventory.ts';
import { ITEMS } from '../../data/items.ts';
import type { UIState } from '../state.ts';
import { PanelShell } from './PanelShell.tsx';

function tagIcon(tags: string[]): string {
  if (tags.includes('food')) return '🍖';
  if (tags.includes('drink')) return '🍺';
  if (tags.includes('medicine')) return '💊';
  if (tags.includes('tool')) return '🔧';
  if (tags.includes('weapon')) return '⚔';
  if (tags.includes('document')) return '📜';
  if (tags.includes('treasure')) return '💰';
  return '📦';
}

function describeItem(itemId: string): string {
  const def = ITEMS[itemId];
  if (!def) return 'Unknown item.';
  const parts: string[] = [];
  if (def.bellyRestore) parts.push(`Restores ${def.bellyRestore} belly`);
  if (def.hydrationRestore) parts.push(`Restores ${def.hydrationRestore} hydration`);
  if (def.sobrietyChange) parts.push(`Sobriety ${def.sobrietyChange > 0 ? '+' : ''}${def.sobrietyChange}`);
  if (def.nerveChange) parts.push(`Nerve ${def.nerveChange > 0 ? '+' : ''}${def.nerveChange}`);
  return parts.length > 0 ? parts.join('. ') + '.' : 'No special effects.';
}

interface InventoryProps {
  world: World;
  ui: UIState;
}

export function Inventory({ world, ui }: InventoryProps) {
  const inv = getComponent(world, 'inventory', world.playerId);
  if (!inv) return null;

  const [selected, setSelected] = useState<string | null>(null);
  const selectedSlot = inv.slots.find(s => s.itemId === selected);
  const selectedDef = selected != null ? ITEMS[selected] : undefined;

  return (
    <PanelShell title="Inventory" ui={ui}>
      <div class="inv-capacity">
        <span class="inv-capacity-label">Capacity</span>
        <span class="inv-capacity-value">
          {inv.slots.reduce((n, s) => n + s.quantity, 0)} / {inv.capacity}
        </span>
      </div>

      {inv.slots.length === 0 ? (
        <p class="inv-empty">Your pockets are empty.</p>
      ) : (
        <div class="inv-grid">
          {inv.slots.map((slot: ItemSlot) => {
            const def = ITEMS[slot.itemId];
            if (!def) return null;
            const isSelected = selected === slot.itemId;
            return (
              <button
                key={slot.itemId}
                class={`inv-item${isSelected ? ' inv-item-selected' : ''}`}
                onClick={() => setSelected(isSelected ? null : slot.itemId)}
              >
                <span class="inv-item-icon">{tagIcon(def.tags)}</span>
                <span class="inv-item-name">{def.name}</span>
                {slot.quantity > 1 && (
                  <span class="inv-item-qty">×{slot.quantity}</span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {selectedDef != null && selectedSlot != null && (
        <div class="inv-detail">
          <h3 class="inv-detail-name">
            {tagIcon(selectedDef.tags)} {selectedDef.name}
          </h3>
          <p class="inv-detail-desc">{describeItem(selected!)}</p>
          <div class="inv-detail-meta">
            <span>Weight: {selectedDef.weight}</span>
            <span>Value: {selectedDef.value}</span>
            <span>Qty: {selectedSlot.quantity}</span>
          </div>
        </div>
      )}
    </PanelShell>
  );
}
```

- [ ] **Step 2: Add inventory panel CSS**

Add to `src/styles.css` (before `/* Responsive */`):

```css
/* Inventory panel */
.inv-capacity {
  display: flex;
  justify-content: space-between;
  font-family: 'Courier New', monospace;
  font-size: var(--text-sm);
  padding-bottom: var(--space-1);
  border-bottom: 1px solid var(--border);
}

.inv-capacity-label { color: var(--text-dim); }
.inv-capacity-value { color: var(--accent-gold); }

.inv-empty {
  color: var(--text-dim);
  font-style: italic;
  font-size: var(--text-base);
}

.inv-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(8rem, 1fr));
  gap: 0.35rem;
}

.inv-item {
  background: var(--btn-sea);
  border: 1px solid var(--btn-border);
  color: var(--text-primary);
  font-family: 'Courier New', monospace;
  font-size: var(--text-sm);
  padding: 0.4rem;
  cursor: pointer;
  border-radius: 2px;
  display: flex;
  align-items: center;
  gap: 0.3rem;
  text-align: left;
  transition: border-color 0.1s;
}

.inv-item:hover { border-color: var(--accent-gold); }
.inv-item-selected { border-color: var(--accent-gold); background: var(--bg-hover); }

.inv-item-icon { font-size: 1.1rem; }
.inv-item-name { flex: 1; }
.inv-item-qty { color: var(--text-muted); font-size: 0.65rem; }

.inv-detail {
  border-top: 1px solid var(--border);
  padding-top: var(--space-2);
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.inv-detail-name {
  font-family: Georgia, 'Times New Roman', serif;
  font-size: var(--text-lg);
  color: var(--accent-gold);
  font-weight: normal;
}

.inv-detail-desc {
  font-size: var(--text-base);
  color: var(--text-primary);
  line-height: 1.6;
}

.inv-detail-meta {
  display: flex;
  gap: var(--space-3);
  font-family: 'Courier New', monospace;
  font-size: var(--text-sm);
  color: var(--text-dim);
}
```

- [ ] **Step 3: Verify**

```bash
pnpm typecheck
```

- [ ] **Step 4: Commit**

```bash
git add src/ui/panels/Inventory.tsx src/styles.css
git commit -m "feat(ui): Inventory panel with item grid and detail view"
```

---

### Task 5: Crew panel

**Files:**
- Create: `src/ui/panels/Crew.tsx`
- Modify: `src/styles.css`

- [ ] **Step 1: Create Crew panel**

Create `src/ui/panels/Crew.tsx`:

```tsx
import type { World } from '../../ecs/types.ts';
import { getComponent } from '../../ecs/world.ts';
import type { NpcComponent } from '../../components/npc.ts';
import { PERSONALITY_WEIGHTS } from '../../components/npc.ts';
import { Tooltip } from '../components/Tooltip.tsx';
import type { UIState } from '../state.ts';
import { PanelShell } from './PanelShell.tsx';

const TRACKS: { key: 'respect' | 'trust' | 'liking'; label: string }[] = [
  { key: 'respect', label: 'Respect' },
  { key: 'trust',   label: 'Trust' },
  { key: 'liking',  label: 'Liking' },
];

function trackTooltip(npc: NpcComponent, track: string): string {
  const primary = PERSONALITY_WEIGHTS[npc.personality];
  const isPrimary = primary === track;
  return `${track} with ${npc.name}. ${isPrimary ? `This is their primary track (${npc.personality} personality).` : 'Secondary track.'} Raised by positive interactions, lowered by neglect or conflict.`;
}

function trackClass(value: number): string {
  if (value < 25) return 'meter-critical';
  if (value < 50) return 'meter-low';
  return 'meter-ok';
}

interface CrewProps {
  world: World;
  ui: UIState;
}

export function Crew({ world, ui }: CrewProps) {
  return (
    <PanelShell title="Ship & Crew" ui={ui}>
      {world.crewIds.map(id => {
        const npc = getComponent(world, 'npc', id);
        if (!npc) return null;

        return (
          <div key={id} class="crew-card">
            <div class="crew-card-header">
              <span class="crew-name">{npc.name}</span>
              <Tooltip text={`${npc.personality} personality — weights ${PERSONALITY_WEIGHTS[npc.personality]} most heavily.`}>
                <span class="crew-role">{npc.role}</span>
              </Tooltip>
            </div>
            <div class="crew-tracks">
              {TRACKS.map(({ key, label }) => {
                const val = npc[key];
                const primary = PERSONALITY_WEIGHTS[npc.personality] === key;
                return (
                  <Tooltip key={key} text={trackTooltip(npc, label)}>
                    <div class="crew-track-row">
                      <span class={`crew-track-label${primary ? ' crew-track-primary' : ''}`}>
                        {label}
                      </span>
                      <span class="meter-bar crew-track-bar">
                        <span
                          class={`meter-fill ${trackClass(val)}`}
                          style={{ width: `${val}%` }}
                        />
                      </span>
                      <span class={`meter-value ${trackClass(val)}`}>
                        {val}
                      </span>
                    </div>
                  </Tooltip>
                );
              })}
            </div>
          </div>
        );
      })}
    </PanelShell>
  );
}
```

- [ ] **Step 2: Add crew panel CSS**

Add to `src/styles.css` (before `/* Responsive */`):

```css
/* Crew panel */
.crew-card {
  border: 1px solid var(--border);
  border-radius: 3px;
  padding: var(--space-2);
  background: var(--bg-panel);
}

.crew-card-header {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  margin-bottom: var(--space-1);
}

.crew-name {
  font-family: Georgia, 'Times New Roman', serif;
  font-size: var(--text-lg);
  color: var(--accent-gold);
}

.crew-role {
  font-family: 'Courier New', monospace;
  font-size: var(--text-sm);
  color: var(--text-dim);
}

.crew-tracks {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.crew-track-row {
  display: flex;
  align-items: center;
  gap: var(--space-1);
}

.crew-track-label {
  font-family: 'Courier New', monospace;
  font-size: var(--text-sm);
  color: var(--text-dim);
  width: 4rem;
}

.crew-track-label.crew-track-primary {
  color: var(--accent-gold);
}

.crew-track-bar { width: 6rem; }
```

- [ ] **Step 3: Verify**

```bash
pnpm typecheck
```

- [ ] **Step 4: Commit**

```bash
git add src/ui/panels/Crew.tsx src/styles.css
git commit -m "feat(ui): Crew panel with NPC relationship bars and personality tooltips"
```

---

### Task 6: Map and Quests stubs

**Files:**
- Create: `src/ui/panels/Map.tsx`
- Create: `src/ui/panels/Quests.tsx`

- [ ] **Step 1: Create Map stub**

Create `src/ui/panels/Map.tsx`:

```tsx
import type { UIState } from '../state.ts';
import { PanelShell } from './PanelShell.tsx';

interface MapProps {
  ui: UIState;
}

export function Map({ ui }: MapProps) {
  return (
    <PanelShell title="World Map" ui={ui}>
      <p class="inv-empty">
        The map is blank. You remember nothing before the sea.
      </p>
      <p class="inv-empty">
        Explore, talk to strangers, and take risks to fill it in.
      </p>
    </PanelShell>
  );
}
```

- [ ] **Step 2: Create Quests stub**

Create `src/ui/panels/Quests.tsx`:

```tsx
import type { UIState } from '../state.ts';
import { PanelShell } from './PanelShell.tsx';

interface QuestsProps {
  ui: UIState;
}

export function Quests({ ui }: QuestsProps) {
  return (
    <PanelShell title="Quests & Knowledge" ui={ui}>
      <p class="inv-empty">
        No quests yet. The crew call you Stranger — perhaps that will change.
      </p>
    </PanelShell>
  );
}
```

- [ ] **Step 3: Verify**

```bash
pnpm typecheck
```

- [ ] **Step 4: Commit**

```bash
git add src/ui/panels/Map.tsx src/ui/panels/Quests.tsx
git commit -m "feat(ui): Map and Quests panel stubs"
```

---

### Task 7: Wire all panels into App.tsx

**Files:**
- Modify: `src/ui/App.tsx`

- [ ] **Step 1: Replace renderPanel with real panel imports**

Update `src/ui/App.tsx`. Replace the entire file:

```tsx
import type { World } from '../ecs/types.ts';
import type { ActionId } from '../systems/actions.ts';
import type { UIState, PanelView } from './state.ts';
import { Header } from './layout/Header.tsx';
import { Ocean } from './scenes/Ocean.tsx';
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
      return <Ocean world={world} onAction={onAction} />;
    default:
      return <p>Scene: {scene.type} (coming soon)</p>;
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

- [ ] **Step 2: Remove old panel-overlay CSS**

The `.panel-overlay` and inline `.panel-close` rules in `src/styles.css` are no longer used (replaced by PanelShell). Remove them:

Delete these rules from styles.css:
```css
/* Panel overlay */
.panel-overlay { padding: var(--space-3); }
```

Keep `.panel-close` rule — it's still used by PanelShell.

- [ ] **Step 3: Verify everything works**

```bash
pnpm typecheck
pnpm test
```

Expected: all 30 tests pass, zero type errors.

- [ ] **Step 4: Commit**

```bash
git add src/ui/App.tsx src/styles.css
git commit -m "feat(ui): wire all six panels into App — panels are live"
```

---

### Task 8: Final verification

- [ ] **Step 1: Run full suite**

```bash
pnpm check
pnpm test
```

Expected: zero errors, zero warnings, 30/30 tests.

- [ ] **Step 2: Visual verification (dev server)**

```bash
pnpm dev
```

Verify:
- All 6 panel icons in header toggle their respective panels
- Character panel: 4 attributes with tooltips, 5 survival meters with bars, rank displayed, constitution shown
- Skills panel: 15 skills in 5 categories, XP bars with progress, unused skills dimmed
- Inventory panel: capacity shown, empty state message (no items at game start), grid layout ready
- Crew panel: 3 NPCs (Bosun Hargreaves, Cook Mara, Old Pete) with 3 relationship bars each, personality tooltips
- Map panel: stub message
- Quests panel: stub message
- Clicking ← Back on any panel returns to the ocean scene
- All tooltips appear on hover and focus

- [ ] **Step 3: Commit any fixes**

Only if needed.

---

## What Phase 3 covers (next plan)

- City/Port scene with location grid and discovery states
- Location Interior scene with contextual action list
- Combat scene layout
- Activity scene layout
