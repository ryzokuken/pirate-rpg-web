# Pirate RPG — Core Systems Design
*2026-03-22 · Confidence: High (grounded in primary historical research)*

---

## Design Values

Every decision in this project is measured against four values, in this order:

1. **Historical accuracy over invention** — model how things actually worked. If pirates did it, simulate it. If it is invented for convenience, justify it hard.
2. **Simplicity over completeness** — fewer, deeper systems beat many shallow ones. When choosing between adding a system and deepening an existing one, deepen.
3. **Emergent complexity from simple rules** — the cascade (hunger → vigor → nerve) is the model. Simple interacting rules produce interesting situations. Avoid designing situations directly.
4. **Systems must be legible in text** — if a system cannot be explained in a UI panel and a one-line tooltip, it is not designed well enough yet.

---

## Vision

A golden age of piracy (1680–1730, Atlantic) open-world single-player RPG. Browser-based, text and interface-heavy. Inspired by Kingdom Come: Deliverance in its commitment to historical realism: the player begins incompetent, the world does not wait for them, and progress is earned through lived experience rather than arbitrary levelling.

The player is found stranded in the sea, pulled aboard a working ship with nothing to their name. Their private motivation — finding and rescuing their family — gives them a reason to survive, endure, and eventually thrive. The game does not rush them toward that goal. The sea has its own agenda.

**The world is the progression system.** There are no experience bars or level gates. A character who has navigated from a small island to Nassau has demonstrably grown. One who walks into Havana alive — by deception, disguise, or sheer audacity — is genuinely impressive. The Atlantic map, with its danger gradients, faction territories, and hidden places, is the game's difficulty curve.

---

## Platform

Browser/web stack (HTML, CSS, JavaScript). No engine dependency. The interface is the game: a well-designed text UI with action panels, stat readouts, and event descriptions. Art is deliberately secondary. If a system cannot be made compelling in pure text, it is not yet well-designed.

This constraint is also a feature: it forces every system to be legible, every decision to be clearly framed, and every consequence to be communicated in plain language. Once systems are proven, a 2D or 3D wrapper can be added later without redesigning the core.

---

## The Core Loop

Time moves in **watches** — the authentic unit of shipboard life. A watch is four hours. The player has a duty post assigned by rank; outside their watch, they have eight hours to use as they choose.

Each watch, the player selects one primary activity:

**At sea:**
- Work their post (earns Seamanship/role XP, maintains crew standing)
- Train a skill deliberately (faster XP gain, costs extra vigor)
- Rest (restores vigor and partially restores belly drain)
- Socialize with a crewmate (builds individual relationship tracks)
- Explore/snoop (overhear conversations, find items, observe the ship)
- Shirk duty (free action, but consequences scale with rank and current crew standing — a new swabbie gets a beating; a bosun who shirks foments resentment)

**In port:**
- Sell or fence goods (Trade/Appraisal skills affect price)
- Resupply (food, water, rum, medicine, ammunition)
- Gather intel (rumors about targets, ship movements, wanted notices)
- Carouse (taverns, gambling — risk/reward, Nerve and Sobriety affected)
- Recruit crew (late game, when commanding own ship)
- Careen the ship (hull repair, removes barnacles — slow, vulnerable, critical)

**Any watch can be interrupted by an event.** Events are the actual game.

---

## Disruptive Events

Events fire based on current world state, not random timers. A player who is well-provisioned, high-nerve, and trusted by their crew will encounter the same events as a starving, rattled, distrusted one — but their capacity to survive them differs entirely. This is the core tension the game is built around.

Events are grounded in documented historical occurrences:

