// Thornbanner Tactics — a complete turn-based tactics campaign in the browser.
// Five heroes, three linked grid maps, terrain, counters, abilities, an enemy
// AI phase, levelling and a graded settlement. Static files only: no network,
// no library, every figure and tile is SVG drawn here, every sound synthesised.

import { COLS, ROWS, TERRAIN, CLASSES, HEROES, DIFFICULTY, MAPS } from './data.js';
import { sfx, toggleMute, isMuted } from './audio.js';

const $ = (sel) => document.querySelector(sel);
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
let rngState = (Number(params.get('seed')) || 7) >>> 0;
function rng() { // mulberry32 — seeded, so screenshots and tests are deterministic
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const key = (x, y) => x + ',' + y;
const inBounds = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ================= art: terrain tiles ================= */

function terrainSVG(ch, x, y) {
  const v = (x * 7 + y * 13) % 3; // deterministic variation
  const grass = (x + y) % 2 ? '#5d7f42' : '#648a47';
  const tufts = `<path d="M${10 + v * 18} 58 q2 -9 5 -12 M${16 + v * 18} 58 q0 -10 -3 -13" stroke="#4a6b34" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
  const base = `<rect width="72" height="72" fill="${grass}"/>`;
  switch (ch) {
    case 'f': return `<svg class="terrain-art" viewBox="0 0 72 72">${base}
      <rect width="72" height="72" fill="#3f6034" opacity=".55"/>
      ${[[20, 46, 1], [44, 38, 1.25], [33, 58, .8]].map(([cx, cy, s]) => `
        <g transform="translate(${cx} ${cy}) scale(${s})">
          <rect x="-2.5" y="2" width="5" height="9" fill="#5a3d24"/>
          <path d="M0 -26 L13 4 L-13 4 Z" fill="#2e5230"/>
          <path d="M0 -26 L13 4 L0 4 Z" fill="#3a663c"/>
          <path d="M0 -17 L9 2 L-9 2 Z" fill="#457a47" opacity=".8"/>
        </g>`).join('')}</svg>`;
    case 'h': return `<svg class="terrain-art" viewBox="0 0 72 72">${base}
      <path d="M4 62 Q36 14 68 62 Z" fill="#8a9a58"/>
      <path d="M36 24 Q52 38 68 62 L36 62 Z" fill="#7a8a4c"/>
      <path d="M26 34 Q36 24 46 34 Q36 40 26 34Z" fill="#c9c39a"/>
      ${tufts}</svg>`;
    case '~': return `<svg class="terrain-art" viewBox="0 0 72 72">
      <rect width="72" height="72" fill="#2e6b8f"/>
      <rect width="72" height="72" fill="#3a82ab" opacity=".35"/>
      ${[16, 36, 56].map((cy, i) => `<path d="M${4 + ((v + i) % 3) * 8} ${cy} q8 -6 16 0 q8 6 16 0 q8 -6 16 0" stroke="#bfe6f5" stroke-width="2.6" fill="none" opacity=".75" stroke-linecap="round"/>`).join('')}
      </svg>`;
    case '=': return `<svg class="terrain-art" viewBox="0 0 72 72">
      <rect width="72" height="72" fill="#2e6b8f"/>
      <rect x="0" y="10" width="72" height="52" fill="#8a6b4a"/>
      ${[0, 12, 24, 36, 48, 60].map((px) => `<rect x="${px + 1}" y="12" width="10" height="48" fill="${px % 24 ? '#9a7a55' : '#7d5f3f'}"/>`).join('')}
      <rect x="0" y="8" width="72" height="6" fill="#6b4e30"/><rect x="0" y="58" width="72" height="6" fill="#6b4e30"/>
      </svg>`;
    case 'F': return `<svg class="terrain-art" viewBox="0 0 72 72">${base}
      <rect x="14" y="22" width="44" height="42" rx="3" fill="#9aa3ab"/>
      <rect x="14" y="22" width="22" height="42" fill="#aeb7bf"/>
      ${[14, 26, 38, 50].map((px) => `<rect x="${px}" y="12" width="8" height="14" fill="#8b959e"/>`).join('')}
      <rect x="12" y="24" width="48" height="5" fill="#7c868f"/>
      <path d="M31 64 v-16 a5 5 0 0 1 10 0 v16 Z" fill="#4a3826"/>
      <rect x="22" y="34" width="7" height="10" rx="3" fill="#33404d"/>
      <rect x="44" y="34" width="7" height="10" rx="3" fill="#33404d"/>
      <path d="M36 12 v-9" stroke="#5a3d24" stroke-width="2.4"/>
      <path d="M36 3 h13 l-4 4 4 4 H36Z" fill="#c94f4f"/></svg>`;
    case '#': return `<svg class="terrain-art" viewBox="0 0 72 72">${base}
      <rect width="72" height="72" fill="#6e7a6a" opacity=".5"/>
      <path d="M10 64 V26 l14 -8 v46Z" fill="#8b959e"/>
      <path d="M38 64 V34 l16 -10 8 8 v32Z" fill="#79838c"/>
      <path d="M24 64 V44 l14 -6 v26Z" fill="#9aa3ab"/>
      <path d="M14 34 h7 M44 42 h9 M28 52 h6" stroke="#5c666f" stroke-width="2.6"/>
      <path d="M8 64 l10 -7 9 7Z M40 64 l11 -8 10 8Z" fill="#6b757e"/></svg>`;
    case 'r': return `<svg class="terrain-art" viewBox="0 0 72 72">${base}
      <rect x="0" y="18" width="72" height="36" fill="#b39a6d"/>
      <rect x="0" y="18" width="72" height="5" fill="#c4ab7d"/><rect x="0" y="49" width="72" height="5" fill="#a0875c"/>
      ${[8, 30, 52].map((px) => `<ellipse cx="${px + v * 4}" cy="${30 + (px % 3) * 6}" rx="5" ry="3" fill="#9c8459"/>`).join('')}
      </svg>`;
    default: return `<svg class="terrain-art" viewBox="0 0 72 72">${base}${tufts}
      ${v === 0 ? '<circle cx="54" cy="18" r="2.6" fill="#e8dcc0"/><circle cx="18" cy="24" r="2.2" fill="#e8b4c8"/>' : ''}</svg>`;
  }
}

/* ================= art: unit figures ================= */

// One little banner-figure per class: cloak, head, and the weapon that
// tells you the job at a glance. Enemy figures wear ash-red and horns.
export function unitSVG(cls) {
  const c = CLASSES[cls];
  const skin = '#e8b98d';
  const cloak = `<path d="M30 22 L44 58 Q30 63 16 58 Z" fill="${c.color}"/>
    <path d="M30 22 L44 58 Q37 60 30 60 Z" fill="${c.dark}" opacity=".65"/>
    <rect x="21" y="40" width="18" height="4.4" rx="2" fill="#3a2c1c"/>
    <rect x="27.5" y="40" width="5" height="4.4" fill="#e0a32e"/>`;
  const head = `<circle cx="30" cy="15" r="8.6" fill="${skin}"/>
    <circle cx="27" cy="15" r="1.25" fill="#26313f"/><circle cx="33.4" cy="15" r="1.25" fill="#26313f"/>
    <path d="M27.4 19.4 q2.8 1.8 5.4 0" stroke="#a06a42" stroke-width="1.5" fill="none" stroke-linecap="round"/>`;
  const gear = {
    knight: `<path d="M20.5 14 a9.5 9.5 0 0 1 19 0 l0 3.4 h-19Z" fill="#b9c4ce"/>
      <path d="M30 4.5 q7 -3.4 10 .8 q-5.6 1.6 -10 .6Z" fill="#c94f4f"/>
      <path d="M8 30 h15 v14 q0 9 -7.5 12 q-7.5 -3 -7.5 -12Z" fill="#3b82c4" stroke="#d7e6f2" stroke-width="2"/>
      <path d="M15.5 34 v15 M10 40 h11" stroke="#f2e3c6" stroke-width="2.6"/>
      <path d="M46 22 l9 -13 M51 15 l5 5" stroke="#dfe7ee" stroke-width="3.2" stroke-linecap="round"/>`,
    lancer: `<path d="M21 13 a9 9 0 0 1 18 0 l0 2.6 h-18Z" fill="#2fa37c"/>
      <path d="M30 4 q9 -2 11 4 q-6 .4 -11 -1Z" fill="#f2e3c6"/>
      <path d="M48 60 L38 8" stroke="#8a6b4a" stroke-width="3.4" stroke-linecap="round"/>
      <path d="M38 8 l-2.4 -7 6.4 4.4Z" fill="#dfe7ee"/>
      <path d="M39.4 14 l11 3 -4.6 5.4 -7.6 -3.4Z" fill="#2fa37c"/>
      <circle cx="13" cy="42" r="8" fill="#16634a" stroke="#d7f2e4" stroke-width="2"/>`,
    archer: `<path d="M20 18 a10.5 10.5 0 0 1 20 0 l-3.4 1.4 a7.4 7.4 0 0 0 -13.2 0Z" fill="#96690f"/>
      <path d="M47 12 q13 18 0 38" stroke="#8a6b4a" stroke-width="3.4" fill="none" stroke-linecap="round"/>
      <path d="M47 12 L47 50" stroke="#f2e3c6" stroke-width="1.6"/>
      <path d="M34 31 h15 M45 27 l6 4 -6 4" stroke="#dfe7ee" stroke-width="2.4" fill="none"/>
      <path d="M13 30 l-3 -9 M17 30 l-1 -10" stroke="#c9a86a" stroke-width="2.4"/>`,
    mage: `<path d="M30 0 L40 17 H20Z" fill="#5e2ea6"/>
      <ellipse cx="30" cy="17.4" rx="13" ry="3.2" fill="#43265f"/>
      <circle cx="30" cy="8" r="2.2" fill="#e0a32e"/>
      <path d="M48 58 L44 20" stroke="#5a3d24" stroke-width="3.4" stroke-linecap="round"/>
      <circle cx="43.6" cy="15" r="6" fill="#f4a261"/><circle cx="43.6" cy="15" r="3" fill="#ffd23e"/>
      <path d="M14 34 q-4 8 1 13" stroke="#c9a6f2" stroke-width="2.6" fill="none"/>`,
    cleric: `<path d="M19.5 19 a10.5 10.5 0 0 1 21 0 l-3.6 1.6 a7.2 7.2 0 0 0 -13.8 0Z" fill="#f2e3c6"/>
      <path d="M47 58 L45 24" stroke="#8a6b4a" stroke-width="3.4" stroke-linecap="round"/>
      <circle cx="44.8" cy="17" r="6.4" fill="none" stroke="#e0a32e" stroke-width="3"/>
      <circle cx="44.8" cy="17" r="2.4" fill="#ffd23e"/>
      <path d="M14 36 h7 M17.5 32.5 v7" stroke="#b08a4f" stroke-width="2.8"/>`,
    raider: `<path d="M20.5 14 a9.5 9.5 0 0 1 19 0 l0 3 h-19Z" fill="#5c666f"/>
      <path d="M21 10 q-8 -3 -9 -10 q6 1 10 6Z M39 10 q8 -3 9 -10 q-6 1 -10 6Z" fill="#e8dcc0"/>
      <path d="M47 56 L42 26" stroke="#8a6b4a" stroke-width="3.4" stroke-linecap="round"/>
      <path d="M42 24 q12 -3 13 7 q-8 4 -13 1Z" fill="#b9c4ce"/>`,
    brute: `<path d="M13 58 L19 26 Q30 19 41 26 L47 58 Q30 63 13 58Z" fill="${c.color}"/>
      <path d="M19 26 Q30 19 41 26 L44 40 H16Z" fill="${c.dark}" opacity=".6"/>
      <path d="M20 12 a10 10 0 0 1 20 0 l0 3 h-20Z" fill="#3a2c1c"/>
      <path d="M20 9 q-9 -2 -11 -10 q7 0 12 6Z M40 9 q9 -2 11 -10 q-7 0 -12 6Z" fill="#e8dcc0"/>
      <path d="M50 58 L45 28" stroke="#8a6b4a" stroke-width="4" stroke-linecap="round"/>
      <rect x="39" y="14" width="15" height="13" rx="2.5" fill="#79838c" transform="rotate(14 46 20)"/>`,
    stalker: `<path d="M19.5 19 a10.5 10.5 0 0 1 21 0 l-3.6 1.6 a7.2 7.2 0 0 0 -13.8 0Z" fill="#2e363d"/>
      <rect x="22.6" y="16.6" width="14.8" height="4.6" rx="2.2" fill="#141a22"/>
      <path d="M12 40 l-7 10 M14 36 l-9 3" stroke="#dfe7ee" stroke-width="2.8" stroke-linecap="round"/>
      <path d="M48 40 l7 10 M46 36 l9 3" stroke="#dfe7ee" stroke-width="2.8" stroke-linecap="round"/>`,
    hexer: `<path d="M19.5 19 a10.5 10.5 0 0 1 21 0 l-3.6 1.6 a7.2 7.2 0 0 0 -13.8 0Z" fill="#43265f"/>
      <path d="M48 58 L44 24" stroke="#3a2c1c" stroke-width="3.2" stroke-linecap="round"/>
      <circle cx="43.6" cy="18" r="5.6" fill="#9b5de5"/><circle cx="43.6" cy="18" r="2.6" fill="#e0c8ff"/>
      <path d="M13 36 q5 5 0 11" stroke="#c9a6f2" stroke-width="2.6" fill="none"/>`,
    warlord: `<path d="M12 60 L20 24 Q30 17 40 24 L48 60 Q30 66 12 60Z" fill="${c.color}"/>
      <path d="M20 24 Q30 17 40 24 L42 38 H18Z" fill="${c.dark}" opacity=".55"/>
      <path d="M21 12 l3 -8 6 6 6 -6 3 8 q-9 3.4 -18 0Z" fill="#e0a32e"/>
      <path d="M48 20 l8 -14 M52 12 l5 5" stroke="#dfe7ee" stroke-width="4" stroke-linecap="round"/>
      <path d="M6 32 h14 v13 q0 8.4 -7 11 q-7 -2.6 -7 -11Z" fill="#6e1508" stroke="#e0a32e" stroke-width="2.2"/>
      <path d="M13 36 l0 12 M8.4 41 h9.2" stroke="#e0a32e" stroke-width="2.6"/>`,
  };
  const body = (cls === 'brute' || cls === 'warlord') ? '' : cloak;
  return `<svg viewBox="0 0 60 64" aria-hidden="true">${body}${head}${gear[cls] || ''}</svg>`;
}

/* ================= state ================= */

const S = {
  mapIdx: 0, difficulty: 'standard', turn: 1, phase: 'title',
  units: [], selectedId: null, mode: 'idle', // idle | moved | attack | ability | heal
  forecast: null, // {attackerId, targetId, kind}
  cursor: { x: 1, y: 3 }, dangerOn: false, busy: false,
  log: [], heroProgress: {}, stats: null, startedAt: 0,
};
function freshStats() {
  return { kills: 0, damage: 0, healed: 0, heroesLost: 0, turns: 0, crits: 0 };
}
S.stats = freshStats();

const map = () => MAPS[S.mapIdx];
const terrainAt = (x, y) => TERRAIN[map().terrain[y][x]];
const unitAt = (x, y) => S.units.find((u) => u.hp > 0 && u.x === x && u.y === y);
const byId = (id) => S.units.find((u) => u.id === id);
const heroes = () => S.units.filter((u) => u.side === 'hero' && u.hp > 0);
const enemies = () => S.units.filter((u) => u.side === 'enemy' && u.hp > 0);
const selected = () => (S.selectedId ? byId(S.selectedId) : null);

function makeUnit(id, name, cls, side, x, y) {
  const c = CLASSES[cls];
  const diff = DIFFICULTY[S.difficulty];
  const prog = side === 'hero' ? (S.heroProgress[id] || {}) : {};
  const maxHp = Math.round((c.hp + (prog.bonusHp || 0)) * (side === 'enemy' ? diff.enemyHp : 1));
  return {
    id, name, cls, side, x, y,
    hp: prog.hp != null ? Math.min(maxHp, Math.max(Math.ceil(maxHp / 2), prog.hp)) : maxHp,
    maxHp,
    atk: c.atk + (prog.bonusAtk || 0) + (side === 'enemy' ? diff.enemyAtk : 0),
    def: c.def + (prog.bonusDef || 0),
    move: c.move, range: c.range, spd: c.spd, hit: c.hit, crit: c.crit,
    level: prog.level || 1, xp: prog.xp || 0,
    bonusHp: prog.bonusHp || 0, bonusAtk: prog.bonusAtk || 0, bonusDef: prog.bonusDef || 0,
    acted: false, cd: 0, stunned: false, hasMoved: false, movedTiles: 0,
    origX: x, origY: y, el: null,
  };
}

function loadMap(idx) {
  S.mapIdx = idx;
  S.turn = 1;
  S.selectedId = null;
  S.mode = 'idle';
  S.forecast = null;
  S.units = [];
  const m = map();
  HEROES.forEach((h, i) => {
    const [x, y] = m.heroes[i];
    S.units.push(makeUnit(h.id, h.name, h.cls, 'hero', x, y));
  });
  m.enemies.forEach((e, i) => {
    S.units.push(makeUnit('e' + idx + '-' + i, e.name, e.cls, 'enemy', e.x, e.y));
  });
  buildBoard();
  $('#map-name').textContent = m.name;
  $('#objective').innerHTML = '⚑ Objective: <b>' + esc(m.objectiveText) + '</b>';
  logLine('<b>' + esc(m.name) + '</b> — ' + esc(m.intro));
  render();
}

function saveHeroProgress(healFraction) {
  for (const u of S.units.filter((u) => u.side === 'hero')) {
    const healed = u.hp > 0
      ? Math.min(u.maxHp, u.hp + Math.round(u.maxHp * healFraction))
      : Math.ceil(u.maxHp / 2); // fallen heroes are carried back, at half health
    S.heroProgress[u.id] = {
      level: u.level, xp: u.xp, bonusHp: u.bonusHp,
      bonusAtk: u.bonusAtk, bonusDef: u.bonusDef, hp: healed,
    };
  }
}

/* ================= movement & ranges ================= */

// Dijkstra over terrain costs. Enemies block passage; allies may be passed
// through but not stopped on. Returns Map key -> {x, y, cost, prev}.
function reachable(unit) {
  const out = new Map();
  const start = key(unit.x, unit.y);
  out.set(start, { x: unit.x, y: unit.y, cost: 0, prev: null });
  const frontier = [{ x: unit.x, y: unit.y, cost: 0 }];
  while (frontier.length) {
    frontier.sort((a, b) => a.cost - b.cost);
    const cur = frontier.shift();
    if (cur.cost > out.get(key(cur.x, cur.y)).cost) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (!inBounds(nx, ny)) continue;
      const step = terrainAt(nx, ny).cost;
      if (!isFinite(step)) continue;
      const occupant = unitAt(nx, ny);
      if (occupant && occupant.side !== unit.side) continue;
      const cost = cur.cost + step;
      if (cost > unit.move) continue;
      const k = key(nx, ny);
      if (!out.has(k) || cost < out.get(k).cost) {
        out.set(k, { x: nx, y: ny, cost, prev: key(cur.x, cur.y) });
        frontier.push({ x: nx, y: ny, cost });
      }
    }
  }
  // Cannot end the move on an occupied tile (except your own start).
  for (const [k, tile] of [...out]) {
    const occ = unitAt(tile.x, tile.y);
    if (occ && occ.id !== unit.id) out.delete(k);
  }
  return out;
}

function pathTo(reach, x, y) {
  const path = [];
  let k = key(x, y);
  while (k) {
    const tile = reach.get(k);
    if (!tile) break;
    path.unshift({ x: tile.x, y: tile.y });
    k = tile.prev;
  }
  return path;
}

// Effective attack band from a tile: a bow on highland reaches one further.
function rangeBand(unit, x, y) {
  let [lo, hi] = unit.range;
  if (unit.cls === 'archer' && map().terrain[y][x] === 'h') hi += 1;
  return [lo, hi];
}
function inRangeBand(unit, from, target, bandOverride) {
  const [lo, hi] = bandOverride || rangeBand(unit, from.x, from.y);
  const d = dist(from, target);
  return d >= lo && d <= hi;
}
function targetsFrom(unit, from, bandOverride) {
  return S.units.filter((u) =>
    u.hp > 0 && u.side !== unit.side && inRangeBand(unit, from, u, bandOverride));
}
// Every tile any enemy could strike next turn (move + range) — the danger zone.
function dangerTiles() {
  const set = new Set();
  for (const e of enemies()) {
    for (const tile of reachable(e).values()) {
      const [lo, hi] = rangeBand(e, tile.x, tile.y);
      for (let x = 0; x < COLS; x++) for (let y = 0; y < ROWS; y++) {
        const d = Math.abs(x - tile.x) + Math.abs(y - tile.y);
        if (d >= lo && d <= hi) set.add(key(x, y));
      }
    }
  }
  return set;
}

/* ================= combat maths ================= */

function strikeDamage(attacker, defender, bonus = 0) {
  const terrainDef = terrainAt(defender.x, defender.y).def;
  let soak = defender.def + terrainDef;
  if (attacker.cls === 'mage' || attacker.cls === 'hexer') soak = Math.floor(soak / 2);
  return Math.max(1, attacker.atk + bonus - soak);
}
function strikeHit(attacker, defender, bonus = 0) {
  let hit = attacker.hit + bonus - terrainAt(defender.x, defender.y).avoid;
  if (map().terrain[attacker.y][attacker.x] === 'h') hit += 10;
  return Math.max(30, Math.min(100, hit));
}
// The forecast the player sees before committing — exact numbers, no surprises
// beyond the hit roll itself.
function forecast(attacker, defender, opts = {}) {
  const dmg = strikeDamage(attacker, defender, opts.dmgBonus || 0);
  const hit = strikeHit(attacker, defender, opts.hitBonus || 0);
  let counter = null;
  if (!opts.noCounter && defender.hp - dmg > 0 && inRangeBand(defender, defender, attacker)) {
    counter = {
      dmg: strikeDamage(defender, attacker),
      hit: strikeHit(defender, attacker),
      crit: defender.crit,
    };
  }
  return {
    dmg, hit, crit: attacker.crit,
    critDmg: Math.floor(dmg * 1.5) + 1,
    lethal: dmg >= defender.hp,
    counter,
  };
}

function gainXp(unit, amount) {
  if (unit.side !== 'hero' || unit.hp <= 0) return;
  unit.xp += amount;
  while (unit.xp >= 100) {
    unit.xp -= 100;
    unit.level += 1;
    unit.bonusHp += 3; unit.maxHp += 3;
    unit.bonusAtk += 1; unit.atk += 1;
    if (unit.level % 2 === 0) { unit.bonusDef += 1; unit.def += 1; }
    unit.hp = Math.min(unit.maxHp, unit.hp + 8);
    floatText(unit, 'LEVEL ' + unit.level + '!', 'crit');
    logLine('<b>' + esc(unit.name) + '</b> reaches level ' + unit.level + '! +1 ATK, +3 max HP.', 'good');
    sfx.level();
  }
}

/* ================= actions ================= */

async function animateMove(unit, path) {
  S.busy = true;
  sfx.move();
  for (const step of path.slice(1)) {
    unit.x = step.x; unit.y = step.y;
    positionUnit(unit);
    await sleep(80);
  }
  S.busy = false;
}

async function doMove(unit, x, y) {
  const reach = reachable(unit);
  const path = pathTo(reach, x, y);
  unit.movedTiles = Math.max(0, path.length - 1);
  await animateMove(unit, path);
  unit.hasMoved = true;
  S.mode = 'moved';
  S.forecast = null;
  render();
}

function projectile(from, to, color) {
  const board = $('#board');
  const el = document.createElement('div');
  el.className = 'projectile';
  el.style.background = color;
  el.style.boxShadow = '0 0 10px ' + color;
  const tile = board.clientWidth / COLS;
  el.style.left = (from.x + 0.5) * tile + 'px';
  el.style.top = (from.y + 0.42) * tile + 'px';
  board.appendChild(el);
  requestAnimationFrame(() => {
    el.style.left = (to.x + 0.5) * tile + 'px';
    el.style.top = (to.y + 0.42) * tile + 'px';
  });
  setTimeout(() => el.remove(), 360);
}

function floatText(unit, text, cls = '') {
  const board = $('#board');
  const tile = board.clientWidth / COLS;
  const el = document.createElement('div');
  el.className = 'float-num ' + cls;
  el.textContent = text;
  el.style.left = (unit.x + 0.5) * tile + 'px';
  el.style.top = unit.y * tile + 2 + 'px';
  board.appendChild(el);
  setTimeout(() => el.remove(), 1050);
}

// One strike, with animation. Returns damage dealt (0 on a miss).
async function strike(attacker, defender, opts = {}) {
  const ranged = dist(attacker, defender) > 1 || attacker.cls === 'archer';
  if (ranged) {
    projectile(attacker, defender,
      attacker.cls === 'mage' || attacker.cls === 'hexer' ? '#f4a261' : '#f2e3c6');
    if (attacker.cls === 'mage' || attacker.cls === 'hexer') sfx.magic(); else sfx.bow();
    await sleep(300);
  } else if (attacker.el) {
    attacker.el.classList.add(defender.x >= attacker.x ? 'lunge-r' : 'lunge-l');
    sfx.sword();
    await sleep(190);
    attacker.el.classList.remove('lunge-r', 'lunge-l');
  }
  const hitChance = strikeHit(attacker, defender, opts.hitBonus || 0);
  if (rng() * 100 >= hitChance) {
    floatText(defender, 'MISS', 'miss');
    sfx.miss();
    logLine('<b>' + esc(attacker.name) + '</b> swings at <b>' + esc(defender.name) + '</b> — and misses (' + hitChance + '%).');
    await sleep(280);
    return 0;
  }
  let dmg = strikeDamage(attacker, defender, opts.dmgBonus || 0);
  const isCrit = rng() * 100 < attacker.crit;
  if (isCrit) dmg = Math.floor(dmg * 1.5) + 1;
  defender.hp = Math.max(0, defender.hp - dmg);
  if (attacker.side === 'hero') S.stats.damage += dmg;
  if (isCrit) { S.stats.crits += 1; sfx.crit(); } else sfx.hurt();
  floatText(defender, (isCrit ? 'CRIT ' : '') + '−' + dmg, isCrit ? 'crit' : '');
  if (defender.el) {
    defender.el.classList.add('hit-flash');
    setTimeout(() => defender.el && defender.el.classList.remove('hit-flash'), 400);
  }
  logLine('<b>' + esc(attacker.name) + '</b> hits <b>' + esc(defender.name) + '</b> for ' + dmg +
    (isCrit ? ' (critical!)' : '') + '. ' + esc(defender.name) + ': ' + defender.hp + '/' + defender.maxHp + ' HP.',
    defender.side === 'hero' ? 'bad' : '');
  renderUnits();
  await sleep(260);
  if (defender.hp <= 0) await killUnit(defender, attacker);
  return dmg;
}

async function killUnit(unit, killer) {
  sfx.die();
  if (unit.side === 'enemy') S.stats.kills += 1;
  else S.stats.heroesLost += 1;
  logLine('<b>' + esc(unit.name) + '</b> (' + CLASSES[unit.cls].title + ') falls!',
    unit.side === 'hero' ? 'bad' : 'good');
  if (unit.el) unit.el.classList.add('dying');
  if (killer) gainXp(killer, 34);
  await sleep(520);
  if (unit.el) { unit.el.remove(); unit.el = null; }
  render();
}

// Full exchange: attacker strikes, defender counters if able and alive.
async function doAttack(attacker, defender, opts = {}) {
  S.busy = true;
  S.forecast = null;
  const dealt = await strike(attacker, defender, opts);
  if (dealt > 0 && attacker.hp > 0) gainXp(attacker, 12);
  if (opts.onHit && dealt > 0 && defender.hp > 0) opts.onHit(defender);
  if (opts.splash) { // Cinder Nova: half damage to enemies beside the target
    for (const other of enemies().filter((e) => e.id !== defender.id && dist(e, defender) === 1)) {
      const splash = Math.max(1, Math.floor(strikeDamage(attacker, other) / 2));
      other.hp = Math.max(0, other.hp - splash);
      floatText(other, '−' + splash);
      logLine('Cinder splash burns <b>' + esc(other.name) + '</b> for ' + splash + '.');
      renderUnits();
      if (other.hp <= 0) await killUnit(other, attacker);
    }
  }
  if (!opts.noCounter && defender.hp > 0 && attacker.hp > 0 &&
      inRangeBand(defender, defender, attacker)) {
    logLine('<b>' + esc(defender.name) + '</b> counters!');
    await sleep(120);
    await strike(defender, attacker);
    if (defender.hp > 0) gainXp(defender, 6);
  }
  finishAction(attacker);
  S.busy = false;
  render();
  checkEnd();
}

async function doHeal(cleric, ally) {
  S.busy = true;
  S.forecast = null;
  projectile(cleric, ally, '#8fe3ae');
  sfx.heal();
  await sleep(300);
  const amount = Math.min(CLASSES.cleric.heal, ally.maxHp - ally.hp);
  ally.hp += amount;
  S.stats.healed += amount;
  floatText(ally, '+' + amount, 'heal');
  logLine('<b>' + esc(cleric.name) + '</b> mends <b>' + esc(ally.name) + '</b> for ' + amount + ' HP.', 'good');
  gainXp(cleric, 15);
  finishAction(cleric);
  S.busy = false;
  render();
}

async function doAbility(unit, target) {
  const ability = CLASSES[unit.cls].ability;
  unit.cd = ability.cd;
  logLine('<b>' + esc(unit.name) + '</b> uses <b>' + esc(ability.name) + '</b>!');
  if (unit.cls === 'cleric') { // Dawn Radiance: instant, no target
    S.busy = true;
    sfx.heal();
    for (const ally of heroes().filter((a) => dist(a, unit) <= 2)) {
      const amount = Math.min(8, ally.maxHp - ally.hp);
      if (amount > 0) {
        ally.hp += amount;
        S.stats.healed += amount;
        floatText(ally, '+' + amount, 'heal');
      }
    }
    gainXp(unit, 15);
    finishAction(unit);
    S.busy = false;
    render();
    return;
  }
  const opts = {};
  if (unit.cls === 'knight') {
    opts.dmgBonus = 3;
    opts.onHit = (d) => { d.stunned = true; floatText(d, 'STUNNED', 'miss'); };
  }
  if (unit.cls === 'lancer') opts.dmgBonus = Math.min(5, unit.movedTiles);
  if (unit.cls === 'archer') { opts.hitBonus = 20; opts.noCounter = true; }
  if (unit.cls === 'mage') { opts.splash = true; opts.noCounter = true; }
  await doAttack(unit, target, opts);
}

function finishAction(unit) {
  unit.acted = true;
  unit.hasMoved = false;
  if (S.selectedId === unit.id) S.selectedId = null;
  S.mode = 'idle';
  S.forecast = null;
}

/* ================= enemy AI ================= */

// Score every (tile, target) pair the enemy could reach: expected damage,
// a kill bonus, minus the counter it would eat. No target in reach means
// advance on the nearest hero, preferring defensive ground.
function planEnemyMove(enemy) {
  const reach = reachable(enemy);
  let best = null;
  for (const tile of reach.values()) {
    for (const hero of heroes()) {
      if (!inRangeBand(enemy, tile, hero)) continue;
      const ghost = { ...enemy, x: tile.x, y: tile.y };
      const fc = forecast(ghost, hero);
      let score = fc.dmg * fc.hit / 100 + (fc.lethal ? 60 : 0);
      if (fc.counter) score -= fc.counter.dmg * fc.counter.hit / 100 * 0.6;
      score += terrainAt(tile.x, tile.y).def * 1.5;
      score -= tile.cost * 0.15;
      if (hero.cls === 'cleric' || hero.cls === 'mage') score += 3; // hunt the back line
      if (!best || score > best.score) best = { score, tile, target: hero };
    }
  }
  if (best) return best;
  let advance = null;
  for (const tile of reach.values()) {
    const nearest = Math.min(...heroes().map((h) => Math.abs(h.x - tile.x) + Math.abs(h.y - tile.y)));
    const score = -nearest * 10 + terrainAt(tile.x, tile.y).def * 2 - tile.cost * 0.1;
    if (!advance || score > advance.score) advance = { score, tile, target: null };
  }
  return advance;
}

async function enemyPhase() {
  S.phase = 'enemy';
  S.selectedId = null;
  S.mode = 'idle';
  S.forecast = null;
  sfx.enemyTurn();
  showBanner('Enemy turn', map().name + ' · Turn ' + S.turn);
  render();
  await sleep(800);
  hideBanner();
  const order = enemies().sort((a, b) => b.spd - a.spd);
  for (const enemy of order) {
    if (S.phase !== 'enemy') return; // map ended mid-phase
    if (enemy.hp <= 0) continue;
    if (enemy.stunned) {
      enemy.stunned = false;
      enemy.acted = true;
      floatText(enemy, 'STUNNED', 'miss');
      logLine('<b>' + esc(enemy.name) + '</b> is stunned and loses the turn.', 'good');
      render();
      await sleep(480);
      continue;
    }
    S.selectedId = enemy.id;
    render();
    await sleep(170);
    const plan = planEnemyMove(enemy);
    if (plan && (plan.tile.x !== enemy.x || plan.tile.y !== enemy.y)) {
      const reach = reachable(enemy);
      await animateMove(enemy, pathTo(reach, plan.tile.x, plan.tile.y));
    }
    if (plan && plan.target && plan.target.hp > 0) {
      await doAttack(enemy, plan.target);
      if (S.phase !== 'enemy') return;
    } else {
      enemy.acted = true;
    }
    S.selectedId = null;
    render();
    await sleep(110);
  }
  if (S.phase !== 'enemy') return;
  startPlayerTurn();
}

function startPlayerTurn() {
  S.turn += 1;
  S.stats.turns += 1;
  if (S.turn > map().turnLimit) {
    defeat('The banner held too long — turn ' + map().turnLimit + ' was the limit. The Ashen Company overruns the vale.');
    return;
  }
  S.phase = 'player';
  for (const u of S.units) {
    u.acted = false;
    u.hasMoved = false;
    u.movedTiles = 0;
    if (u.cd > 0) u.cd -= 1;
    if (u.hp > 0 && map().terrain[u.y][u.x] === 'F' && u.hp < u.maxHp) {
      const amount = Math.min(3, u.maxHp - u.hp);
      u.hp += amount;
      floatText(u, '+' + amount, 'heal');
      logLine('<b>' + esc(u.name) + '</b> rests in the watchfort (+' + amount + ' HP).');
    }
  }
  sfx.turn();
  showBanner('Your turn', 'Turn ' + S.turn + ' of ' + map().turnLimit);
  render();
  setTimeout(hideBanner, 900);
}

function endTurn() {
  if (S.phase !== 'player' || S.busy) return;
  S.stats.turns += 0; // counted when the next player turn begins
  enemyPhase();
}

/* ================= win / lose ================= */

function checkEnd() {
  if (S.phase === 'over') return true;
  const m = map();
  const bossDown = m.objective === 'boss' &&
    !S.units.some((u) => u.cls === 'warlord' && u.hp > 0);
  const routed = enemies().length === 0;
  if (bossDown || routed) { mapClear(); return true; }
  if (heroes().length === 0) {
    defeat('Every hero has fallen. The thornbanner is trampled into the mud.');
    return true;
  }
  return false;
}

function grade() {
  const s = S.stats;
  const score = s.kills * 10 + s.damage + s.healed - s.heroesLost * 60 - s.turns * 4;
  if (score >= 620) return 'S';
  if (score >= 500) return 'A';
  if (score >= 380) return 'B';
  if (score >= 260) return 'C';
  return 'D';
}

function mapClear() {
  S.phase = 'over';
  S.selectedId = null;
  saveHeroProgress(0.6);
  if (S.mapIdx < MAPS.length - 1) {
    sfx.win();
    showOverlay(`
      <p class="sub">${esc(map().name)} — cleared in ${S.turn} turns</p>
      <h2>The banner <span class="accent">advances</span></h2>
      <p>Your heroes rest and mend 60% of their wounds. Fallen heroes are carried
      back at half health. Next: <b>${esc(MAPS[S.mapIdx + 1].name)}</b> —
      ${esc(MAPS[S.mapIdx + 1].intro)}</p>
      <div class="stats-grid">
        <div><strong>${S.stats.kills}</strong><span>Enemies felled</span></div>
        <div><strong>${heroes().length}/5</strong><span>Heroes standing</span></div>
        <div><strong>${S.stats.healed}</strong><span>HP mended</span></div>
        <div><strong>${S.stats.crits}</strong><span>Criticals</span></div>
      </div>
      <button class="big-btn" id="ov-next">March to ${esc(MAPS[S.mapIdx + 1].name.split('·')[1].trim())} ▸</button>`);
    $('#ov-next').addEventListener('click', () => {
      hideOverlay();
      loadMap(S.mapIdx + 1);
      S.phase = 'player';
      showBanner('Your turn', MAPS[S.mapIdx].name);
      setTimeout(hideBanner, 1000);
      render();
    });
  } else {
    victory();
  }
  render();
}

function victory() {
  S.phase = 'over';
  sfx.win();
  const s = S.stats;
  showOverlay(`
    <p class="sub">Thornbanner Keep — Warlord Vex has fallen</p>
    <h2>Victory for the <span class="accent">Thornbanner</span></h2>
    <div class="grade">${grade()}</div>
    <p>The Ashen Company scatters. Bram plants the thornbanner on the keep gate
    while Mira tends the wounded and Wren watches the road home. The vale is free.</p>
    <div class="stats-grid">
      <div><strong>${s.kills}</strong><span>Enemies felled</span></div>
      <div><strong>${s.turns + S.turn}</strong><span>Total turns</span></div>
      <div><strong>${s.damage}</strong><span>Damage dealt</span></div>
      <div><strong>${s.healed}</strong><span>HP mended</span></div>
      <div><strong>${s.crits}</strong><span>Criticals</span></div>
      <div><strong>${s.heroesLost}</strong><span>Hero falls</span></div>
      <div><strong>${heroes().length}/5</strong><span>Heroes standing</span></div>
      <div><strong>${DIFFICULTY[S.difficulty].label}</strong><span>Difficulty</span></div>
    </div>
    <button class="big-btn" id="ov-again">Play the campaign again</button>`);
  $('#ov-again').addEventListener('click', () => startCampaign(S.difficulty));
  render();
}

function defeat(reason) {
  S.phase = 'over';
  sfx.lose();
  showOverlay(`
    <p class="sub">${esc(map().name)} — turn ${S.turn}</p>
    <h2>The banner <span class="accent">falls</span></h2>
    <p>${esc(reason)}</p>
    <div class="stats-grid">
      <div><strong>${S.stats.kills}</strong><span>Enemies felled</span></div>
      <div><strong>${enemies().length}</strong><span>Enemies left</span></div>
      <div><strong>${S.stats.damage}</strong><span>Damage dealt</span></div>
      <div><strong>${S.stats.healed}</strong><span>HP mended</span></div>
    </div>
    <button class="big-btn" id="ov-retry">Retry this map</button>
    <button class="big-btn secondary" id="ov-restart">Restart campaign</button>`);
  $('#ov-retry').addEventListener('click', () => {
    hideOverlay();
    loadMap(S.mapIdx);
    S.phase = 'player';
    render();
  });
  $('#ov-restart').addEventListener('click', () => startCampaign(S.difficulty));
  render();
}

function startCampaign(difficulty) {
  S.difficulty = difficulty;
  S.heroProgress = {};
  S.stats = freshStats();
  S.log = [];
  hideOverlay();
  loadMap(0);
  S.phase = 'player';
  showBanner('Your turn', MAPS[0].name + ' · ' + DIFFICULTY[difficulty].label);
  setTimeout(hideBanner, 1100);
  render();
}

/* ================= rendering ================= */

function buildBoard() {
  const board = $('#board');
  board.innerHTML = '';
  const m = map();
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const tile = document.createElement('div');
    tile.className = 'tile';
    tile.dataset.x = x; tile.dataset.y = y;
    tile.style.left = (x * 100 / COLS) + '%';
    tile.style.top = (y * 100 / ROWS) + '%';
    tile.style.width = (100 / COLS) + '%';
    tile.style.height = (100 / ROWS) + '%';
    tile.innerHTML = terrainSVG(m.terrain[y][x], x, y) + '<div class="hl"></div>';
    tile.title = TERRAIN[m.terrain[y][x]].name;
    tile.addEventListener('click', () => clickTile(x, y));
    board.appendChild(tile);
  }
  for (const unit of S.units) {
    const el = document.createElement('div');
    el.className = 'unit ' + unit.side + (unit.cls === 'warlord' ? ' boss' : '');
    el.dataset.unit = unit.id;
    el.innerHTML = `<div class="shadow"></div><div class="base-ring"></div>
      <div class="figure">${unitSVG(unit.cls)}</div>
      <div class="lvl"></div><div class="hp-num"></div><div class="status"></div>
      <div class="hpbar"><i></i></div>`;
    unit.el = el;
    board.appendChild(el);
    positionUnit(unit);
  }
}

function positionUnit(unit) {
  if (!unit.el) return;
  const board = $('#board');
  const tile = board.clientWidth / COLS;
  unit.el.style.width = tile + 'px';
  unit.el.style.height = tile + 'px';
  unit.el.style.left = unit.x * tile + 'px';
  unit.el.style.top = unit.y * tile + 'px';
}

function targetableIds() {
  const unit = selected();
  if (!unit || unit.side !== 'hero' || S.phase !== 'player') return new Set();
  if (S.mode === 'ability') {
    const band = unit.cls === 'archer' ? [2, 4] : unit.range;
    return new Set(targetsFrom(unit, unit, band).map((u) => u.id));
  }
  if (S.mode === 'heal') {
    return new Set(heroes().filter((a) => a.hp < a.maxHp && dist(unit, a) <= 2).map((u) => u.id));
  }
  return new Set(targetsFrom(unit, unit).map((u) => u.id));
}

function renderUnits() {
  const targets = targetableIds();
  for (const unit of S.units) {
    if (!unit.el) continue;
    const pct = Math.max(0, unit.hp / unit.maxHp * 100);
    const bar = unit.el.querySelector('.hpbar i');
    bar.style.width = pct + '%';
    bar.className = pct <= 32 ? 'low' : '';
    unit.el.querySelector('.hp-num').textContent = unit.hp;
    unit.el.querySelector('.lvl').textContent = unit.level > 1 ? 'Lv' + unit.level : '';
    unit.el.querySelector('.status').textContent = unit.stunned ? '✦' : '';
    unit.el.classList.toggle('acted', unit.acted && unit.side === 'hero');
    unit.el.classList.toggle('selected', S.selectedId === unit.id);
    unit.el.classList.toggle('targetable', targets.has(unit.id));
    positionUnit(unit);
  }
}

function renderHighlights() {
  const board = $('#board');
  const danger = S.dangerOn ? dangerTiles() : new Set();
  const unit = selected();
  let moveTiles = new Set();
  let ringTiles = new Set();
  if (unit && unit.hp > 0 && (S.phase === 'player' || S.phase === 'enemy')) {
    const showMove = unit.side === 'enemy' || (!unit.hasMoved && !unit.acted && S.mode === 'idle');
    if (showMove) moveTiles = new Set([...reachable(unit).keys()]);
    const band = S.mode === 'ability' && unit.cls === 'archer' ? [2, 4] : rangeBand(unit, unit.x, unit.y);
    for (let x = 0; x < COLS; x++) for (let y = 0; y < ROWS; y++) {
      const d = Math.abs(x - unit.x) + Math.abs(y - unit.y);
      if (d >= band[0] && d <= band[1]) ringTiles.add(key(x, y));
    }
  }
  board.querySelectorAll('.tile').forEach((tile) => {
    const k = key(Number(tile.dataset.x), Number(tile.dataset.y));
    tile.classList.toggle('move-ok', moveTiles.has(k) && !ringTiles.has(k));
    tile.classList.toggle('atk-range', ringTiles.has(k));
    tile.classList.toggle('danger', danger.has(k) && !moveTiles.has(k) && !ringTiles.has(k));
    tile.classList.toggle('cursor',
      Number(tile.dataset.x) === S.cursor.x && Number(tile.dataset.y) === S.cursor.y);
  });
}

function renderOrder() {
  const strip = $('#order-strip');
  const order = S.units.filter((u) => u.hp > 0)
    .sort((a, b) => b.spd - a.spd || (a.side === b.side ? 0 : a.side === 'hero' ? -1 : 1));
  strip.innerHTML = order.map((u) => `
    <div class="order-chip ${u.side}${u.acted ? ' acted' : ''}${S.selectedId === u.id ? ' active' : ''}"
         title="${esc(u.name)} · ${CLASSES[u.cls].title} · ${u.hp}/${u.maxHp} HP">
      ${unitSVG(u.cls)}<span>${esc(u.name)}</span><span class="spd" title="Speed">${u.spd}</span>
    </div>`).join('');
  $('#army-counts').innerHTML =
    '<b class="hero-n">⚑ ' + heroes().length + '</b> vs <b class="enemy-n">' +
    enemies().length + ' ⚑</b>';
}

function renderUnitCard() {
  const card = $('#unit-card');
  const unit = selected();
  if (!unit) {
    card.innerHTML = `<p class="empty-note"><b>Your move, commander.</b><br>
      Click a hero: <b style="color:#8fc3ee">blue tiles</b> are where they can move,
      the <b style="color:#f0958a">red ring</b> is their attack range from here.
      Click a pulsing enemy to see the exact battle forecast before you commit.
      Terrain matters — pinewood and watchforts soak damage, highland extends a bow.</p>`;
    return;
  }
  const c = CLASSES[unit.cls];
  const terrain = terrainAt(unit.x, unit.y);
  const pct = Math.max(0, unit.hp / unit.maxHp * 100);
  card.innerHTML = `
    <div class="uc-head">
      <div class="uc-portrait">${unitSVG(unit.cls)}</div>
      <div>
        <h3>${esc(unit.name)} ${unit.level > 1 ? '<span style="color:var(--gold);font-size:15px">Lv ' + unit.level + '</span>' : ''}</h3>
        <p class="uc-class">${c.title} · ${esc(c.weapon)} · ${unit.side === 'hero' ? 'Thornbanner' : 'Ashen Company'}${unit.acted && unit.side === 'hero' ? ' · acted' : ''}${unit.stunned ? ' · stunned' : ''}</p>
      </div>
    </div>
    <div class="hp-line"><span>HP ${unit.hp}/${unit.maxHp}</span>
      <div class="bar"><i class="${pct <= 32 ? 'low' : ''}" style="width:${pct}%"></i></div></div>
    <div class="stat-grid">
      <div><strong>${unit.atk}</strong><span>Attack</span></div>
      <div><strong>${unit.def}</strong><span>Defence</span></div>
      <div><strong>${unit.move}</strong><span>Move</span></div>
      <div><strong>${unit.range[0] === unit.range[1] ? unit.range[0] : unit.range[0] + '–' + unit.range[1]}</strong><span>Range</span></div>
      <div><strong>${unit.hit}%</strong><span>Hit</span></div>
      <div><strong>${unit.crit}%</strong><span>Crit</span></div>
      <div><strong>${unit.spd}</strong><span>Speed</span></div>
      <div><strong>${unit.side === 'hero' ? (unit.acted ? 'Done' : 'Ready') : 'Enemy'}</strong><span>Status</span></div>
    </div>
    ${c.ability ? `<p class="ability-line">✦ <b>${esc(c.ability.name)}</b>${unit.cd > 0 ? ' <span class="cd">(ready in ' + unit.cd + ' turns)</span>' : ' <span class="cd">(ready)</span>'} — ${esc(c.ability.desc)}</p>` : ''}
    ${unit.side === 'hero' ? `<div class="xp-line">Experience ${unit.xp}/100<div class="bar"><i style="width:${unit.xp}%"></i></div></div>` : ''}
    <p class="terrain-line">Standing on <b>${terrain.name}</b> — ${esc(terrain.blurb)}</p>
    <p class="uc-blurb">${esc(c.blurb)}</p>`;
}

function renderForecast() {
  const box = $('#forecast');
  if (!S.forecast) { box.hidden = true; box.innerHTML = ''; return; }
  const attacker = byId(S.forecast.attackerId);
  const defender = byId(S.forecast.targetId);
  if (!attacker || !defender) { box.hidden = true; return; }
  box.hidden = false;
  if (S.forecast.kind === 'heal') {
    const amount = Math.min(CLASSES.cleric.heal, defender.maxHp - defender.hp);
    box.innerHTML = `<h4>Mend forecast</h4>
      <div class="fc-cols">
        <div class="fc-side"><p class="fc-name">${esc(attacker.name)}</p><p class="fc-hp">${attacker.hp}/${attacker.maxHp} HP</p>
          <p class="fc-big" style="color:#8fe3ae">+${amount}</p><p class="fc-sub">healing · always lands</p></div>
        <div class="fc-vs">➜</div>
        <div class="fc-side"><p class="fc-name">${esc(defender.name)}</p><p class="fc-hp">${defender.hp}/${defender.maxHp} HP</p>
          <p class="fc-big">${defender.hp + amount}</p><p class="fc-sub">HP after mending</p></div>
      </div>
      <button class="fc-confirm" id="fc-go">Mend ${esc(defender.name)}</button>`;
  } else {
    const opts = S.forecast.kind === 'ability' ? abilityOpts(attacker) : {};
    const fc = forecast(attacker, defender, opts);
    const counterHtml = fc.counter
      ? `<p class="fc-big">${fc.counter.dmg}</p><p class="fc-sub">counter damage<br>${fc.counter.hit}% hit · ${fc.counter.crit}% crit</p>`
      : `<p class="fc-big">—</p><p class="fc-sub">${fc.lethal ? 'no counter: target falls' : 'no counter possible'}</p>`;
    box.innerHTML = `<h4>Battle forecast${S.forecast.kind === 'ability' ? ' · ' + esc(CLASSES[attacker.cls].ability.name) : ''}</h4>
      <div class="fc-cols">
        <div class="fc-side"><p class="fc-name">${esc(attacker.name)}</p><p class="fc-hp">${attacker.hp}/${attacker.maxHp} HP</p>
          <p class="fc-big">${fc.dmg}${fc.lethal ? ' <span class="lethal">☠</span>' : ''}</p>
          <p class="fc-sub">damage · ${fc.hit}% hit<br>${fc.crit}% crit (×1.5 = ${fc.critDmg})</p></div>
        <div class="fc-vs">vs</div>
        <div class="fc-side"><p class="fc-name">${esc(defender.name)}</p><p class="fc-hp">${defender.hp}/${defender.maxHp} HP</p>
          ${counterHtml}</div>
      </div>
      <p class="fc-note">${fc.lethal ? '<span class="lethal">This strike defeats ' + esc(defender.name) + '.</span>' :
        esc(defender.name) + ' would be left on ' + Math.max(0, defender.hp - fc.dmg) + ' HP.'}
        Terrain: ${terrainAt(defender.x, defender.y).name}${terrainAt(defender.x, defender.y).def ? ' (+' + terrainAt(defender.x, defender.y).def + ' DEF)' : ''}.</p>
      <button class="fc-confirm" id="fc-go">⚔ Strike ${esc(defender.name)}</button>`;
  }
  $('#fc-go').addEventListener('click', confirmForecast);
}

function abilityOpts(unit) {
  if (unit.cls === 'knight') return { dmgBonus: 3 };
  if (unit.cls === 'lancer') return { dmgBonus: Math.min(5, unit.movedTiles) };
  if (unit.cls === 'archer') return { hitBonus: 20, noCounter: true };
  if (unit.cls === 'mage') return { splash: true, noCounter: true };
  return {};
}

function renderActions() {
  const box = $('#actions');
  const unit = selected();
  const canAct = S.phase === 'player' && !S.busy && unit && unit.side === 'hero' && !unit.acted && unit.hp > 0;
  if (!canAct || S.forecast) { box.innerHTML = ''; return; }
  const c = CLASSES[unit.cls];
  const attackTargets = targetsFrom(unit, unit).length;
  const healTargets = unit.cls === 'cleric'
    ? heroes().filter((a) => a.hp < a.maxHp && dist(unit, a) <= 2).length : 0;
  const btns = [];
  if (S.mode === 'attack' || S.mode === 'ability' || S.mode === 'heal') {
    btns.push(`<button class="act-btn armed" data-act="cancel">✕ Cancel<small>pick a pulsing target</small></button>`);
  } else {
    btns.push(`<button class="act-btn primary" data-act="attack" ${attackTargets ? '' : 'disabled'}>⚔ Attack<small>${attackTargets ? attackTargets + ' in range ' + unit.range.join('–') : 'none in range'}</small></button>`);
    if (unit.cls === 'cleric') {
      btns.push(`<button class="act-btn" data-act="heal" ${healTargets ? '' : 'disabled'}>✚ Mend<small>${healTargets ? healTargets + ' wounded in range' : 'nobody wounded near'}</small></button>`);
    }
    if (c.ability) {
      btns.push(`<button class="act-btn" data-act="ability" ${unit.cd > 0 ? 'disabled' : ''}>✦ ${esc(c.ability.name)}<small>${unit.cd > 0 ? 'ready in ' + unit.cd + ' turns' : 'special ability'}</small></button>`);
    }
    if (S.mode === 'moved') btns.push(`<button class="act-btn" data-act="undo">↩ Undo move<small>back to start tile</small></button>`);
    btns.push(`<button class="act-btn" data-act="wait">Wait<small>end ${esc(unit.name)}'s turn</small></button>`);
  }
  box.innerHTML = btns.join('');
  box.querySelectorAll('button').forEach((b) =>
    b.addEventListener('click', () => actionButton(b.dataset.act)));
}

