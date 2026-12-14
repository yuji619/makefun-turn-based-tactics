// Thornbanner Tactics — data: classes, terrain, maps, difficulty.
// Original names, art direction and numbers; no commercial game content.

export const COLS = 12;
export const ROWS = 9;

// Terrain legend used by the map strings below.
// cost: movement points to enter (Infinity = impassable)
// def: damage soaked by a defender standing here
// avoid: hit-chance penalty for attackers shooting at a defender here
export const TERRAIN = {
  '.': { name: 'Meadow', cost: 1, def: 0, avoid: 0, blurb: 'Open ground. No bonus.' },
  'f': { name: 'Pinewood', cost: 2, def: 1, avoid: 15, blurb: '+1 DEF, attackers −15% hit. Costs 2 to enter.' },
  'h': { name: 'Highland', cost: 2, def: 1, avoid: 5, blurb: '+1 DEF; attackers standing here gain +10% hit and +1 range for bows.' },
  '~': { name: 'River', cost: Infinity, def: 0, avoid: 0, blurb: 'Impassable. Cross at a bridge.' },
  '=': { name: 'Stone bridge', cost: 1, def: 0, avoid: 0, blurb: 'The only way across the river.' },
  'F': { name: 'Watchfort', cost: 2, def: 2, avoid: 10, blurb: '+2 DEF, attackers −10% hit. Restores 3 HP at turn start.' },
  '#': { name: 'Ruined wall', cost: Infinity, def: 0, avoid: 0, blurb: 'Impassable rubble. Blocks movement, not arrows.' },
  'r': { name: 'Ember road', cost: 1, def: 0, avoid: 0, blurb: 'A well-kept road. No bonus.' },
};

export const CLASSES = {
  knight: {
    title: 'Knight', hp: 27, atk: 9, def: 4, move: 4, range: [1, 1], spd: 5, hit: 92, crit: 5,
    weapon: 'Oathblade', color: '#3b82c4', dark: '#1d4e79',
    ability: { name: 'Shield Slam', cd: 3, desc: 'Strike for +3 damage and stun: the target loses its next turn.' },
    blurb: 'A wall with a sword. Holds bridges and doorways.',
  },
  lancer: {
    title: 'Lancer', hp: 23, atk: 8, def: 3, move: 6, range: [1, 1], spd: 8, hit: 90, crit: 10,
    weapon: 'Thornlance', color: '#2fa37c', dark: '#16634a',
    ability: { name: 'Thorn Charge', cd: 3, desc: '+1 damage per tile moved this turn (max +5), then strike.' },
    blurb: 'Fastest banner on the field. Punishes anything left alone.',
  },
  archer: {
    title: 'Archer', hp: 19, atk: 8, def: 2, move: 4, range: [2, 3], spd: 7, hit: 88, crit: 15,
    weapon: 'Yew longbow', color: '#e0a32e', dark: '#96690f',
    ability: { name: 'Sky Volley', cd: 3, desc: 'Shoot at range 2–4 with +20% hit. Cannot be countered.' },
    blurb: 'Kills from three tiles away. Helpless up close — keep her screened.',
  },
  mage: {
    title: 'Embermage', hp: 17, atk: 10, def: 1, move: 4, range: [1, 2], spd: 6, hit: 86, crit: 10,
    weapon: 'Cinder staff', color: '#9b5de5', dark: '#5e2ea6',
    ability: { name: 'Cinder Nova', cd: 3, desc: 'Blast a tile at range 1–2: full damage to the target, half to every enemy beside it.' },
    blurb: 'Ignores half of enemy DEF. Fragile, decisive.',
  },
  cleric: {
    title: 'Dawncleric', hp: 20, atk: 5, def: 2, move: 4, range: [1, 2], spd: 6, hit: 90, crit: 0, heal: 10,
    weapon: 'Sunmace', color: '#f2e3c6', dark: '#b08a4f',
    ability: { name: 'Dawn Radiance', cd: 3, desc: 'Heal every ally within 2 tiles for 8 HP.' },
    blurb: 'Mends 10 HP at range 1–2. The reason the banner still stands.',
  },
  raider: {
    title: 'Raider', hp: 20, atk: 8, def: 2, move: 4, range: [1, 1], spd: 6, hit: 86, crit: 5,
    weapon: 'Notched axe', color: '#c94f4f', dark: '#7c2626',
    ability: null, blurb: 'Ashen Company footman. Ordinary, and numerous.',
  },
  brute: {
    title: 'Brute', hp: 31, atk: 11, def: 3, move: 3, range: [1, 1], spd: 3, hit: 82, crit: 5,
    weapon: 'Gate maul', color: '#a63d63', dark: '#5f1e38',
    ability: null, blurb: 'Slow, enormous, and very hard to move.',
  },
  stalker: {
    title: 'Stalker', hp: 18, atk: 9, def: 1, move: 5, range: [1, 1], spd: 9, hit: 90, crit: 18,
    weapon: 'Twin fangs', color: '#5b6770', dark: '#2e363d',
    ability: null, blurb: 'Hunts your back line. Watch the red danger zone.',
  },
  hexer: {
    title: 'Hexer', hp: 17, atk: 9, def: 1, move: 4, range: [1, 2], spd: 6, hit: 84, crit: 8,
    weapon: 'Ash wand', color: '#7a4fa3', dark: '#43265f',
    ability: null, blurb: 'Ashen Company spell-slinger. Ignores half of DEF.',
  },
  warlord: {
    title: 'Warlord', hp: 40, atk: 12, def: 4, move: 4, range: [1, 1], spd: 7, hit: 90, crit: 12,
    weapon: 'Bannerbreaker', color: '#d43d2a', dark: '#6e1508',
    ability: null, blurb: 'Vex of the Ashen Company. Defeat him and the vale is free.',
  },
};