| Category | Examples |
|----------|---------|
| **Weather** | Squall (rigging check), full storm (all hands, multiple checks), becalmed for days (provisions drain, nerve drops) |
| **Health** | Scurvy spreading below decks, fever outbreak, a crewmate's wound going septic |
| **Social** | Crewmate picks a fight (defuse or fight), drunken accusation in front of the captain, a secret overheard |
| **Encounter** | Sail spotted — merchant, naval frigate, or another pirate; pursue, flee, or parley |
| **Mutiny seeds** | An unstable crewmate spreads rumors; if crew standing is low and they have allies, it escalates |
| **Discovery** | Contraband found in a search, hidden cargo in the hold, a stowaway |
| **Navigation** | Miscalculation lands the ship dangerously close to a reef; Navigation skill check |
| **Provisions** | Weevils in the hardtack, the water barrel has gone foul, the cook is ill |

A vulnerable player — low vigor, low nerve, untrusted by the crew, carrying stolen goods — who meets a mutiny event in the middle of a storm cannot survive it. The game's difficulty is not artificial. It is the accumulated consequence of every watch decision made previously.

---

## Core Attributes

Four attributes. They define who the character fundamentally is. They are slow to change — they grow over months of play, not hours.

| Attribute | Governs |
|-----------|---------|
| **Brawn** | Melee damage, heavy labor tasks, physical intimidation, carry capacity |
| **Finesse** | Pickpocketing, climbing rigging, pistol accuracy, stealth, surgery precision |
| **Wits** | Navigation, appraisal of goods, deception reads, spotting danger, gambling |
| **Swagger** | Persuasion ceiling, leadership effectiveness, fence prices, crew morale when in command |

**Derived: Constitution modifier** — `(Brawn + Finesse) / 4`, rounded down. Applied as a multiplier that slows survival stat decay rates. A tough, seasoned sailor does not get as hungry or as tired from the same work as a soft one. This emerges from existing attributes rather than requiring a fifth one.

**Derived: Carry capacity** — `5 + (Brawn × 3)` item slots. Critical for the theft and fencing loop. A weak character cannot carry enough stolen goods to make thieving profitable without a partner or a hiding spot.

**Skill check formula** (attributes + skill into a single roll):
```
check_value = (primary_attr × 4) + (secondary_attr × 2) + floor(skill_level / 2)
check_value = clamp(check_value, 5, 95)
success = random(1, 100) <= check_value
```
Survival stat penalties (see below) are subtracted from `check_value` before clamping.

---

## Survival System

Five meters, each 0–100. These are the texture of every day. They move constantly and interact with each other through cascade effects.

| Meter | Meaning | Drains when | Restored by |
|-------|---------|-------------|-------------|
| **Belly** | Nourishment | Passively, faster during labor/combat | Eating (quality varies enormously) |
| **Hydration** | Fluid level | Faster than belly; heat and labor accelerate it | Fresh water (rare, rationed) or grog (see below) |
| **Vigor** | Energy and stamina | Work, labor, combat; restored fully only by sleep | Rest and sleep |
| **Nerve** | Psychological edge | Inaction, fear, isolation, chronic alcohol dependency | Confrontation survived, violence, shore leave |
| **Sobriety** | Mental clarity | Drinking alcohol | Time (sobering up takes hours) |

**The grog-hydration link:** At sea, fresh water goes foul within weeks. The historical solution was grog — rum cut with water — which sailors drank as their primary hydration source. In the game, grog partially restores Hydration but reduces Sobriety. Fresh water (from rain catchment, or rationed barrels) restores Hydration cleanly. Every drink is therefore a choice: stay sharp or stay hydrated.

**Cascade effects (in order):**
1. Belly < 50 → Vigor drains 1 extra point per hour
2. Vigor < 50 → Nerve drains 1 extra point per hour
3. Low Sobriety → prevents Nerve from recovering naturally (the dependency trap)

These cascades mean that a badly-provisioned ship doesn't just make the player hungry — it unravels them psychologically. This is historically accurate. Mutinies and crew breakdowns were almost always preceded by provisioning failures.

**Survival stat penalties to skill checks:**

| Condition | Penalty |
|-----------|---------|
| Belly < 75 | −5 |
| Belly < 50 | −10 |
| Belly < 25 | −15 |
| Vigor < 75 | −5 |
| Vigor < 50 | −10 |
| Vigor < 25 | −15 |
| Nerve < 50 | −5 |
| Nerve < 25 | −10 |
| Sobriety < 25 | −10 (judgment impaired) |