function logLine(html, cls = '') {
  S.log.push({ html, cls });
  if (S.log.length > 30) S.log.shift();
  renderLog();
}
function renderLog() {
  $('#log').innerHTML = S.log.slice(-6)
    .map((l) => `<div class="${l.cls}">${l.html}</div>`).join('');
}

function render() {
  $('#phase-label').textContent =
    S.phase === 'enemy' ? 'Enemy turn' :
    S.phase === 'over' ? 'Map ended' :
    S.phase === 'title' ? 'Campaign' : 'Your turn';
  $('#turn-label').textContent = 'Turn ' + S.turn + ' / ' + map().turnLimit;
  $('#turn-box').classList.toggle('enemy', S.phase === 'enemy');
  $('#btn-end').disabled = S.phase !== 'player' || S.busy;
  const left = heroes().filter((u) => !u.acted).length;
  $('#btn-end').textContent = S.phase === 'enemy' ? 'Enemy is moving…'
    : left > 0 ? 'End turn ▸ (' + left + ' hero' + (left > 1 ? 'es' : '') + ' ready)'
    : 'End turn ▸';
  $('#btn-danger').classList.toggle('on', S.dangerOn);
  renderHighlights();
  renderUnits();
  renderOrder();
  renderUnitCard();
  renderForecast();
  renderActions();
  renderLog();
}

