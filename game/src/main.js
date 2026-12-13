// Tidebreak Deeps v2 - rebuilt with a real recorded opencode session
// Game loop and state machine: title → player turns → enemy turns → outcome.
import { W, H, COLORS } from './config.js';
import { COLS, ROWS } from './config.js';
import { UNIT_TYPES, ABILITIES, newUnit } from './data.js';
import { terrainAt, reachable, unitAt, inBounds, DIRS } from './map.js';
import { forecast, applyForecast, buildOrder, checkEnd } from './rules.js';
import { planEnemyTurn } from './ai.js';
import { render, renderExtras } from './render.js';
import { blip, chord } from './audio.js';
import { makeRng } from './rng.js';
import { shotScene } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = W; canvas.height = H;
const ctx = canvas.getContext('2d');

const START_UNITS = [
  ['warden', 4, 3], ['chanter', 3, 2], ['shade', 5, 4], ['warden2', 0, 0],
  ['crawler', 8, 1], ['crawler', 10, 5], ['sniper', 11, 2], ['wraith', 7, 6], ['leech', 9, 3],
];

export function newGame(rngSeed = 20261213) {
  const g = {
    rng: makeRng(rngSeed),
    units: [], round: 1, order: [], turnIdx: 0,
    phase: 'title', // title | player | animating | enemy | victory | defeat
    actor: null, hoverTile: null, moveRange: new Map(), attackList: [],
    pathPreview: null, forecast: null, log: ['The tide breaks on the reef. Wardens, hold the line - grave leeches stir below.'],
    shotMode: new URLSearchParams(location.search).get('shot'),
  };
  let id = 1;
  for (const [type, x, y] of START_UNITS) {
    const tid = type === 'warden2' ? 'warden' : type;
    g.units.push(newUnit(tid, x, y, id++));
  }
  return g;
}

let g = newGame();

function log(line) { g.log.push(line); if (g.log.length > 60) g.log.shift(); }
g.log2 = log; // exposed for shots

export function beginTurn() {
  g.order = buildOrder(g.units);
  if (g.turnIdx >= g.order.length) { g.turnIdx = 0; g.round++; for (const u of g.units) { u.movedLastTurn = false; u.wet = false; } }
  const u = g.order[g.turnIdx];
  if (!u || !u.alive) { g.turnIdx++; return beginTurn(); }
  g.actor = u;
  for (const o of g.units) if (o.alive && terrainAt(o.x, o.y) === 'tide') { const heal = Math.min(2, o.maxHp - o.hp); if (heal > 0 && o !== u) { o.hp += heal; log(`${o.name} drinks the tidepool: +${heal} HP.`); } }
  if (u.side === 0) {
    g.phase = 'player';
    g.moveRange = reachable(g.units, u);
    g.attackList = []; g.forecast = null; g.pathPreview = null;
    log(`▸ ${u.name}'s turn (move then act).`);
  } else {
    g.phase = 'enemy';
    runEnemy();
  }
}

function runEnemy() {
  const actions = planEnemyTurn(g.units, g.actor, g.rng);
  const doStep = (i) => {
    if (i >= actions.length) return endTurn();
    const a = actions[i];
    if (a.type === 'move') {
      g.actor.x = a.x; g.actor.y = a.y; g.actor.movedLastTurn = true;
      blip(180);
      setTimeout(() => doStep(i + 1), 160);
    } else {
      const target = g.units.find(u => u.id === a.targetId);
      resolveAttack(g.actor, target);
      setTimeout(() => doStep(i + 1), 260);
    }
  };
  doStep(0);
}

function resolveAttack(attacker, target) {
  if (!target || !target.alive) return;
  const ab = attacker.abilityData;
  const f = forecast(g.units, attacker, ab, target);
  const res = applyForecast(g.rng, f);
  if (!res.hit) {
    log(`${attacker.name}'s ${ab.name} misses ${target.name} — the shot slips past (rolled ${(100 - Math.round(ab.hits * 100))}% miss chance).`);
    blip(120);
  } else if (f.ability.heal) {
    target.hp = Math.min(target.maxHp, target.hp + res.heal);
    log(`${attacker.name}'s ${ab.name} restores ${res.heal} HP to ${target.name}.`);
    chord(440);
  } else {
    target.hp -= res.dmg;
    if (ab.id === 'arc') target.wet = true;
    if (ab.id === 'drain') {
      const leech = Math.min(Math.floor(res.dmg / 2), attacker.maxHp - attacker.hp);
      if (leech > 0) { attacker.hp += leech; log(`${attacker.name} drains ${target.name}: +${leech} HP.`); }
    }
    log(`${attacker.name}'s ${ab.name} hits ${target.name} for ${res.dmg} damage${f.bonus ? ` (+${f.bonus} ${f.bonusWhy})` : ''}.`);
    if (res.knock) {
      const dx = Math.sign(target.x - attacker.x), dy = Math.sign(target.y - attacker.y);
      const nx = target.x + dx, ny = target.y + dy;
      if (inBounds(nx, ny) && !unitAt(g.units, nx, ny)) { target.x = nx; target.y = ny; log(`${target.name} is knocked back.`); }
    }
    if (target.hp <= 0) {
      target.alive = false; log(`${target.name} sinks beneath the waves.`);
      chord(150);
    }
    blip(300);
  }
}