Penalties are cumulative. A starving, exhausted, rattled drunk has −55 off every check before rolling. At that point, nearly nothing succeeds. The player should feel the consequences of neglect viscerally.

---

## The Nerve System

Nerve deserves its own section because it is not simply "good to have high." It is the game's most interesting meter.

**Optimal range: 35–70.**

- **Below 35 (Rattled):** Dialogue options that require confidence are greyed out. Certain skill checks become unavailable ("you can't bring yourself to threaten him"). Crew members notice your unease; if you hold rank, it erodes their confidence in you. Fear is contagious on a ship.
- **Above 75 (Unhinged):** You pick fights that a calm player would avoid. Deception checks using confidence fail — you come across as threatening rather than smooth. The crew becomes wary. Historically, a too-violent or too-erratic captain was deposed by their own crew. Bartholomew Roberts' predecessor was assassinated after a plan went wrong and he became unpredictable.

**What moves Nerve:**
- Violence and confrontation survived → rises (you are seasoned, not scared)
- Shore leave and rest in safety → rises toward center
- Sustained storms, prolonged isolation, witnessing death → falls
- A good meal, good company → small rise
- Chronic low Sobriety over time → falls (the dependency erodes the edge that drinking once provided)
- Acute alcohol (a drink in the moment) → small, brief rise (Dutch courage — real and documented)

The sweet spot rewards a player who engages with the world on their own terms: neither hiding from confrontation nor seeking it recklessly.

---

## Skills

Skills are learned by doing, KCD-style. Every skill starts low for a new character. The character sheet does not grant competence — only time and practice does.

**Sea and ship:**
- *Seamanship* — watch duties, knots, lines; the baseline "show up to work" skill
- *Rigging* — climbing, setting sails, storm management; critical in weather events
- *Navigation* — dead reckoning, star charts, currents; unlocks only at higher ranks when given access to the charts

**Combat (intentionally limited ceiling — violence has hard costs):**
- *Melee* — cutlass, boarding axe, belaying pin; effective but visible, loud, and consequential
- *Marksmanship* — pistols are single-shot and slow to reload; high risk, high reward
- *Intimidation* — a skill, not just a stat; high skill means fewer fights, not more; the most effective pirates fought least

**Stealth and crime (higher long-term ceiling than combat):**
- *Sleight of Hand* — pickpocketing, palming objects, card cheating in port taverns
- *Lockpicking* — ship cabins, cargo holds, dockside warehouses
- *Stealth* — moving unseen on a crowded ship is harder than it sounds; night watches help

**Social and economic:**
- *Deception* — lying in dialogue, forging manifests, impersonating rank
- *Persuasion* — distinct from deception; honest leverage over people; requires genuine rapport to function
- *Trade* — negotiating prices when fencing, identifying goods, reading buyers
- *Appraisal* — passive; improves automatically with Trade; determines whether you know a piece of cargo is worth stealing before you risk carrying it

**Survival:**
- *Medicine* — treating wounds, diagnosing scurvy, managing fever and infection; a skilled medic is protected on any ship because every captain fears an outbreak
- *Cooking* — food quality affects crew Belly and morale; an excellent cook is one of the most untouchable crew roles historically

---

## Health and Wounds

Vigor is fatigue. It is not health. They are separate.

**Wounds** are discrete, persistent injuries. They do not heal with sleep. Each wound has:
- A type (slash, pistol ball, blunt trauma, infection)
- A severity (light, serious, critical)
- An infection timer — untreated wounds worsen on a clock

A Light wound applies a small penalty to relevant physical checks. A Critical untreated wound kills the character over time regardless of Vigor or Belly. Medicine skill is what determines whether wounds are cleaned, bound, and properly treated.

