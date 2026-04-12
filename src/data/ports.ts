export interface PortDef {
  id: string;
  name: string;
  description: string;
  faction: string;
  locationIds: string[];
}

export const PORTS: Record<string, PortDef> = {
  nassau: {
    id: 'nassau',
    name: 'Nassau',
    description:
      'A lawless harbour town on New Providence island. '
      + 'The governor is either bought or absent — pirates '
      + 'walk the streets openly.',
    faction: 'pirate',
    locationIds: ['docks', 'tavern', 'market', 'shipyard', 'governors_mansion'],
  },
};