function endTurn() {
  const ended = checkEnd(g.units, log);
  if (ended) { g.phase = ended; return; }
  g.turnIdx++;
  beginTurn();
}

// Player input -------------------------------------------------------------
function confirmMove(x, y) {
  const key = x + ',' + y;
  if (!g.moveRange.has(key) || unitAt(g.units, x, y)) return false;
  g.actor.x = x; g.actor.y = y;
  g.actor.movedLastTurn = true;
  const t = terrainAt(x, y);
  log(`${g.actor.name} swims to ${t} (${x},${y}).`);
  g.moveRange = new Map(); g.pathPreview = null;
  blip(240);
  return true;
}

function tryAttack(x, y) {
  const target = unitAt(g.units, x, y);
  if (!target || target.side === g.actor.side) return false;
  const ab = g.actor.abilityData;
  const d = Math.abs(x - g.actor.x) + Math.abs(y - g.actor.y);
  if (d < 1 || d > ab.range) return false;
  const f = forecast(g.units, g.actor, ab, target);
  g.phase = 'animating';
  setTimeout(() => {
    resolveAttack(g.actor, target);
    g.phase = 'player'; endTurn();
  }, 350);
  return true;
}

canvas.addEventListener('mousemove', (e) => {
  const r = canvas.getBoundingClientRect();
  const mx = (e.clientX - r.left) * (W / r.width), my = (e.clientY - r.top) * (H / r.height);
  const x = Math.floor((mx - 8) / 72), y = Math.floor((my - 122) / 72);
  g.hoverTile = inBounds(x, y) ? { x, y } : null;
  if (g.phase === 'player' && g.hoverTile) {
    const t = unitAt(g.units, x, y);
    if (t && t.side === 1) {
      const d = Math.abs(x - g.actor.x) + Math.abs(y - g.actor.y);
      g.forecast = (d <= g.actor.abilityData.range && d >= 1) ? forecast(g.units, g.actor, g.actor.abilityData, t) : null;
    } else if (g.moveRange.has(x + ',' + y)) {
      g.pathPreview = [[g.actor.x, g.actor.y], [x, y]];
    } else { g.forecast = null; g.pathPreview = null; }
  }
});

canvas.addEventListener('click', () => {
  if (g.phase === 'title') { g.phase = 'player'; g.turnIdx = 0; beginTurn(); return; }
  if (g.phase !== 'player' || !g.hoverTile) return;
  const { x, y } = g.hoverTile;
  if (!tryAttack(x, y) && !confirmMove(x, y)) { g.forecast = null; }
  else g.forecast = null;
});

window.addEventListener('keydown', (e) => {
  if (g.phase === 'title' && e.key === 'Enter') { g.phase = 'player'; g.turnIdx = 0; beginTurn(); return; }
  if ((g.phase === 'victory' || g.phase === 'defeat') && e.key.toLowerCase() === 'r') {
    g = newGame(); g.phase = 'player'; g.turnIdx = 0; beginTurn(); return;
  }
  if (g.phase !== 'player') return;
  const cur = g.hoverTile || { x: g.actor.x, y: g.actor.y };
  const step = { ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0] }[e.key];
  if (step) {
    const nx = cur.x + step[0], ny = cur.y + step[1];
    g.hoverTile = inBounds(nx, ny) ? { x: nx, y: ny } : cur;
    e.preventDefault();
  } else if (e.key === 'Tab') {
    const mine = g.units.filter(u => u.alive && u.side === 0 && !u.movedLastTurn);
    if (mine.length) {
      const i = mine.indexOf(g.actor);
      const next = mine[(i + 1) % mine.length];
      g.turnIdx = g.order.indexOf(next);
      beginTurn(); g.turnIdx = g.order.indexOf(g.actor);
    }
    e.preventDefault();
  } else if (e.key === 'x' || e.key === 'X') {
    log(`${g.actor.name} waits, holding the line.`);
    endTurn();
  } else if ((e.key === 'z' || e.key === 'Enter') && g.hoverTile) {
    if (!tryAttack(g.hoverTile.x, g.hoverTile.y)) confirmMove(g.hoverTile.x, g.hoverTile.y);
  }
});

// Enemy intent for display: what this unit plans to do on its upcoming turn.
function intentOf(u) {
  if (u.side !== 1 || g.phase === 'enemy') return null;
  const plan = planEnemyTurn(g.units, u, g.rng);
  if (!plan.length) return null;
  const atk = plan.find(a => a.type === 'attack');
  const target = atk ? g.units.find(x => x.id === atk.targetId) : null;
  return { target: target || null };
}

// Scripted screenshot scenes ----------------------------------------------
function frame() {
  render(ctx, g);
  renderExtras(ctx, g);
  requestAnimationFrame(frame);
}

if (g.shotMode) {
  g.intentOf = intentOf;
  shotScene(g, { beginTurn, log, forecast, reachable, unitAt, intentOf });
} else {
  g.phase = 'title';
}
frame();
