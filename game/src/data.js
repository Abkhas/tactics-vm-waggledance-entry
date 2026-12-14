// WAGGLEDANCE data tables. Every count on the cover is audited from these
// tables by auditCounts() in sim.js: 10 classes, 40 abilities (4 per class),
// 18 foe types, 6 bosses, 18 maps, 14 terrains, 16 relics, 108 hexes (12x9).
// An ability row is [name, ap, range, power, kind, pricedCost]. Kinds are all
// resolved by resolveAbility() in sim.js; power is damage (or healing).

export const BOARD_W = 12;
export const BOARD_H = 9;
export const MAP_TURNS = 12;
export const NECTAR_GOAL = 60;

export const TERRAINS = [
  // id, name, moveCost, hitMod, coverMod, note shown on the hex tooltip line
  ['flower', 'Flower field', 1, 0, 0, 'forage +3 nectar'],
  ['comb', 'Honeycomb wall', 99, 0, 20, 'blocks move, +20 cover'],
  ['wax', 'Wax bridge', 1, 5, -10, 'high ground +5 hit, exposed'],
  ['smoke', 'Smoke drift', 1, -10, 0, '-10 hit inside, calms foes'],
  ['water', 'Water trough', 2, 0, 0, 'slow, washes pheromone off'],
  ['clover', 'Clover', 1, 0, 10, '+10 cover'],
  ['earth', 'Bare earth', 1, 0, 0, 'open ground'],
  ['gate', 'Hive gate', 1, 0, 10, 'hold it: +2 nectar a turn'],
  ['egg', 'Egg cell', 1, 0, 0, 'Vespa lays here; break for +4'],
  ['pool', 'Nectar pool', 1, 0, 0, 'forage +5 nectar'],
  ['thorn', 'Thorn hedge', 2, 0, 15, 'slow, +15 cover, 1 dmg'],
  ['wind', 'Wind lane', 1, 10, 0, 'downwind +10 hit'],
  ['scorch', 'Scorched patch', 1, -5, 0, 'ash in the eyes -5 hit'],
  ['queen', 'Queen cell', 1, 0, 15, 'boss ground +15 cover'],
];
export const TERRAIN_BY_ID = Object.fromEntries(TERRAINS.map((t) => [t[0], {
  id: t[0], name: t[1], move: t[2], hit: t[3], cover: t[4], note: t[5],
}]));

const A = (name, ap, range, power, kind, cost) => ({ name, ap, range, power, kind, cost });