function showBanner(title, sub) {
  const banner = $('#phase-banner');
  banner.hidden = false;
  banner.className = S.phase === 'enemy' ? 'enemy' : '';
  banner.innerHTML = `<div class="banner-card">${esc(title)}<small>${esc(sub || '')}</small></div>`;
}
function hideBanner() { $('#phase-banner').hidden = true; }
function showOverlay(html) {
  const overlay = $('#overlay');
  overlay.innerHTML = `<div class="overlay-card">${html}</div>`;
  overlay.hidden = false;
}
function hideOverlay() { $('#overlay').hidden = true; }

/* ================= input ================= */

function select(unit) {
  S.selectedId = unit ? unit.id : null;
  S.mode = unit && unit.hasMoved ? 'moved' : 'idle';
  S.forecast = null;
  if (unit) { S.cursor = { x: unit.x, y: unit.y }; sfx.select(); }
  render();
}

async function clickTile(x, y) {
  S.cursor = { x, y };
  if (S.busy || S.phase !== 'player') { render(); return; }
  const clicked = unitAt(x, y);
  const unit = selected();
  const heroReady = unit && unit.side === 'hero' && !unit.acted && unit.hp > 0;

  // Confirming a forecast by clicking the target again.
  if (S.forecast && clicked && clicked.id === S.forecast.targetId) {
    confirmForecast();
    return;
  }
  // Targeting modes.
  if (heroReady && (S.mode === 'attack' || S.mode === 'ability') &&
      clicked && clicked.side === 'enemy' && targetableIds().has(clicked.id)) {
    S.forecast = { attackerId: unit.id, targetId: clicked.id, kind: S.mode };
    sfx.select();
    render();
    return;
  }
  if (heroReady && S.mode === 'heal' && clicked && clicked.side === 'hero' &&
      targetableIds().has(clicked.id)) {
    S.forecast = { attackerId: unit.id, targetId: clicked.id, kind: 'heal' };
    render();
    return;
  }
  // Direct attack / mend without pressing the button first.
  if (heroReady && clicked && clicked.side === 'enemy' &&
      inRangeBand(unit, unit, clicked)) {
    S.forecast = { attackerId: unit.id, targetId: clicked.id, kind: 'attack' };
    sfx.select();
    render();
    return;
  }
  if (heroReady && unit.cls === 'cleric' && clicked && clicked.side === 'hero' &&
      clicked.id !== unit.id && clicked.hp < clicked.maxHp && dist(unit, clicked) <= 2) {
    S.forecast = { attackerId: unit.id, targetId: clicked.id, kind: 'heal' };
    render();
    return;
  }
  // Select one of your heroes.
  if (clicked && clicked.side === 'hero') { select(clicked); return; }
  // Move the selected hero.
  if (heroReady && !unit.hasMoved && S.mode === 'idle') {
    if (x === unit.x && y === unit.y) { // stay put, open the action menu
      unit.hasMoved = true; unit.movedTiles = 0; S.mode = 'moved';
      render();
      return;
    }
    if (reachable(unit).has(key(x, y))) {
      S.busy = true; render();
      await doMove(unit, x, y);
      return;
    }
  }
  // Inspect an enemy, or clear the selection.
  if (clicked) { select(clicked); return; }
  select(null);
}

