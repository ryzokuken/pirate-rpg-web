import { useState } from 'preact/hooks';
import type { World } from '../../ecs/types.ts';
import { getComponent } from '../../ecs/world.ts';
import { ITEMS } from '../../data/items.ts';
import type { ItemDef } from '../../data/items.ts';
import type { UIState } from '../state.ts';
import { Tooltip } from '../components/Tooltip.tsx';
import { PanelShell } from './PanelShell.tsx';

const TAG_ICONS: Record<string, string> = {
  food:      '🍖',
  drink:     '🍺',
  medicine:  '💊',
  tool:      '🔧',
  weapon:    '⚔',
  document:  '📜',
  treasure:  '💰',
};

const DEFAULT_ICON = '📦';

function itemIcon(tags: string[]): string {
  for (const tag of tags) {
    if (tag in TAG_ICONS) return TAG_ICONS[tag]!;
  }
  return DEFAULT_ICON;
}

function buildDescription(item: ItemDef): string {
  const parts: string[] = [];
  if (item.bellyRestore     !== undefined) parts.push(`Restores ${item.bellyRestore} belly.`);
  if (item.hydrationRestore !== undefined) parts.push(`Restores ${item.hydrationRestore} hydration.`);
  if (item.sobrietyChange   !== undefined) {
    parts.push(item.sobrietyChange > 0
      ? `Raises sobriety by ${item.sobrietyChange}.`
      : `Lowers sobriety by ${Math.abs(item.sobrietyChange)}.`);
  }
  if (item.nerveChange !== undefined) {
    parts.push(item.nerveChange > 0
      ? `Raises nerve by ${item.nerveChange}.`
      : `Lowers nerve by ${Math.abs(item.nerveChange)}.`);
  }
  return parts.length > 0 ? parts.join(' ') : 'No special effects.';
}

interface Props {
  world: World;
  ui: UIState;
  onUseItem: (itemId: string) => void;
}

function isUsable(item: ItemDef): boolean {
  return (
    item.bellyRestore     !== undefined
    || item.hydrationRestore !== undefined
    || item.sobrietyChange   !== undefined
    || item.nerveChange      !== undefined
  );
}

export function Inventory({ world, ui, onUseItem }: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const inv = getComponent(world, 'inventory', world.playerId);

  if (!inv || inv.slots.length === 0) {
    return (
      <PanelShell title="Inventory" ui={ui}>
        <p class="inv-empty">Your pockets are empty.</p>
      </PanelShell>
    );
  }

  const usedSlots = inv.slots.reduce((sum, s) => sum + s.quantity, 0);
  const selectedItem = selectedId !== null
    ? (ITEMS[selectedId] ?? null)
    : null;
  const selectedSlot = selectedId !== null
    ? (inv.slots.find(s => s.itemId === selectedId) ?? null)
    : null;

  return (
    <PanelShell title="Inventory" ui={ui}>

      <Tooltip text="Total items carried vs. maximum capacity. Brawn increases capacity.">
        <p class="inv-capacity">
          <span class="inv-capacity-label">Carrying</span>
          <span class="inv-capacity-value">{usedSlots} / {inv.capacity}</span>
        </p>
      </Tooltip>

      <ul class="inv-grid" aria-label="Item grid">
        {inv.slots.map(slot => {
          const def = ITEMS[slot.itemId];
          if (!def) return null;
          const icon = itemIcon(def.tags);
          const isSelected = selectedId === slot.itemId;
          return (
            <li key={slot.itemId}>
              <button
                class={`inv-item${isSelected ? ' inv-item-selected' : ''}`}
                onClick={() => setSelectedId(isSelected ? null : slot.itemId)}
                aria-pressed={isSelected}
                aria-label={`${def.name}${slot.quantity > 1 ? `, quantity ${slot.quantity}` : ''}`}
              >
                <span class="inv-item-icon" aria-hidden="true">{icon}</span>
                <span class="inv-item-name">{def.name}</span>
                {slot.quantity > 1 && (
                  <span class="inv-item-qty">×{slot.quantity}</span>
                )}
              </button>
            </li>
          );
        })}
      </ul>

      {selectedItem !== null && selectedSlot !== null && (
        <section class="inv-detail" aria-label={`${selectedItem.name} details`}>
          <div class="inv-detail-header">
            <span class="inv-detail-icon" aria-hidden="true">{itemIcon(selectedItem.tags)}</span>
            <h3 class="inv-detail-name">{selectedItem.name}</h3>
          </div>
          <p class="inv-detail-desc">{buildDescription(selectedItem)}</p>
          <dl class="inv-detail-stats">
            <div class="inv-detail-stat">
              <dt>Weight</dt>
              <dd>{selectedItem.weight}</dd>
            </div>
            <div class="inv-detail-stat">
              <dt>Value</dt>
              <dd>{selectedItem.value} pieces</dd>
            </div>
            <div class="inv-detail-stat">
              <dt>Quantity</dt>
              <dd>{selectedSlot.quantity}</dd>
            </div>
          </dl>
          {isUsable(selectedItem) && (
            <button
              class="inv-use-btn"
              onClick={() => onUseItem(selectedItem.id)}
              aria-label={`Use ${selectedItem.name}`}
            >
              Use
            </button>
          )}
        </section>
      )}

    </PanelShell>
  );
}