export const CLASSES = [
  { id: 'stinger', name: 'Stinger', hp: 12, move: 4, color: '#f7b500', glyph: 'ST', role: 'one perfect sting, then death', abilities: [
    A('Sting', 2, 1, 12, 'sting', 'THE STINGER DIES, -1 morale'),
    A('Barb Jab', 1, 1, 5, 'dmg', '1 nectar'),
    A('Venom Sac', 1, 2, 4, 'venom', '2 nectar, foe -2 dmg'),
    A('Last Flight', 1, 3, 7, 'dmg', 'self 3 dmg'),
  ] },
  { id: 'scout', name: 'Scout', hp: 10, move: 6, color: '#ffd94d', glyph: 'SC', role: 'fast eyes, marks targets', abilities: [
    A('Pinpoint', 1, 4, 0, 'mark', '1 nectar, +15 hit vs target'),
    A('Dart Bite', 1, 1, 4, 'dmg', 'free'),
    A('Gust Wing', 1, 2, 2, 'push', 'push foe 1 hex'),
    A('Sky Loop', 1, 0, 0, 'haste', '2 nectar, +2 move all'),
  ] },
  { id: 'smoker', name: 'Smoker', hp: 13, move: 3, color: '#e8e3d8', glyph: 'SM', role: 'calms hornets, blinds bees', abilities: [
    A('Smoke Gate', 2, 3, 0, 'smoke', '6 nectar drift, calms 4'),
    A('Puff', 1, 2, 0, 'calm', '2 nectar, foe skips intent'),
    A('Ash Cloud', 1, 3, 3, 'dmg', '2 nectar, smoke hex'),
    A('Clear Air', 1, 2, 0, 'clear', 'removes smoke, 1 nectar'),
  ] },
  { id: 'nurse', name: 'Nurse', hp: 11, move: 4, color: '#fff3c4', glyph: 'NU', role: 'heals wounds, guards brood', abilities: [
    A('Royal Jelly', 1, 2, 7, 'heal', '3 nectar'),
    A('Brood Shield', 1, 2, 0, 'shield', '2 nectar, block 6'),
    A('Soothe', 1, 3, 0, 'morale', '+1 morale, 2 nectar'),
    A('Nurse Bite', 1, 1, 3, 'dmg', 'free'),
  ] },
  { id: 'guard', name: 'Guard', hp: 18, move: 3, color: '#e08a00', glyph: 'GU', role: 'holds the gate hex', abilities: [
    A('Gate Slam', 1, 1, 6, 'push', 'push foe off gate'),
    A('Thick Chitin', 1, 0, 0, 'shield', 'block 8, cannot move'),
    A('Watch Sting', 2, 1, 8, 'dmg', '2 nectar, no death'),
    A('Alarm Pheromone', 1, 0, 0, 'buff', 'all +10 hit, 3 nectar'),
  ] },
  { id: 'dancer', name: 'Dancer', hp: 10, move: 5, color: '#ffcf3f', glyph: 'DA', role: 'waggle marks, lays trails', abilities: [
    A('Waggle Dance', 2, 5, 0, 'waggle', 'full turn, Vespa repositions'),
    A('Lay Trail', 1, 0, 0, 'trail', 'trail hexes +15 hit'),
    A('Figure Eight', 1, 1, 4, 'dmg', 'free'),
    A('Tempo Beat', 1, 0, 0, 'haste', '2 nectar, bees act sooner'),
  ] },
  { id: 'forager', name: 'Forager', hp: 11, move: 5, color: '#f2c230', glyph: 'FO', role: 'wins the nectar race', abilities: [
    A('Deep Forage', 1, 0, 0, 'forage', '+6 nectar on flowers'),
    A('Nectar Bomb', 1, 2, 5, 'dmg', '3 nectar, sticky -1 move'),
    A('Pollen Burst', 1, 2, 2, 'calm', '2 nectar, foe skips'),
    A('Haul Home', 1, 0, 0, 'haul', 'bank carried nectar x2'),
  ] },
  { id: 'sapper', name: 'Sapper', hp: 12, move: 4, color: '#d97b06', glyph: 'SA', role: 'breaks eggs and walls', abilities: [
    A('Wax Charge', 1, 2, 6, 'dmg', '2 nectar, breaks egg cells'),
    A('Propolis Trap', 1, 1, 0, 'trap', 'foe entering takes 5'),
    A('Comb Breaker', 2, 1, 9, 'dmg', '3 nectar, cracks walls'),
    A('Smoke Pot', 1, 3, 0, 'smoke', '3 nectar, 1 smoke hex'),
  ] },
  { id: 'herald', name: 'Herald', hp: 11, move: 4, color: '#ffe27a', glyph: 'HE', role: 'orders, tempo, morale', abilities: [
    A('Queen Order', 1, 4, 0, 'order', 'ally +1 AP, 2 nectar'),
    A('Rally Buzz', 1, 0, 0, 'morale', '+2 morale, 3 nectar'),
    A('Challenge', 1, 3, 0, 'taunt', 'foes target Herald'),
    A('Sonic Jab', 1, 2, 4, 'dmg', '1 nectar'),
  ] },
  { id: 'champion', name: 'Queen Champion', hp: 16, move: 4, color: '#ffb400', glyph: 'QC', role: 'duels Vespa herself', abilities: [
    A('Royal Sting', 2, 1, 10, 'dmg', '4 nectar, no death'),
    A('Crown Guard', 1, 1, 0, 'shield', 'ally block 8, 2 nectar'),
    A('Hive Vengeance', 1, 2, 6, 'dmg', '+2 per dead bee'),
    A('Golden Rush', 1, 3, 5, 'dmg', 'self 2 dmg, moves first'),
  ] },
];
export const CLASS_BY_ID = Object.fromEntries(CLASSES.map((c) => [c.id, c]));