async function confirmForecast() {
  if (!S.forecast || S.busy) return;
  const attacker = byId(S.forecast.attackerId);
  const target = byId(S.forecast.targetId);
  const kind = S.forecast.kind;
  S.forecast = null;
  if (!attacker || !target) { render(); return; }
  if (kind === 'heal') await doHeal(attacker, target);
  else if (kind === 'ability') await doAbility(attacker, target);
  else await doAttack(attacker, target);
}

function actionButton(act) {
  const unit = selected();
  if (!unit || S.busy) return;
  if (act === 'cancel') { S.mode = unit.hasMoved ? 'moved' : 'idle'; render(); }
  else if (act === 'attack') { S.mode = 'attack'; sfx.select(); render(); }
  else if (act === 'heal') { S.mode = 'heal'; sfx.select(); render(); }
  else if (act === 'ability') {
    if (unit.cls === 'cleric') doAbility(unit, null);
    else { S.mode = 'ability'; sfx.select(); render(); }
  } else if (act === 'undo') {
    unit.x = unit.origX; unit.y = unit.origY;
    unit.hasMoved = false; unit.movedTiles = 0;
    S.mode = 'idle';
    sfx.move();
    render();
  } else if (act === 'wait') {
    logLine('<b>' + esc(unit.name) + '</b> waits.');
    finishAction(unit);
    render();
  }
}

