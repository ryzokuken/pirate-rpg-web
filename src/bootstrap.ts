import { createWorld, createEntity, addComponent } from './ecs/world.ts';
import { createSurvival } from './components/survival.ts';
import { createAttributes } from './components/attributes.ts';
import { createSkills } from './components/skills.ts';
import { createInventory, addItem } from './components/inventory.ts';
import { createWounds } from './components/wounds.ts';
import { createRank } from './components/rank.ts';
import { createNpc } from './components/npc.ts';
import { createDiscovery } from './components/discovery.ts';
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
  const startingInv = [
    ['hardtack',    3],
    ['water_ration', 2],
    ['bandages',    1],
  ] as const;
  let inv = { ...createInventory(attrs.brawn), coin: 50 };
  for (const [itemId, qty] of startingInv) {
    inv = addItem(inv, itemId, qty);
  }
  addComponent(world, 'inventory',  playerId, inv);
  addComponent(world, 'wounds',     playerId, createWounds());
  addComponent(world, 'rank',       playerId, createRank());
  addComponent(world, 'discovery',  playerId, createDiscovery(['docks', 'tavern', 'market']));
  for (const template of NPC_TEMPLATES) {
    const npcId = createEntity(world);
    addComponent(world, 'npc', npcId, createNpc(template.name, template.role, template.personality, template.id));
    world.crewIds.push(npcId);
  }
  world.log = [
    'You wake to the creak of timber and the smell of salt water and bilge.',
    'Three days ago you were pulled from the sea, half-drowned, unable to remember how you got there.',
    'The crew call you Stranger. For now, that is enough.',
  ];
  return world;
}