export const FOES = [
  // id, name, hp, move, range, dmg, intent pattern, color
  ['hornet', 'Gate Hornet', 9, 3, 1, 6, 'sting nearest bee', '#c62828'],
  ['wasp', 'Paper Wasp', 8, 4, 1, 4, 'dart the forager', '#ef6c00'],
  ['ant', 'Red Ant Raider', 7, 3, 1, 3, 'steal 3 nectar', '#b71c1c'],
  ['spider', 'Orb Spider', 11, 2, 2, 5, 'web: bee loses move', '#6a1b9a'],
  ['mite', 'Varroa Mite', 5, 4, 1, 2, 'drain 1 morale', '#4e342e'],
  ['bird', 'Bee-eater', 14, 5, 1, 8, 'swoop the dancer', '#00838f'],
  ['yellowjacket', 'Yellowjacket', 10, 4, 1, 5, 'sting, then retreat', '#f9a825'],
  ['baldhornet', 'Bald Hornet', 13, 3, 1, 7, 'break pheromone trail', '#37474f'],
  ['robber', 'Robber Fly', 9, 5, 1, 5, 'steal 4 nectar, flee', '#5d4037'],
  ['dragonfly', 'Dragonfly', 12, 6, 1, 6, 'cross the wind lane', '#0277bd'],
  ['mantis', 'Mantis', 13, 3, 1, 9, 'ambush from clover', '#2e7d32'],
  ['beetle', 'Hive Beetle', 15, 2, 1, 4, 'eat stored nectar', '#3e2723'],
  ['waxmoth', 'Wax Moth', 8, 4, 2, 3, 'chew comb wall open', '#8d6e63'],
  ['assassin', 'Assassin Bug', 10, 4, 1, 8, 'strike the nurse', '#880e4f'],
  ['crab', 'Crab Spider', 11, 2, 1, 6, 'wait on flower, pounce', '#ad1457'],
  ['cicada', 'Cicada Killer', 14, 4, 1, 7, 'knock bee off trail', '#558b2f'],
  ['tarantula', 'Tarantula Hawk', 16, 4, 1, 10, 'paralyse the guard', '#4527a0'],
  ['sawfly', 'Sawfly Swarm', 9, 3, 2, 4, 'sting over the hedge', '#00695c'],
];
export const FOE_BY_ID = Object.fromEntries(FOES.map((f) => [f[0], {
  id: f[0], name: f[1], hp: f[2], move: f[3], range: f[4], dmg: f[5], intent: f[6], color: f[7],
}]));

export const BOSSES = [
  { id: 'vespa', name: 'Queen Vespa the Usurper', hp: 34, move: 3, range: 1, dmg: 9, color: '#8e0000',
    intent: 'lay 2 hornet eggs on the gate hexes', phase2: 'enraged: lays 3 eggs, +3 dmg' },
  { id: 'mandible', name: 'Mandible, Ant Emperor', hp: 40, move: 2, range: 1, dmg: 8, color: '#7f0000',
    intent: 'order ants to steal 6 nectar', phase2: 'summons 2 ant raiders' },
  { id: 'widow', name: 'Widow of the Orb', hp: 32, move: 3, range: 2, dmg: 8, color: '#4a148c',
    intent: 'web the whole trail', phase2: 'webs every bee on flowers' },
  { id: 'beak', name: 'Beak, the Bee-eater King', hp: 36, move: 5, range: 1, dmg: 11, color: '#006064',
    intent: 'swoop: eats the weakest bee', phase2: 'swoops twice a turn' },
  { id: 'smokejack', name: 'Smokejack the Beekeeper', hp: 38, move: 2, range: 3, dmg: 6, color: '#455a64',
    intent: 'pump the smoker: wall +1 column', phase2: 'smoke covers half the board' },
  { id: 'mitequeen', name: 'Mother Varroa', hp: 30, move: 3, range: 1, dmg: 7, color: '#3e2723',
    intent: 'drain 2 morale, heal 4', phase2: 'mites burst from eggs' },
];
export const BOSS_BY_ID = Object.fromEntries(BOSSES.map((b) => [b.id, b]));