function cycleHero() {
  const ready = heroes().filter((u) => !u.acted);
  if (!ready.length) return;
  const idx = ready.findIndex((u) => u.id === S.selectedId);
  select(ready[(idx + 1) % ready.length]);
}

document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Tab') { ev.preventDefault(); if (S.phase === 'player') cycleHero(); }
  else if (ev.key === 'e' || ev.key === 'E' || ev.key === ' ') {
    if (S.phase === 'player') { ev.preventDefault(); endTurn(); }
  } else if (ev.key === 'd' || ev.key === 'D') { S.dangerOn = !S.dangerOn; render(); }
  else if (ev.key === 'm' || ev.key === 'M') updateSoundButton(toggleMute());
  else if (ev.key === 'h' || ev.key === 'H') showHelp();
  else if (ev.key === 'Escape') {
    if (S.forecast) { S.forecast = null; render(); }
    else if (S.mode !== 'idle' && S.mode !== 'moved') actionButton('cancel');
    else select(null);
  } else if (ev.key.startsWith('Arrow')) {
    ev.preventDefault();
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[ev.key];
    if (d) {
      S.cursor.x = Math.max(0, Math.min(COLS - 1, S.cursor.x + d[0]));
      S.cursor.y = Math.max(0, Math.min(ROWS - 1, S.cursor.y + d[1]));
      render();
    }
  } else if (ev.key === 'Enter') {
    if (S.phase === 'player') clickTile(S.cursor.x, S.cursor.y);
  }
});

