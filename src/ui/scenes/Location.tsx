import type { World } from '../../ecs/types.ts';
import type { UIState } from '../state.ts';
import { returnToCity } from '../state.ts';
import { LOCATIONS, type LocationActionDef } from '../../data/locations.ts';
import { ITEMS } from '../../data/items.ts';
import { getComponent } from '../../ecs/world.ts';

interface LocationProps {
  world: World;
  ui: UIState;
  locationId: string;
  onLocationAction: (action: LocationActionDef) => void;
  onBuyItem: (itemId: string, price: number) => void;
}

export function Location({
  world,
  ui,
  locationId,
  onLocationAction,
  onBuyItem,
}: LocationProps) {
  const loc = LOCATIONS[locationId];
  if (!loc) return <p>Unknown location: {locationId}</p>;

  const portId = world.state.location;
  const { log } = world;
  const inv = getComponent(world, 'inventory', world.playerId);
  const coin = inv?.coin ?? 0;

  return (
    <div class="loc-scene">
      <div class="loc-viewport">
        <button
          class="loc-back"
          onClick={() => returnToCity(ui, portId)}
          aria-label="Return to port"
        >
          ← Back to port
        </button>
        <h2 class="loc-name">{loc.icon} {loc.name}</h2>
        <p class="loc-desc">{loc.description}</p>
        {loc.npcsPresent && loc.npcsPresent.length > 0 && (
          <p class="loc-npcs">
            Present: {loc.npcsPresent.join(', ')}
          </p>
        )}
        {log.length > 0 && (
          <div class="loc-log" aria-live="polite">
            {log.map((line, i) => (
              <p key={i} class="loc-log-line">{line}</p>
            ))}
          </div>
        )}
      </div>
      <div class="loc-actions">
        {loc.shopItems && loc.shopItems.length > 0 && (
          <section class="loc-shop" aria-label="Shop">
            <header class="loc-shop-header">
              <span class="loc-shop-title">Wares</span>
              <span class="loc-shop-coin" aria-label={`You have ${coin} coin`}>
                {coin} coin
              </span>
            </header>
            <ul class="loc-shop-list" role="list">
              {loc.shopItems.map(({ itemId, price }) => {
                const def = ITEMS[itemId];
                if (!def) return null;
                const canAfford = coin >= price;
                return (
                  <li key={itemId}>
                    <button
                      class={`loc-shop-item${canAfford ? '' : ' loc-shop-item-disabled'}`}
                      onClick={() => onBuyItem(itemId, price)}
                      disabled={!canAfford}
                      aria-label={`Buy ${def.name} for ${price} coin`}
                    >
                      <span class="loc-shop-item-name">{def.name}</span>
                      <span class="loc-shop-item-price">{price}¢</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
        <ul class="loc-action-list" role="list">
          {loc.actions.map(action => (
            <li key={action.id}>
              <button
                class="loc-action"
                onClick={() => onLocationAction(action)}
                aria-label={action.label}
              >
                <span class="loc-action-name">
                  {action.label}
                </span>
                <span class="loc-action-desc">
                  {action.description}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
