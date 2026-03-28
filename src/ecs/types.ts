import type { SurvivalComponent } from '../components/survival.ts';
import type { AttributesComponent } from '../components/attributes.ts';
import type { SkillsComponent } from '../components/skills.ts';
import type { InventoryComponent } from '../components/inventory.ts';
import type { WoundsComponent } from '../components/wounds.ts';
import type { RankComponent } from '../components/rank.ts';
import type { NpcComponent } from '../components/npc.ts';
import type { DiscoveryComponent } from '../components/discovery.ts';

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
  discovery:  ComponentMap<DiscoveryComponent>;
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