function updateSoundButton(muted) {
  $('#btn-sound').textContent = muted ? 'Sound off' : 'Sound on';
}
$('#btn-end').addEventListener('click', endTurn);
$('#btn-danger').addEventListener('click', () => { S.dangerOn = !S.dangerOn; render(); });
$('#btn-sound').addEventListener('click', () => updateSoundButton(toggleMute()));
$('#btn-help').addEventListener('click', showHelp);
window.addEventListener('resize', renderUnits);

/* ================= title & help ================= */

let pickedDifficulty = 'standard';
function showTitle() {
  S.phase = 'title';
  showOverlay(`
    <p class="sub">A turn-based tactics campaign in three maps</p>
    <h2>Thornbanner <span class="accent">Tactics</span></h2>
    <p>The Ashen Company has seized the vale. Lead <b>Bram, Sella, Wren, Odric and Mira</b>
    across the Ember Ford and the Ruins of Cael, then bring down <b>Warlord Vex</b> at the keep.
    Every map ends: rout the enemy, or fell the warlord — before the turn limit runs out.</p>
    <div class="how">
      <b>Move</b> on blue tiles, <b>strike</b> inside the red range ring — the forecast shows exact
      damage, hit %, crit and the counter before you commit. <b>Terrain</b> soaks damage:
      pinewood, highland and watchforts protect whoever holds them.
      Each hero has a <b>special ability</b>; heroes <b>level up</b> and carry wounds between maps.
      The strip up top is the <b>turn order</b> by speed. Toggle the <b>danger zone</b> to see
      every tile the enemy can strike next turn.
    </div>
    <div class="diff-row">
      ${Object.entries(DIFFICULTY).map(([k, d]) => `
        <button class="diff-btn${k === pickedDifficulty ? ' picked' : ''}" data-diff="${k}">
          ${d.label}<small>${d.note}</small></button>`).join('')}
    </div>
    <button class="big-btn" id="ov-start">⚑ Begin the campaign</button>`);
  document.querySelectorAll('.diff-btn').forEach((b) =>
    b.addEventListener('click', () => { pickedDifficulty = b.dataset.diff; showTitle(); }));
  $('#ov-start').addEventListener('click', () => startCampaign(pickedDifficulty));
  render();
}

