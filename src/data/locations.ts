import type { SkillName } from '../components/skills.ts';

export type DiscoveryState = 'unknown' | 'hinted' | 'known';

export interface LocationEffect {
  type: 'narrative' | 'xp' | 'survival' | 'craft';
  text: string;
  skill?: SkillName;
  amount?: number;
  stat?: string;
  delta?: number;
  recipeId?: string;
}

export interface LocationActionDef {
  id: string;
  label: string;
  description: string;
  skillCheck?: { skill: SkillName; difficulty: number };
  effects: LocationEffect[];
  discoveryReveals?: string[];
}

export interface ShopItem {
  itemId: string;
  price: number;
}

export interface LocationDef {
  id: string;
  name: string;
  icon: string;
  description: string;
  npcsPresent?: string[];
  actions: LocationActionDef[];
  shopItems?: ShopItem[];
}

export const LOCATIONS: Record<string, LocationDef> = {
  docks: {
    id: 'docks',
    name: 'The Docks',
    icon: '\u2693',
    description:
      'Salt-crusted pilings and coiled rope. Ships of every '
      + 'size creak against the wharf. Dockhands haul cargo '
      + 'under a blistering sun.',
    actions: [
      {
        id: 'dock_resupply',
        label: 'Buy fresh water',
        description: 'Refill your water stores from the dockside cistern',
        effects: [
          {
            type: 'survival', stat: 'hydration',
            delta: 20, text: 'You fill your waterskin. Clean water — a luxury.',
          },
        ],
      },
      {
        id: 'dock_eavesdrop',
        label: 'Eavesdrop on the stevedores',
        description: 'Tests Stealth — might learn something useful',
        skillCheck: { skill: 'stealth', difficulty: 25 },
        effects: [
          {
            type: 'xp', skill: 'stealth',
            amount: 5, text: 'You linger near the cargo stacks, ears sharp.',
          },
        ],
        discoveryReveals: ['shipyard'],
      },
      {
        id: 'docks_cook_fish',
        label: 'Cook your catch',
        description: 'Turn raw fish into a proper meal (requires fresh fish)',
        effects: [
          { type: 'craft', recipeId: 'cook_fish', text: '' },
        ],
      },
    ],
  },
  tavern: {
    id: 'tavern',
    name: 'The Rusty Anchor',
    icon: '\uD83C\uDF7A',
    description:
      'Smoke, spilled rum, and the low hum of dangerous men '
      + 'pretending to be at ease. A fiddler plays something '
      + 'mournful in the corner.',
    npcsPresent: ['old_pete'],
    actions: [
      {
        id: 'tavern_drink',
        label: 'Buy a drink',
        description: 'Rum is cheap here. Nerve steadies, sobriety drops.',
        effects: [
          {
            type: 'survival', stat: 'nerve',
            delta: 10, text: 'The rum burns going down. Your hands stop shaking.',
          },
          {
            type: 'survival', stat: 'sobriety',
            delta: -15, text: 'The room tilts slightly.',
          },
        ],
      },
      {
        id: 'tavern_talk',
        label: 'Talk to the locals',
        description: 'Tests Persuasion — sailors love to gossip',
        skillCheck: { skill: 'persuasion', difficulty: 20 },
        effects: [
          {
            type: 'xp', skill: 'persuasion',
            amount: 4, text: 'You buy a round and the stories start flowing.',
          },
          {
            type: 'narrative',
            text: 'A drunk sailor mutters about a hidden cove '
              + 'south of the island. Could be nothing.',
          },
        ],
        discoveryReveals: ['governors_mansion'],
      },
      {
        id: 'tavern_eavesdrop',
        label: 'Listen from the shadows',
        description: 'Tests Stealth — overhear a private conversation',
        skillCheck: { skill: 'stealth', difficulty: 30 },
        effects: [
          {
            type: 'xp', skill: 'stealth',
            amount: 6, text: 'You press yourself into the booth and keep still.',
          },
        ],
      },
    ],
    shopItems: [
      { itemId: 'grog', price: 3 },
      { itemId: 'rum', price: 5 },
    ],
  },
  market: {
    id: 'market',
    name: 'The Market',
    icon: '\uD83D\uDCE6',
    description:
      'A noisy square of awnings and barrel-stalls. '
      + 'You can find almost anything here — for a price.',
    actions: [
      {
        id: 'market_browse',
        label: 'Browse the stalls',
        description: 'See what the merchants have today',
        effects: [
          {
            type: 'narrative',
            text: 'Salt pork, rope, bandages, citrus — the usual '
              + 'provisions. Nothing exotic today.',
          },
        ],
      },
      {
        id: 'market_haggle',
        label: 'Haggle for supplies',
        description: 'Tests Trade — get a better deal',
        skillCheck: { skill: 'trade', difficulty: 25 },
        effects: [
          {
            type: 'xp', skill: 'trade',
            amount: 5, text: 'You talk the merchant down. A small victory.',
          },
        ],
      },
    ],
    shopItems: [
      { itemId: 'hardtack', price: 2 },
      { itemId: 'salt_pork', price: 5 },
      { itemId: 'water_ration', price: 2 },
      { itemId: 'bandages', price: 4 },
      { itemId: 'citrus', price: 6 },
      { itemId: 'rope', price: 8 },
      { itemId: 'fishing_line', price: 3 },
    ],
  },
  shipyard: {
    id: 'shipyard',
    name: 'The Shipyard',
    icon: '\uD83D\uDD28',
    description:
      'Timber frames rise like ribs from the dry dock. '
      + 'The master shipwright eyes your vessel with '
      + 'professional interest.',
    actions: [
      {
        id: 'shipyard_inspect',
        label: 'Inspect the hull',
        description: 'Tests Seamanship — assess your ship\'s condition',
        skillCheck: { skill: 'seamanship', difficulty: 20 },
        effects: [
          {
            type: 'xp', skill: 'seamanship',
            amount: 4,
            text: 'You run your hands along the waterline, checking '
              + 'for rot and worm damage.',
          },
        ],
      },
    ],
  },
  governors_mansion: {
    id: 'governors_mansion',
    name: 'Governor\'s Mansion',
    icon: '\uD83C\uDFDB',
    description:
      'An imposing stone house behind iron gates. '
      + 'Guards loiter at the entrance, bored but armed.',
    actions: [
      {
        id: 'mansion_persuade',
        label: 'Request an audience',
        description: 'Tests Persuasion — the guards are not impressed',
        skillCheck: { skill: 'persuasion', difficulty: 40 },
        effects: [
          {
            type: 'xp', skill: 'persuasion',
            amount: 8,
            text: 'You state your case. The guard looks you over slowly.',
          },
        ],
      },
    ],
  },
};
