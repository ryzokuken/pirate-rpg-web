import type { World } from '../ecs/types.ts';
import { getComponent, addComponent } from '../ecs/world.ts';
import { RECIPES } from '../data/recipes.ts';
import { hasItem, removeItem, addItem } from '../components/inventory.ts';
import { awardXp } from './skills.ts';

export interface CraftResult {
  success: boolean;
  narrativeLine: string;
}

export function craftItem(world: World, recipeId: string): CraftResult {
  const recipe = RECIPES[recipeId];
  if (!recipe) {
    return { success: false, narrativeLine: 'Unknown recipe.' };
  }

  const pid = world.playerId;
  const inventory = getComponent(world, 'inventory', pid);
  const skills = getComponent(world, 'skills', pid);

  if (!inventory || !skills) {
    return { success: false, narrativeLine: '' };
  }

  for (const input of recipe.inputs) {
    if (!hasItem(inventory, input.itemId, input.qty)) {
      return {
        success: false,
        narrativeLine: `You need ${input.qty}× ${input.itemId} to craft this.`,
      };
    }
  }

  let updatedInventory = inventory;
  for (const input of recipe.inputs) {
    const removed = removeItem(updatedInventory, input.itemId, input.qty);
    if (!removed) return { success: false, narrativeLine: 'Crafting failed.' };
    updatedInventory = removed;
  }

  updatedInventory = addItem(
    updatedInventory, recipe.output.itemId, recipe.output.qty,
  );
  addComponent(world, 'inventory', pid, updatedInventory);

  let updatedSkills = skills;
  if (recipe.awardSkill && recipe.awardXp) {
    updatedSkills = awardXp(updatedSkills, recipe.awardSkill, recipe.awardXp);
    addComponent(world, 'skills', pid, updatedSkills);
  }

  return {
    success: true,
    narrativeLine: 'You cook the fish properly. The smell makes your stomach growl.',
  };
}