export const MAPS = [
  // name, bossId, par (turns), foe mix, terrain seed flavour
  ['Clover Gate', 'vespa', 8, ['hornet', 'hornet', 'wasp', 'ant']],
  ['Smoke Drift Hollow', 'smokejack', 9, ['hornet', 'wasp', 'mite', 'robber']],
  ['Wax Bridge Crossing', 'vespa', 8, ['yellowjacket', 'spider', 'hornet']],
  ['Ant Road', 'mandible', 9, ['ant', 'ant', 'beetle', 'hornet']],
  ['Orb Web Meadow', 'widow', 9, ['spider', 'crab', 'wasp', 'hornet']],
  ['Bee-eater Perch', 'beak', 8, ['bird', 'dragonfly', 'robber']],
  ['Thorn Hedge Line', 'vespa', 10, ['sawfly', 'mantis', 'hornet', 'wasp']],
  ['Nectar Pool War', 'vespa', 9, ['hornet', 'yellowjacket', 'ant', 'ant']],
  ['Scorched Apiary', 'smokejack', 10, ['baldhornet', 'waxmoth', 'mite']],
  ['Queen Cell Siege', 'vespa', 10, ['hornet', 'hornet', 'tarantula']],
  ['Wind Lane Ambush', 'beak', 9, ['dragonfly', 'cicada', 'robber', 'wasp']],
  ['Comb Wall Breach', 'mandible', 10, ['beetle', 'waxmoth', 'ant', 'assassin']],
  ['Varroa Brood', 'mitequeen', 9, ['mite', 'mite', 'hornet', 'spider']],
  ['Gate of Two Queens', 'vespa', 11, ['hornet', 'baldhornet', 'yellowjacket']],
  ['Smoker Last Pump', 'smokejack', 11, ['hornet', 'wasp', 'bird', 'mite']],
  ['Widow Second Web', 'widow', 11, ['spider', 'spider', 'crab', 'assassin']],
  ['Emperor March', 'mandible', 11, ['ant', 'ant', 'ant', 'tarantula']],
  ['Vespa Final Hive', 'vespa', 12, ['hornet', 'hornet', 'baldhornet', 'bird']],
].map((m, i) => ({ id: i, name: m[0], boss: m[1], par: m[2], foes: m[3] }));

export const RELICS = [
  ['Amber Sting', 'Stinger dmg +3, still dies'],
  ['Double Smoker', 'Smoke calms +1 hex ring'],
  ['Pheromone Crown', 'trails last +2 turns'],
  ['Royal Comb', 'healing +4, morale +1'],
  ['Wind Wings', 'all bees +1 move downwind'],
  ['Propolis Aegis', 'shields block +4'],
  ['Nectar Vault', 'race goal -8 nectar'],
  ['Waggle Metronome', 'waggle mark +10 more hit'],
  ['Thorn Boots', 'thorn hexes cost 1, no dmg'],
  ['Egg Breaker', 'breaking eggs +8 nectar'],
  ['Morale Bell', 'morale never below 1'],
  ['Scout Lens', 'forecast shows counter first'],
  ['Gate Chains', 'gate hex +4 nectar a turn'],
  ['Venom Ledger', 'venom also -1 move'],
  ['Second Queen', 'champion revives once at 6 HP'],
  ['Smoke Veil', 'your hit in smoke -0, not -10'],
];
