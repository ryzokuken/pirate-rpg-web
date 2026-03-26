import { describe, it, expect } from 'vitest';
import { evaluateTriggers } from './events.ts';
import { createWorld, createEntity, addComponent } from '../ecs/world.ts';
import { createSurvival } from '../components/survival.ts';
import { createSkills } from '../components/skills.ts';

function makeWorld() {
  const world = createWorld();
  const id = createEntity(world);
  world.playerId = id;
  addComponent(world, 'survival', id, createSurvival());
  addComponent(world, 'skills',   id, createSkills());
  return world;
}

describe('evaluateTriggers', () => {
  it('returns null when probability never fires', () => {
    const orig = Math.random;
    Math.random = () => 0.99;
    expect(evaluateTriggers(makeWorld())).toBeNull();
    Math.random = orig;
  });

  it('returns an event when probability always fires', () => {
    const orig = Math.random;
    Math.random = () => 0.001;
    expect(evaluateTriggers(makeWorld())).not.toBeNull();
    Math.random = orig;
  });
});
