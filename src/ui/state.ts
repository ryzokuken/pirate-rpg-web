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

export function enterLocation(
  ui: UIState,
  locationId: string,
): void {
  ui.panel.value = 'none';
  ui.scene.value = { type: 'location', locationId };
}

export function returnToCity(
  ui: UIState,
  portId: string,
): void {
  ui.scene.value = { type: 'city', portId };
}
