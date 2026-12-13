// Tidebreak Deeps v2 - rebuilt with a real recorded opencode session
// All unit classes, abilities and terrain effects (the game's own names and numbers).
export const TERRAIN = {
  reef:    { name: 'Reef',    moveCost: 1, def: 0,  note: 'open coral shelf' },
  kelp:    { name: 'Kelp',    moveCost: 2, def: 1,  note: '+1 DEF, slow to cross' },
  deep:    { name: 'Deep',    moveCost: 2, def: -1, note: '-1 DEF, slow swim' },
  tide:    { name: 'Tidepool',moveCost: 1, def: 0,  heal: 2, note: 'heals 2 HP on your turn' },
};

export const ABILITIES = {
  slam: {
    id: 'slam', name: 'Storm Slam', range: 1, power: 14, hits: 0.95,
    text: 'Melee. Knocks the target one tile away if it survives.',
  },
  arc: {
    id: 'arc', name: 'Arc Bolt', range: 3, power: 11, hits: 0.85,
    text: 'Ranged. Deals +4 bonus damage to a WET target (anyone standing in Deep or Tidepool, or hit last turn).',
  },
  bloom: {
    id: 'bloom', name: 'Tide Bloom', range: 2, power: 0, heal: 9, hits: 1,
    text: 'Heals an ally within 2 tiles for 9 HP.',
  },
  stab: {
    id: 'stab', name: 'Reef Stab', range: 1, power: 9, hits: 0.95,
    text: 'Backstab: +8 damage when the target did not move last turn and you attack from behind its facing.',
  },
  bite:   { id: 'bite',   name: 'Murk Bite',  range: 1, power: 9,  hits: 0.9,  text: 'Melee bite.' },
  snipe:  { id: 'snipe',  name: 'Abyss Snipe',range: 4, power: 8,  hits: 0.75, text: 'Long ranged jab.' },
  wisp:   { id: 'wisp',   name: 'Wisp Lash',  range: 2, power: 7,  hits: 0.9,  text: 'Ethereal lash.' },
  drain:  { id: 'drain',  name: 'Leech Drain', range: 1, power: 7,  hits: 0.85, text: 'Melee bite. The Leech drinks half the damage it deals back as HP.' },
};

// Side 0 = wardens (player), side 1 = voidspawn (enemy).
export const UNIT_TYPES = {
  warden:   { name: 'Brinewarden',  side: 0, hp: 26, move: 4, initiative: 9, ability: 'slam', glyph: 'W', shape: 'shield' },
  chanter:  { name: 'Stormchanter', side: 0, hp: 18, move: 3, initiative: 7, ability: 'arc',  glyph: 'S', shape: 'hood' },
  shade:    { name: 'Kelpshade',    side: 0, hp: 16, move: 5, initiative: 8, ability: 'stab', glyph: 'K', shape: 'blade' },
  crawler:  { name: 'Murk Crawler', side: 1, hp: 18, move: 4, initiative: 6, ability: 'bite', glyph: 'C', shape: 'claw' },
  sniper:   { name: 'Abyss Sniper', side: 1, hp: 14, move: 3, initiative: 5, ability: 'snipe', glyph: 'A', shape: 'spike' },
  wraith:   { name: 'Reef Wraith',  side: 1, hp: 15, move: 4, initiative: 4, ability: 'wisp', glyph: 'R', shape: 'ghost' },
  leech:    { name: 'Grave Leech',  side: 1, hp: 22, move: 3, initiative: 3, ability: 'drain', glyph: 'L', shape: 'fang' },
};

export function newUnit(typeId, x, y, id) {
  const t = UNIT_TYPES[typeId];
  return {
    id, type: typeId, name: t.name, side: t.side, glyph: t.glyph, shape: t.shape,
    ability: t.ability, abilityData: ABILITIES[t.ability], hp: t.hp, maxHp: t.hp, move: t.move, initiative: t.initiative,
    x, y, facing: t.side === 0 ? 2 : 0, // 0 up,1 right,2 down,3 left
    movedLastTurn: false, wet: false, alive: true,
  };
}
