// Tidebreak Deeps v2 - rebuilt with a real recorded opencode session
// Combat math, forecasts, turn order and win/lose conditions.
import { TERRAIN } from './data.js';
import { terrainAt, DIRS } from './map.js';

export function terrainDef(u) { return TERRAIN[terrainAt(u.x, u.y)].def; }

// Damage forecast between an attacker with an ability and a target.
export function forecast(units, attacker, ability, target) {
  const f = {
    ability, target, dmg: 0, heal: 0, hit: ability.hits, bonus: 0, knock: false, backstab: 0, miss: 0,
  };
  if (ability.heal) {
    f.heal = Math.min(ability.heal, target.maxHp - target.hp);
    return f;
  }
  let dmg = ability.power;
  const tt = terrainAt(target.x, target.y);
  const at = terrainAt(attacker.x, attacker.y);
  const wet = tt === 'deep' || tt === 'tide' || target.wet;
  if (ability.id === 'arc' && wet) { bonus(f, 4, 'WET target'); }
  if (ability.id === 'stab') {
    const behind = (attacker.x === target.x && attacker.y === target.y + (target.facing === 2 ? 1 : -1)) ||
      (attacker.y === target.y && attacker.x === target.x + (target.facing === 1 ? 1 : -1));
    if (behind && !target.movedLastTurn) bonus(f, 8, 'backstab, target braced the wrong way');
  }
  const def = terrainDef(target);
  dmg += def * 2; // favourable terrain defends (+), deep ground exposes (-)
  f.dmg = Math.max(1, dmg);
  f.miss = 1 - ability.hits;
  f.knock = ability.id === 'slam' && f.dmg < target.hp;
  return f;
}
function bonus(f, n, why) { f.bonus += n; f.bonusWhy = why; }

export function applyForecast(rng, f) {
  const roll = rng();
  const res = { hit: roll < f.ability.hits, dmg: 0, heal: 0, knock: false };
  if (f.ability.heal) { res.heal = f.heal; return res; }
  if (!res.hit) return res;
  res.dmg = f.dmg;
  if (f.knock) res.knock = true;
  return res;
}

// Turn order: every living unit sorts by initiative; a round walks that order once.
export function buildOrder(units) {
  return units.filter(u => u.alive).sort((a, b) => b.initiative - a.initiative || a.id - b.id);
}

export function checkEnd(units, log) {
  const p = units.some(u => u.alive && u.side === 0);
  const e = units.some(u => u.alive && u.side === 1);
  if (!e) { log('VICTORY — the voidspawn rout. The reef holds.'); return 'victory'; }
  if (!p) { log('DEFEAT — every warden has fallen to the deep.'); return 'defeat'; }
  return null;
}