**Scurvy** is a staged disease, not a simple effect. Without citrus fruit in the diet, a scurvy meter builds slowly over weeks. Stages:
1. *Early* (weeks 3–4 without citrus): fatigue, minor Vigor penalty
2. *Developing* (weeks 5–6): joint pain, gum bleeding, Brawn and Finesse checks penalised
3. *Advanced* (weeks 7+): debilitating; character can barely function
4. *Terminal*: death

Citrus (limes, lemons, oranges — available in port, sometimes traded from merchant ships) halts and reverses progression. This is historically accurate: the cure was understood empirically long before the science was. Pirates who knew this kept citrus aboard.

---

## NPC Relationships

Every named crewmate has three relationship tracks with the player, each 0–100:

- **Respect** — do they think you are capable?
- **Trust** — do they think you are loyal to the crew and its code?
- **Liking** — do they personally like you?

These combine differently by personality type. A pragmatic bosun weights Respect heavily — he does not care if you are likeable, only if you pull your weight. A paranoid gunner weights Trust above all else — low Trust with him, and he starts to wonder what you are hiding. A sociable cook cares most about Liking and will cover for a friend he respects less.

**Instability:** When an NPC's dominant track falls below 25, they become unpredictable. A paranoid NPC who no longer trusts you may start spreading rumors ("I saw him near the captain's chest last night"). If they have allies aboard, and if you hold rank, this is a mutiny seed. If you have no rank, it is a beating, a false accusation before the captain, or simply a knife in your back on a dark watch.

This is historically accurate. Most documented pirate ship conflicts began with a single grievance that spread through crew relationships before it became open confrontation.

---

## Rank Progression

The player begins with no rank — a rescued stranger in debt to the crew. Rank is earned through demonstrated competence and crew standing, not through experience points.

| Rank | Unlocks |
|------|---------|
| Rescued Stranger | Nothing. You do what you are told. |
| Swabbie | Basic watch duties, access to the mess, a hammock |
| Ordinary Seaman | Assigned post, first skill-check tasks |
| Able Seaman | Trusted with minor responsibilities, eligible for specialisation |
| Specialist (Topman / Gunner's Mate / Cook's Mate / etc.) | Role-specific tasks, higher share of any prize |
| Bosun's Mate / Surgeon's Mate | Supervisory duties, crew standing matters more |
| Specialist Officer (Gunner / Carpenter / Surgeon / Navigator) | Key role on ship, significant protection from retaliation |
| Quartermaster | Second-in-command; elected by the crew; manages dispute resolution and share distribution |
| Captain (own ship) | Full command; crew morale, provisioning, target selection, and articles become the player's responsibility |

Promotion is not automatic. It requires: sufficient skill level in the relevant area, adequate crew standing (across enough named crewmates), and often a catalysing event — a storm survived, a boarding action that needed someone to step up, a navigator lost to fever.

---

## Economy: Items, Fencing, and Cargo

The primary income source for a low-rank sailor is not combat — it is theft and opportunism. A well-placed pickpocket in a port tavern, a lock picked on a merchant's cabin mid-voyage, a piece of cargo quietly moved to a personal hiding spot before the prize is divided.

**Carry capacity** (`5 + Brawn × 3` slots) determines what can be held on one's person. Beyond that, items need a hiding spot — a loose board in the hold, a bribed crewmate's sea chest.

**Appraisal** determines whether the player knows an item's value before they take the risk of carrying it. Low Appraisal means you might carry a heavy silver-looking cup all the way to port and discover it is pewter. High Appraisal means you ignore the obvious items and lift the small ring from a sleeping passenger that turns out to be worth three months of wages.

**Fencing** in port: stolen goods cannot be sold at face value. A fence takes a cut based on heat (how actively the item is being searched for) and the player's Trade skill. A high Trade + high Swagger character gets better prices. An unknown player with low Trade sells at 30% of value. A known operator who has built a relationship with a specific fence gets 70%.

**Prize shares** (from ship captures): when the player's ship takes a prize, all crew share in the proceeds according to the ship's Articles. The player's share scales with rank. The Articles also specify injury compensation — a documented historical practice across most pirate crews.

