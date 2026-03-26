export interface ItemDef {
  id:                string;
  name:              string;
  weight:            number;
  value:             number;
  tags:              string[];
  bellyRestore?:     number;
  hydrationRestore?: number;
  sobrietyChange?:   number;
  nerveChange?:      number;
}

export const ITEMS: Record<string, ItemDef> = {
  hardtack:     { id: 'hardtack',     name: 'Hardtack',              weight: 1, value: 1, tags: ['food'],             bellyRestore: 15 },
  salt_pork:    { id: 'salt_pork',    name: 'Salt Pork',             weight: 1, value: 3, tags: ['food'],             bellyRestore: 25 },
  fresh_fish:   { id: 'fresh_fish',   name: 'Fresh Fish (raw)',      weight: 1, value: 2, tags: ['food'] },
  cooked_fish:  { id: 'cooked_fish',  name: 'Cooked Fish',           weight: 1, value: 3, tags: ['food'],             bellyRestore: 30 },
  citrus:       { id: 'citrus',       name: 'Citrus Fruit',          weight: 1, value: 4, tags: ['food','medicine'],  bellyRestore: 10 },
  water_ration: { id: 'water_ration', name: 'Fresh Water (ration)',  weight: 1, value: 1, tags: ['drink'],            hydrationRestore: 30 },
  grog:         { id: 'grog',         name: 'Grog',                  weight: 1, value: 2, tags: ['drink'],            hydrationRestore: 15, sobrietyChange: -25, nerveChange:  5 },
  rum:          { id: 'rum',          name: 'Rum',                   weight: 1, value: 3, tags: ['drink'],            hydrationRestore:  5, sobrietyChange: -40, nerveChange: 10 },
  bandages:     { id: 'bandages',     name: 'Bandages',              weight: 1, value: 3, tags: ['medicine'] },
  rope:         { id: 'rope',         name: 'Rope (coil)',           weight: 2, value: 5, tags: ['tool'] },
  fishing_line: { id: 'fishing_line', name: 'Fishing Line',          weight: 1, value: 2, tags: ['tool'] },
};