function showHelp() {
  const wasTitle = S.phase === 'title';
  showOverlay(`
    <p class="sub">How to play</p>
    <h2>Commander&rsquo;s <span class="accent">notes</span></h2>
    <div class="how">
      <b>Your turn:</b> each hero may move once (blue tiles) and take one action —
      attack, mend, a special ability, or wait. Click a pulsing enemy for the
      <b>battle forecast</b>; click again (or Strike) to commit. Defenders
      <b>counter</b> if you are inside their range — archers cannot counter up close,
      and nobody counters a killing blow.<br><br>
      <b>Terrain:</b> pinewood +1 DEF and −15% enemy hit · highland +1 DEF, +10% hit,
      bows reach +1 · watchfort +2 DEF and heals 3 HP a turn · rivers and ruined
      walls are impassable.<br><br>
      <b>Abilities</b> recharge over 3 turns: Shield Slam stuns, Thorn Charge rewards
      distance, Sky Volley out-ranges counters, Cinder Nova splashes, Dawn Radiance
      heals the whole line. <b>XP</b> comes from hits, kills and mending; level-ups
      add attack and health, and heroes keep levels (and 60%-mended wounds) between maps.<br><br>
      <b>Keys:</b> Tab next hero · arrow keys move the cursor · Enter confirm · E end turn ·
      D danger zone · M mute · Esc cancel. Win each map before its turn limit.
    </div>
    <button class="big-btn" id="ov-close">Back to the field</button>`);
  $('#ov-close').addEventListener('click', () => {
    if (wasTitle) showTitle(); else hideOverlay();
  });
}