---

## The Pirate Code (Ship's Articles)

Every ship the player sails on operates under Articles — a set of rules the crew voted on before departing. These govern:
- Distribution of prize shares by rank
- Injury compensation (a lost hand = X pieces of eight)
- Rules against cheating crewmates at cards
- Rules around lights and fires below decks
- The process for resolving disputes
- Conditions under which the captain can be deposed

The player's vote carries weight proportional to their standing. Early in the game, they have no vote. As standing grows, they can influence Article decisions — which targets to pursue, whether to take a risky prize, whether to marooon a crewmate who has broken the code.

Late-game, as captain, the player sets the Articles for their own crew. The Articles they write shape what kind of ship they run and what kind of crew they attract.

---

## What This Game Is Not

- It is not a combat game that happens to be set at sea. Combat is available but carries severe real-world costs: injury, crew casualties, noise that attracts naval attention, damage to the prize.
- It is not a fantasy game. No magic, no supernatural enemies, no chosen-one narrative.
- It does not hold the player's hand. There are no quest markers. Information is gathered by socialising, snooping, and paying attention.
- It does not reward grinding. A player who spends twenty watches training Melee while neglecting their crew relationships will be worse off than one who balanced competence with trust.

---

## The Open World — Geography as Difficulty Curve

The Atlantic world during the golden age of piracy has a natural danger gradient that makes artificial level gates unnecessary. Where you can go is determined by what you can survive and what doors your faction standing opens.

### World Zones

| Zone | Key Locations | What Makes It Hard |
|------|--------------|-------------------|
| **Starting waters** | Small Windward Islands, Tortuga, Hispaniola's coast | Where you begin; forgiving, limited opportunities |
| **Established havens** | Nassau (Bahamas), Port Royal (Jamaica) | Longer crossings; Nassau requires threading the Bahama reefs (Navigation check) |
| **Contested territory** | Gulf of Mexico approaches, Cuba's coast | Spanish patrol routes; wrong flag triggers engagement |
| **Faction strongholds** | Havana, Cartagena, Veracruz | Controlled by hostile powers; requires disguise, forged papers, or a letter of marque |
| **Atlantic routes** | Azores approaches, West African coast | Long voyages — provisions math and Navigation become survival challenges |
| **Legendary** | Uncharted coves, marked reef wrecks, buried cache sites | Only reachable with knowledge earned through play |

Reaching Nassau should feel earned — threading unfamiliar reefs with a half-trained navigator and dwindling provisions. Walking into Havana should feel audacious, because it is.

### Exploration Rewards — Grounded in History

Pirates genuinely did bury treasure, trade maps, and salvage wrecks. The game's exploration content is based on documented practice:

- **Reef wrecks** — the Bahamas had dozens of known wrecks; diving for cargo is limited by Constitution and requires knowing the location
- **Buried caches** — traded between pirates as maps or described in letters; acquired through high-Wits social interactions
- **Flotsam after storms** — random cargo, bodies with valuables, ship's papers revealing new information or targets
- **Derelict ships** — found adrift, crew dead from disease or violence; boarding them is investigation, not combat
- **Uncharted islands** — small, uninhabited, sometimes with fresh water and citrus (extremely valuable against scurvy) or signs of prior habitation
- **Smugglers' caches in ports** — known only to characters with high faction contacts and Wits; not visible to new arrivals

Navigation to unfamiliar waters requires either a skilled navigator NPC aboard, or your own Navigation skill plus the charts — which must be acquired through play, not given at the start.

---

## Factions and Standing — The World Has a Memory

Individual NPC relationships (Respect/Trust/Liking) handle the personal layer. Faction standing handles the institutional layer. A faction remembers what you do even when no single NPC witnessed it, because factions share information through dispatches, port records, and informants.

### The Factions

