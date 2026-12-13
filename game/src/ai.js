// Tidebreak Deeps v2 - rebuilt with a real recorded opencode session
// Enemy AI: each voidspawn unit picks a move and action by scoring positions.
import { reachable, attackTiles, unitAt, terrainAt, inBounds, DIRS } from './map.js';
import { forecast, terrainDef } from './rules.js';

// Returns an action list [{type:'move',x,y},{type:'attack',targetId}] for one enemy unit.
export function planEnemyTurn(units, enemy, rng) {
  const reach = reachable(units, enemy);
  const foes = units.filter(u => u.alive && u.side === 0);
  if (!foes.length) return [];
  const ab = enemy.abilityData;
  let best = null, bestScore = -Infinity;

  for (const [key, cost] of reach) {
    const [mx, my] = key.split(',').map(Number);
    if (unitAt(units, mx, my)) continue; // occupied: only stand still allowed
    const acted = { ...enemy, x: mx, y: my };
    // Score this standing tile as a defensive spot too.
    const spotScore = positionScore(acted, units) - cost * 0.4;
    const atkTiles = attackTiles(units, acted);
    for (const t of atkTiles) {
      const target = unitAt(units, t.x, t.y);
      if (!target || target.side !== 0) continue;
      const f = forecast(units, acted, ab, target);
      const score = spotScore + f.dmg * 2.2 + (target.hp <= f.dmg ? 6 : 0) + (8 - t.dist) * 0.3;
      if (score > bestScore) best = { from: [enemy.x, enemy.y], to: [mx, my], targetId: target.id, forecast: f, score };
    }
    // Also consider repositioning without attacking if no shot is reachable.
    if (spotScore > bestScore) best = { from: [enemy.x, enemy.y], to: [mx, my], targetId: null, score: spotScore };
  }
  if (!best) return [];
  const actions = [];
  if (best.to[0] !== enemy.x || best.to[1] !== enemy.y) actions.push({ type: 'move', x: best.to[0], y: best.to[1] });
  if (best.targetId != null) actions.push({ type: 'attack', targetId: best.targetId });
  return actions;
}

function positionScore(u, units) {
  const foes = units.filter(x => x.alive && x.side !== u.side).length ? 1 : 0;
  const tt = terrainAt(u.x, u.y);
  let s = terrainDef(u) || 0;
  if (tt === 'kelp') s += 1.5;
  if (tt === 'deep') s -= 1;
  // distance to nearest foe: closer is better for melee, mid for ranged
  const ab = u.abilityData;
  let near = 99;
  for (const f of units.filter(x => x.alive && x.side !== u.side)) {
    const d = Math.abs(f.x - u.x) + Math.abs(f.y - u.y);
    const want = ab.range >= 3 ? 3 : 1;
    near = Math.min(near, Math.abs(d - want));
  }
  s -= near * 0.8;
  return s + foes * 0;
}
