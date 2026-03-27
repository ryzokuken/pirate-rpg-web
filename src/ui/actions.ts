import type { World } from '../ecs/types.ts';
import type { ActionId } from '../systems/actions.ts';
import { getAvailableActions, ACTIONS } from '../systems/actions.ts';

export function renderActions(world: World, onAction: (id: ActionId) => void): void {
  const el = document.querySelector('#actions');
  if (!el) return;
  el.replaceChildren();
  const availableIds = new Set(getAvailableActions(world).map(a => a.id));
  for (const action of ACTIONS) {
    const btn = document.createElement('button');
    btn.className = 'action-btn';
    btn.textContent = action.label;
    btn.title = action.description;
    btn.disabled = !availableIds.has(action.id);
    if (!btn.disabled) {
      btn.addEventListener('click', () => onAction(action.id));
    }
    el.appendChild(btn);
  }
}