export const HEROES = [
  { id: 'bram', name: 'Bram', cls: 'knight' },
  { id: 'sella', name: 'Sella', cls: 'lancer' },
  { id: 'wren', name: 'Wren', cls: 'archer' },
  { id: 'odric', name: 'Odric', cls: 'mage' },
  { id: 'mira', name: 'Mira', cls: 'cleric' },
];

export const DIFFICULTY = {
  story: { label: 'Story', enemyHp: 0.8, enemyAtk: -2, note: 'A gentler vale. Enemies hit softer.' },
  standard: { label: 'Standard', enemyHp: 1, enemyAtk: 0, note: 'The intended campaign.' },
  hard: { label: 'Hard', enemyHp: 1.2, enemyAtk: 2, note: 'The Ashen Company means it.' },
};

// Three linked maps. Player spawns on the left, enemies hold the right.
// objective: 'rout' (defeat every enemy) or 'boss' (defeat the named unit).
export const MAPS = [
  {
    name: 'Map 1 · Ember Ford',
    objective: 'rout',
    objectiveText: 'Rout the Ashen raiders — defeat all 6 enemies',
    turnLimit: 12,
    intro: 'Raiders hold the far bank of the Ember. Cross the bridge, use the pinewood, and break them.',
    terrain: [
      '..f....~..f.',
      '.f...h.~....',
      '....f..~.f..',
      '..h....~....',
      '.rrrrrr=rrr.',
      '....f..~..h.',
      '..f....~.f..',
      '.h...f.~....',
      '....f..~..F.',
    ],
    heroes: [[1, 3], [1, 5], [0, 4], [0, 2], [0, 6]],
    enemies: [
      { cls: 'raider', name: 'Raider', x: 8, y: 3 },
      { cls: 'raider', name: 'Raider', x: 8, y: 5 },
      { cls: 'stalker', name: 'Stalker', x: 9, y: 2 },
      { cls: 'hexer', name: 'Hexer', x: 10, y: 4 },
      { cls: 'raider', name: 'Raider', x: 10, y: 6 },
      { cls: 'brute', name: 'Brute', x: 9, y: 4 },
    ],
  },
  {
    name: 'Map 2 · Ruins of Cael',
    objective: 'rout',
    objectiveText: 'Clear the ruins — defeat all 8 enemies',
    turnLimit: 14,
    intro: 'The old watchfort still stands in the ruins. Take it, hold it, and let the Company come to you.',
    terrain: [
      '.f..#....f..',
      '....#..f....',
      '..h....##.h.',
      '.f..F.......',
      '....F..f..f.',
      '..f....#....',
      '.h..##...F..',
      '....#..f....',
      '..f....h..f.',
    ],
    heroes: [[1, 4], [2, 6], [0, 3], [0, 5], [1, 2]],
    enemies: [
      { cls: 'raider', name: 'Raider', x: 8, y: 2 },
      { cls: 'raider', name: 'Raider', x: 8, y: 6 },
      { cls: 'stalker', name: 'Stalker', x: 9, y: 4 },
      { cls: 'stalker', name: 'Stalker', x: 10, y: 1 },
      { cls: 'hexer', name: 'Hexer', x: 10, y: 5 },
      { cls: 'brute', name: 'Brute', x: 9, y: 3 },
      { cls: 'raider', name: 'Raider', x: 10, y: 7 },
      { cls: 'hexer', name: 'Hexer', x: 11, y: 4 },
    ],
  },
  {
    name: 'Map 3 · Thornbanner Keep',
    objective: 'boss',
    objectiveText: 'Defeat Warlord Vex — the map ends when he falls',
    turnLimit: 16,
    intro: 'Vex waits behind his guard at the keep gate. You need not kill them all — only him.',
    terrain: [
      '..f...#..f..',
      '.h....#.....',
      '....f...F...',
      '..f.....##..',
      '.rrrrrrrrrrF',
      '..f.....##..',
      '....f...F...',
      '.h....#.....',
      '..f...#..f..',
    ],
    heroes: [[1, 4], [2, 2], [0, 4], [0, 6], [1, 6]],
    enemies: [
      { cls: 'raider', name: 'Gate guard', x: 8, y: 3 },
      { cls: 'raider', name: 'Gate guard', x: 8, y: 5 },
      { cls: 'brute', name: 'Brute', x: 9, y: 4 },
      { cls: 'stalker', name: 'Stalker', x: 9, y: 1 },
      { cls: 'stalker', name: 'Stalker', x: 9, y: 7 },
      { cls: 'hexer', name: 'Hexer', x: 10, y: 2 },
      { cls: 'hexer', name: 'Hexer', x: 10, y: 6 },
      { cls: 'warlord', name: 'Vex', x: 11, y: 4 },
    ],
  },
];
