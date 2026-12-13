// Tidebreak Deeps v2 - rebuilt with a real recorded opencode session
// The fixed reef map and Dijkstra move-range over terrain costs.
import { COLS, ROWS } from './config.js';
import { TERRAIN } from './data.js';

// 12x8 grid. reef = open, k = kelp, d = deep, t = tidepool.
const MAP_ROWS = [
  'ttddddkkrkdd',
  'tdrkrkkrkrrd',
  'drrrkrrrkkrd',
  'rrrkrrrkrrrr',
  'rkrrtrrkrkkr',
  'drrrkrrrrrkd',
  'tdkrkrrkrkdd',
  'dddkrrrkrddd',
];

export function terrainAt(x, y) {
  const c = MAP_ROWS[y][x];
  if (c === 'k') return 'kelp';
  if (c === 'd') return 'deep';
  if (c === 't') return 'tide';
  return 'reef';
}

export function inBounds(x, y) { return x >= 0 && y >= 0 && x < COLS && y < ROWS; }

export const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];

// Dijkstra over move costs; blocked tiles hold units of any other side (a unit of the
// mover's own side also blocks, but the final destination may not be occupied).
export function reachable(units, mover) {
  const occupied = new Set(units.filter(u => u.alive && u !== mover).map(u => u.x + ',' + u.y));
  const best = new Map();
  best.set(mover.x + ',' + mover.y, 0);
  const frontier = [{ x: mover.x, y: mover.y, c: 0 }];
  while (frontier.length) {
    frontier.sort((a, b) => a.c - b.c);
    const cur = frontier.shift();
    const key = cur.x + ',' + cur.y;
    if ((best.get(key) ?? Infinity) < cur.c) continue;
    for (const [dx, dy] of DIRS) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (!inBounds(nx, ny)) continue;
      const nk = nx + ',' + ny;
      const cost = cur.c + TERRAIN[terrainAt(nx, ny)].moveCost;
      if (cost > mover.move) continue;
      if (occupied.has(nk)) continue;
      if (cost < (best.get(nk) ?? Infinity)) { best.set(nk, cost); frontier.push({ x: nx, y: ny, c: cost }); }
    }
  }
  return best; // key -> cost
}

export function attackTiles(units, actor) {
  const ab = actor.abilityData;
  const out = [];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const d = Math.abs(x - actor.x) + Math.abs(y - actor.y);
    if (d >= 1 && d <= ab.range) out.push({ x, y, dist: d });
  }
  return out;
}

export function unitAt(units, x, y) {
  return units.find(u => u.alive && u.x === x && u.y === y) || null;
}

export function chebyshev(a, b) { return Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)); }