| Faction | Default attitude | What they control |
|---------|-----------------|-------------------|
| **British Crown / Royal Navy** | Neutral → hostile as infamy rises | Port Royal, eventually Nassau; naval patrols; the 1717 pardon |
| **Spanish Crown / Armada de Barlovento** | Suspicious of all non-Spanish | Havana, Cartagena, Veracruz; treasure fleets |
| **French Crown / Buccaneers** | Cautiously neutral | Tortuga; letters of marque available if standing is sufficient |
| **Nassau Pirate Republic** | Cautiously neutral | Pirate haven access, black markets, crew recruitment |
| **Merchant Guilds** | Neutral → hostile when targeted | Legal trade, legitimate port services; file reports with naval powers |
| **Colonial Governors** | Variable — some secretly corrupt | Port access, letters of marque, selective blindness toward fencing |
| **Privateers** | Professional rivals | Intelligence on naval movements, certain contracts |

Standing with each faction runs −100 to +100. It changes through actions, not dialogue alone. Raiding a British merchant ship lowers Crown standing. But it also generates paperwork — witnesses, a ship's log filed in the next port, a name in a naval dispatch.

### Infamy vs. Standing

These are separate. Standing is how a faction *feels* about you. Infamy is how *known* you are.

| Standing | Infamy | Effect |
|----------|--------|--------|
| Low Crown, low Infamy | Nobody knows your face; you can still dock in British ports |
| Low Crown, high Infamy | Wanted notices in every British port; naval ships engage on sight |
| High Pirate, low Infamy | Pirates trust you; merchants don't yet know to fear you |
| High Pirate, high Infamy | Ships strike their colors at your flag; bounty hunters follow you |

A careful, discreet player can maintain low infamy while building faction relationships quietly. A reckless one will find the world contracting around them — fewer ports accessible, fewer people willing to trade.

### Crime Has a Memory

The game never announces when the net is closing. Consequences arrive at a delay:

- Stolen goods reported in one port circulate through faction networks within weeks
- A forged manifest caught in one city flags you across all that faction's ports
- A crewmate with low Trust who visits a naval port might quietly report you for the reward
- Witnesses to public violence file complaints; colonial governors receive them
- A fence with a grudge might trade your name for immunity

The player must develop their own sense of exposure — when to lie low, when to change ships, when to bribe a harbourmaster. The game does not manage this for them.

### Faction Standing and Port Access

Hostile faction controls the port → options are:
1. Forged papers and a false flag (Deception + Wits check; discovery = immediate hostility)
2. A letter of marque from that nation (acquired through play, not purchased)
3. A sympathetic corrupt contact inside (high-Wits social work done in advance)
4. Simply not going there yet

### The 1717 King's Pardon

A real historical event that functions as a late-game pivot point. The British Crown offered amnesty to all pirates who surrendered by a set date. Hundreds took it. Many were re-arrested on new charges afterward. Some of the most famous pirates refused and were hanged within a year.

In the game, this arrives as a world event — notices posted in every British port, word spreading through the pirate network. For a player with heavy Crown-negative standing, it is a genuine strategic dilemma: take the pardon and risk the betrayal, refuse and face an intensified naval campaign, or use the confusion to operate in the chaos between the two factions during the transition.

### Social Stats Grow Through Use

Faction standing and individual NPC relationships are both affected by ongoing social actions — not just major story moments. Greeting a crewmate daily, sharing a meal, playing cards, helping with their work: these accumulate. Ignoring people, being cold, failing to acknowledge contributions: these erode. A player who invests socially will find factions more permeable, crewmates more forgiving during instability events, and informants less likely to betray them. This makes the social dimension feel like a living part of the world rather than a meter to top up.

---

## Next Steps

1. Define the browser UI layout — what panels exist, what information is always visible
2. Design the event system — triggers, resolution structure, branching outcomes
3. Design the opening sequence — the player's rescue and first days aboard
4. Define the world map — ports, sea routes, faction territories, zone boundaries
5. Define faction starting values and the information-sharing model (how crimes propagate)
6. Begin implementation: character sheet, survival tick system, watch loop
