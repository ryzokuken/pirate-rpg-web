export type EventOutcomeType = 'survival' | 'skill-xp' | 'npc-relationship' | 'narrative';

export interface EventOutcome {
  type:     EventOutcomeType;
  target?:  string;
  delta?:   number;
  xp?:      number;
  text:     string;
}

export interface EventChoice {
  id:       string;
  label:    string;
  check?:   { skill: string; minCheckValue: number };
  outcomes: EventOutcome[];
}

export type TriggerCondition =
  | { type: 'stat-below';  stat:  string; value: number }
  | { type: 'stat-above';  stat:  string; value: number }
  | { type: 'skill-above'; skill: string; level: number }
  | { type: 'watch-range'; min:   number; max:   number }
  | { type: 'probability'; chance: number };

export interface EventTrigger {
  phase:      'at-sea' | 'in-port' | 'any';
  conditions: TriggerCondition[];
}

export interface GameEventDef {
  id:          string;
  title:       string;
  description: string;
  trigger:     EventTrigger;
  choices:     EventChoice[];
}

export const EVENT_DEFINITIONS: GameEventDef[] = [
  {
    id: 'squall', title: 'A Squall Builds',
    description: 'Black clouds stack on the horizon. The wind is picking up fast and the bosun is shouting orders.',
    trigger: { phase: 'at-sea', conditions: [{ type: 'probability', chance: 0.15 }] },
    choices: [
      {
        id: 'help_rigging', label: 'Scramble to help with the rigging',
        check: { skill: 'rigging', minCheckValue: 30 },
        outcomes: [
          { type: 'skill-xp', target: 'rigging', xp: 8, text: 'You haul lines alongside the topmen as the squall hits. Your hands are raw but you kept your footing.' },
          { type: 'npc-relationship', target: 'bosun_hargreaves', delta: 5, text: 'Hargreaves gives you a nod.' },
        ],
      },
      {
        id: 'take_cover', label: 'Find shelter below decks',
        outcomes: [
          { type: 'survival', target: 'nerve', delta: -8, text: 'You huddle below while the ship groans around you. The sound of the rigging in a full squall is not something you forget.' },
          { type: 'npc-relationship', target: 'bosun_hargreaves', delta: -8, text: 'Hargreaves notices you were not at your post.' },
        ],
      },
    ],
  },
  {
    id: 'foul_water', title: 'Foul Water',
    description: 'The cook opens the main water barrel and the smell hits before the lid is fully off. Something has turned it.',
    trigger: { phase: 'at-sea', conditions: [{ type: 'probability', chance: 0.1 }, { type: 'watch-range', min: 12, max: 999 }] },
    choices: [
      {
        id: 'drink_grog', label: 'Take the grog ration instead',
        outcomes: [
          { type: 'survival', target: 'hydration', delta: 15, text: 'Grog it is. The rum cuts whatever was growing in the barrel.' },
          { type: 'survival', target: 'sobriety',  delta: -20, text: 'Your head swims by afternoon.' },
        ],
      },
      {
        id: 'go_thirsty', label: 'Go without for now',
        outcomes: [
          { type: 'survival', target: 'hydration', delta: -10, text: 'Your throat is parched by the end of the watch. Thirst is a quiet enemy.' },
          { type: 'survival', target: 'nerve',      delta:   3, text: 'You kept your head clear at least.' },
        ],
      },
    ],
  },
  {
    id: 'crewmate_fight', title: 'A Quarrel Below Decks',
    description: 'Old Pete and another sailor have squared off over a card game. The other man has a belaying pin.',
    trigger: { phase: 'at-sea', conditions: [{ type: 'probability', chance: 0.12 }] },
    choices: [
      {
        id: 'break_it_up', label: 'Step between them',
        check: { skill: 'intimidation', minCheckValue: 25 },
        outcomes: [
          { type: 'survival',         target: 'nerve',        delta: 5,  text: 'They back down. You stare the man with the pin down until he drops it.' },
          { type: 'npc-relationship', target: 'old_pete',     delta: 10, text: 'Pete will remember this.' },
          { type: 'skill-xp',         target: 'intimidation', xp: 6,     text: '' },
        ],
      },
      {
        id: 'fetch_bosun', label: 'Fetch the bosun',
        outcomes: [{ type: 'narrative', text: 'The bosun separates them with two words. The moment passes.' }],
      },
      {
        id: 'watch', label: 'Watch and say nothing',
        outcomes: [
          { type: 'survival',         target: 'nerve',    delta: -5, text: 'The fight gets uglier before the bosun arrives.' },
          { type: 'npc-relationship', target: 'old_pete', delta: -5, text: 'Pete saw you watching and doing nothing.' },
        ],
      },
    ],
  },
  {
    id: 'cook_needs_help', title: 'The Cook Needs a Hand',
    description: 'Cook Mara is trying to put together something decent from the remaining provisions. She catches your eye.',
    trigger: { phase: 'at-sea', conditions: [{ type: 'probability', chance: 0.2 }] },
    choices: [
      {
        id: 'help_cook', label: 'Help in the galley',
        outcomes: [
          { type: 'skill-xp',         target: 'cooking',   xp: 5,  text: 'You spend the watch learning how to coax something edible out of salt pork and hardtack.' },
          { type: 'npc-relationship', target: 'cook_mara', delta: 8, text: 'Mara seems pleased with the company.' },
          { type: 'survival',         target: 'belly',     delta: 5, text: 'The food is better than usual tonight.' },
        ],
      },
      { id: 'decline', label: 'Decline politely', outcomes: [{ type: 'narrative', text: 'You beg off. Mara shrugs and manages on her own.' }] },
    ],
  },
  {
    id: 'becalmed', title: 'Becalmed',
    description: 'The wind dies entirely. The sails hang slack. The ship barely drifts. This could last hours — or days.',
    trigger: { phase: 'at-sea', conditions: [{ type: 'probability', chance: 0.08 }] },
    choices: [
      {
        id: 'fish_overboard', label: 'Drop a line over the side',
        check: { skill: 'fishing', minCheckValue: 15 },
        outcomes: [{ type: 'skill-xp', target: 'fishing', xp: 8, text: 'The calm is good for fishing. You pull up enough for a decent meal.' }],
      },
      {
        id: 'sleep_it_off', label: 'Sleep through it',
        outcomes: [{ type: 'survival', target: 'vigor', delta: 15, text: 'You find a shady spot and doze. You wake rested.' }],
      },
    ],
  },
];