/* ================= deterministic screenshot states ================= */

function teleport(id, x, y, hp) {
  const u = byId(id);
  if (!u) return;
  u.x = x; u.y = y; u.origX = x; u.origY = y;
  if (hp != null) u.hp = hp;
  positionUnit(u);
}
function removeUnit(id) {
  const u = byId(id);
  if (!u) return;
  u.hp = 0;
  if (u.el) { u.el.remove(); u.el = null; }
}

function setupShot(name) {
  S.difficulty = 'standard';
  S.heroProgress = {};
  S.stats = freshStats();
  S.log = [];
  hideOverlay();
  hideBanner();
  if (name === 'battlefield') {
    loadMap(0);
    S.phase = 'player';
    S.dangerOn = true;
    logLine('Red hatching is the <b>danger zone</b>: every tile the enemy can strike next turn.');
    select(byId('sella')); // lancer: the widest blue move field on the board
  } else if (name === 'forecast') {
    loadMap(0);
    S.phase = 'player';
    S.turn = 3;
    teleport('bram', 5, 4, 21);
    teleport('sella', 4, 5, 23);
    teleport('wren', 5, 3, 19);
    teleport('odric', 4, 3, 14);
    teleport('mira', 3, 4, 20);
    teleport('e0-0', 8, 3, 13); // raider, in Wren's bow range
    teleport('e0-5', 8, 4, 22); // brute on the bridge mouth
    byId('bram').acted = true;
    logLine('<b>Bram</b> holds the bridge. <b>Wren</b> draws on the wounded raider…');
    logLine('The forecast is exact: damage, hit %, crit, and whether a counter comes back.');
    select(byId('wren'));
    S.forecast = { attackerId: 'wren', targetId: 'e0-0', kind: 'attack' };
    render();
  } else if (name === 'enemy') {
    loadMap(1);
    S.phase = 'enemy';
    S.turn = 4;
    S.dangerOn = false;
    teleport('bram', 5, 4, 18);
    teleport('sella', 6, 6, 15);
    teleport('wren', 3, 3, 19);
    teleport('odric', 4, 5, 12);
    teleport('mira', 4, 4, 17);
    removeUnit('e1-0');
    removeUnit('e1-6');
    teleport('e1-2', 7, 4, 18); // stalker closing on the line
    teleport('e1-5', 7, 3, 24); // brute
    logLine('<b>Enemy turn.</b> The stalker slips toward your back line — watch the turn-order strip.');
    select(byId('e1-2'));
    showBanner('Enemy turn', 'Map 2 · Ruins of Cael · Turn 4');
    render();
  } else if (name === 'victory') {
    loadMap(2);
    S.turn = 9;
    teleport('bram', 9, 4, 16);
    teleport('sella', 9, 3, 12);
    teleport('wren', 8, 4, 15);
    teleport('odric', 8, 5, 9);
    teleport('mira', 9, 5, 18);
    for (const u of [...enemies()]) if (u.cls !== 'raider') removeUnit(u.id);
    removeUnit('e2-1');
    const bram = byId('bram');
    bram.level = 4; bram.xp = 40; bram.maxHp = 36; bram.hp = 22; bram.atk = 12; bram.def = 5;
    const sella = byId('sella');
    sella.level = 3; sella.maxHp = 29; sella.atk = 10;
    const wren = byId('wren');
    wren.level = 3; wren.maxHp = 25; wren.atk = 10;
    S.stats = { kills: 21, damage: 386, healed: 74, heroesLost: 1, turns: 17, crits: 6 };
    logLine('<b>Vex has fallen.</b> The Ashen Company scatters from the keep gate.');
    select(bram);
    victory();
  } else {
    loadMap(0);
    S.phase = 'player';
    render();
  }
}

/* ================= boot ================= */

loadMap(0);
if (SHOT) setupShot(SHOT);
else showTitle();

// Small handle for automated play-testing (the same functions the UI calls).
window.__tactics = {
  state: () => S, clickTile, select, endTurn, reachable, targetsFrom,
  forecast, byId, heroes, enemies, confirmForecast, actionButton, startCampaign,
};
