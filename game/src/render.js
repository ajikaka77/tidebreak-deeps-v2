// Tidebreak Deeps v2 - rebuilt with a real recorded opencode session
// Canvas renderer: board, terrain, units, overlays, panels (forecast, legend, log, turn order).
import { COLS, ROWS, TILE, BOARD_X, BOARD_Y, W, H, COLORS } from './config.js';
import { terrainAt, unitAt } from './map.js';
import { TERRAIN } from './data.js';
import { terrainDef } from './rules.js';

export function render(ctx, g) {
  ctx.fillStyle = COLORS.bg; ctx.fillRect(0, 0, W, H);
  drawBoard(ctx, g);
  drawOverlays(ctx, g);
  drawUnits(ctx, g);
  drawTopBar(ctx, g);
  drawSidePanels(ctx, g);
  drawLog(ctx, g);
  if (g.phase === 'victory' || g.phase === 'defeat') drawOutcome(ctx, g);
  if (g.phase === 'title') drawTitle(ctx);
}

function tileXY(x, y) { return [BOARD_X + x * TILE, BOARD_Y + y * TILE]; }

function drawBoard(ctx, g) {
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const t = terrainAt(x, y);
    const [px, py] = tileXY(x, y);
    ctx.fillStyle = COLORS[t] || COLORS.reefA;
    ctx.fillRect(px, py, TILE - 2, TILE - 2);
    // subtle texture per terrain
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    if (t === 'kelp') for (let i = 0; i < 3; i++) ctx.fillRect(px + 10 + i * 22, py + 14, 4, TILE - 30);
    if (t === 'deep') { ctx.fillRect(px + 8, py + TILE - 18, TILE - 24, 4); ctx.fillRect(px + 20, py + TILE - 34, TILE - 40, 4); }
    if (t === 'tide') { ctx.beginPath(); ctx.arc(px + TILE / 2, py + TILE / 2, 16, 0, 7); ctx.strokeStyle = 'rgba(210,255,255,0.5)'; ctx.stroke(); }
    if (t === 'reef' && (x + y) % 2 === 0) ctx.fillRect(px, py, TILE - 2, TILE - 2);
  }
  if (g.hoverTile && g.phase === 'player') {
    const [px, py] = tileXY(g.hoverTile.x, g.hoverTile.y);
    ctx.strokeStyle = COLORS.hover; ctx.lineWidth = 3;
    ctx.strokeRect(px, py, TILE - 2, TILE - 2);
  }
}

function drawOverlays(ctx, g) {
  if (g.phase !== 'player') return;
  // move range: thin edge squares so the board stays readable
  for (const [key, cost] of g.moveRange) {
    const [x, y] = key.split(',').map(Number);
    if (x === g.actor.x && y === g.actor.y) continue;
    if (unitAt(g.units, x, y)) continue;
    const [px, py] = tileXY(x, y);
    ctx.fillStyle = COLORS.moveTile; ctx.fillRect(px + 3, py + 3, TILE - 8, TILE - 8);
    ctx.strokeStyle = COLORS.moveEdge; ctx.lineWidth = 2; ctx.strokeRect(px + 3, py + 3, TILE - 8, TILE - 8);
    if (g.showCosts) {
      ctx.fillStyle = COLORS.text; ctx.font = '12px monospace'; ctx.textAlign = 'right';
      ctx.fillText(String(cost), px + TILE - 8, py + 16); ctx.textAlign = 'left';
    }
  }
  // attack range (red edges)
  if (g.actor.abilityData) {
    for (const t of g.attackList) {
      const [px, py] = tileXY(t.x, t.y);
      ctx.strokeStyle = COLORS.attackEdge; ctx.lineWidth = 2;
      ctx.strokeRect(px + 8, py + 8, TILE - 18, TILE - 18);
    }
  }
  // planned path preview
  if (g.pathPreview && g.pathPreview.length > 1) {
    ctx.strokeStyle = COLORS.path; ctx.lineWidth = 3; ctx.beginPath();
    g.pathPreview.forEach((p, i) => {
      const [px, py] = tileXY(p[0], p[1]);
      const cx = px + TILE / 2 - 1, cy = py + TILE / 2 - 1;
      i === 0 ? ctx.moveTo(cx, cy) : ctx.lineTo(cx, cy);
    });
    ctx.stroke();
  }
}

function drawUnits(ctx, g) {
  for (const u of g.units) {
    if (!u.alive) continue;
    const [px, py] = tileXY(u.x, u.y);
    const cx = px + TILE / 2 - 1, cy = py + TILE / 2 - 1;
    // intent marker for enemies
    if (u.side === 1 && g.intentOf) {
      const it = g.intentOf(u);
      if (it) {
        ctx.fillStyle = COLORS.enemy; ctx.font = 'bold 11px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('!' + (it.target ? '→' + it.target.glyph : '→?'), cx, py + 14);
      }
    }
    // body silhouette by shape
    const fill = u.side === 0 ? COLORS.playerFill : COLORS.enemyFill;
    const edge = u.side === 0 ? COLORS.player : COLORS.enemy;
    ctx.fillStyle = fill; ctx.strokeStyle = edge; ctx.lineWidth = 3;
    ctx.beginPath();
    if (u.shape === 'shield') { ctx.moveTo(cx, cy - 26); ctx.lineTo(cx + 22, cy - 14); ctx.lineTo(cx + 22, cy + 12); ctx.lineTo(cx, cy + 27); ctx.lineTo(cx - 22, cy + 12); ctx.lineTo(cx - 22, cy - 14); ctx.closePath(); }
    else if (u.shape === 'hood') { ctx.moveTo(cx, cy - 27); ctx.quadraticCurveTo(cx + 20, cy - 20, cx + 18, cy + 24); ctx.lineTo(cx - 18, cy + 24); ctx.quadraticCurveTo(cx - 20, cy - 20, cx, cy - 27); }
    else if (u.shape === 'blade') { ctx.moveTo(cx, cy - 28); ctx.lineTo(cx + 10, cy - 6); ctx.lineTo(cx + 4, cy + 26); ctx.lineTo(cx - 12, cy + 18); ctx.lineTo(cx - 8, cy - 4); ctx.closePath(); }
    else if (u.shape === 'claw') { ctx.moveTo(cx - 20, cy + 22); ctx.lineTo(cx - 8, cy - 24); ctx.lineTo(cx, cy - 6); ctx.lineTo(cx + 8, cy - 24); ctx.lineTo(cx + 20, cy + 22); ctx.closePath(); }
    else if (u.shape === 'spike') { ctx.moveTo(cx, cy - 28); ctx.lineTo(cx + 16, cy + 22); ctx.lineTo(cx - 16, cy + 22); ctx.closePath(); }
    else { ctx.moveTo(cx, cy - 26); ctx.quadraticCurveTo(cx + 24, cy, cx, cy + 26); ctx.quadraticCurveTo(cx - 24, cy, cx, cy - 26); }
    ctx.fill(); ctx.stroke();
    // glyph
    ctx.fillStyle = COLORS.text; ctx.font = 'bold 18px monospace'; ctx.textAlign = 'center';
    ctx.fillText(u.glyph, cx, cy + 6);
    // facing tick
    const fd = [[0, -1], [1, 0], [0, 1], [-1, 0]][u.facing];
    ctx.strokeStyle = COLORS.accent; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx + fd[0] * 20, cy + fd[1] * 20); ctx.lineTo(cx + fd[0] * 30, cy + fd[1] * 30); ctx.stroke();
    // hp bar
    const ratio = u.hp / u.maxHp;
    ctx.fillStyle = '#050a12'; ctx.fillRect(cx - 26, py + TILE - 20, 52, 10);
    ctx.fillStyle = ratio > 0.55 ? COLORS.hpGood : ratio > 0.28 ? COLORS.hpMid : COLORS.hpBad;
    ctx.fillRect(cx - 25, py + TILE - 19, Math.max(1, 50 * ratio), 8);
    ctx.fillStyle = COLORS.text; ctx.font = '11px monospace';
    ctx.fillText(`${u.hp}/${u.maxHp}`, cx, py + TILE - 3);
  }
  // active actor ring
  if (g.actor && g.actor.alive) {
    const [px, py] = tileXY(g.actor.x, g.actor.y);
    ctx.strokeStyle = COLORS.accent; ctx.lineWidth = 4;
    ctx.strokeRect(px - 1, py - 1, TILE + 1, TILE + 1);
  }
}

function drawTopBar(ctx, g) {
  ctx.fillStyle = COLORS.panel; ctx.fillRect(0, 0, W, 118);
  ctx.strokeStyle = COLORS.panelEdge; ctx.lineWidth = 2; ctx.strokeRect(0, 0, W, 118);
  ctx.fillStyle = COLORS.accent; ctx.font = 'bold 22px monospace'; ctx.textAlign = 'left';
  ctx.fillText('TIDEBREAK DEEPS', 16, 30);
  ctx.fillStyle = COLORS.dim; ctx.font = '13px monospace';
  ctx.fillText(`Round ${g.round} · phase: ${g.phase} · ${g.actor ? g.actor.name : ''} (init ${g.actor ? g.actor.initiative : ''})`, 16, 52);
  ctx.fillText('mouse: move/aim · click: confirm · Z/Enter: confirm · X: wait/end move · Tab: next unit · H: help', 16, 72);
  // turn order ribbon
  ctx.fillStyle = COLORS.text; ctx.font = '13px monospace'; ctx.fillText('TURN ORDER', 16, 96);
  g.order.slice(0, 10).forEach((u, i) => {
    const bx = 130 + i * 66;
    ctx.fillStyle = i === 0 ? COLORS.accent : COLORS.panel;
    ctx.strokeStyle = u.side === 0 ? COLORS.player : COLORS.enemy;
    ctx.lineWidth = 2; ctx.fillRect(bx, 82, 60, 26); ctx.strokeRect(bx, 82, 60, 26);
    ctx.fillStyle = COLORS.text; ctx.font = '12px monospace';
    ctx.fillText(`${u.glyph} ${u.initiative}`, bx + 6, 100);
  });
  // tide counter / objective
  ctx.fillStyle = COLORS.dim; ctx.font = '13px monospace'; ctx.textAlign = 'right';
  ctx.fillText('OBJECTIVE: rout the Voidspawn', W - 16, 30);
  const pl = g.units.filter(u => u.alive && u.side === 0).length;
  const en = g.units.filter(u => u.alive && u.side === 1).length;
  ctx.fillText(`Wardens ${pl} · Voidspawn ${en}`, W - 16, 52);
  ctx.textAlign = 'left';
}

function drawSidePanels(ctx, g) {
  const x0 = BOARD_X + COLS * TILE + 12;
  const w = W - x0 - 8;
  // actor + ability card
  ctx.fillStyle = COLORS.panel; ctx.fillRect(x0, BOARD_Y, w, 210);
  ctx.strokeStyle = COLORS.panelEdge; ctx.strokeRect(x0, BOARD_Y, w, 210);
  ctx.fillStyle = COLORS.text; ctx.font = 'bold 16px monospace';
  ctx.fillText(g.actor ? g.actor.name : '—', x0 + 12, BOARD_Y + 26);
  ctx.fillStyle = COLORS.dim; ctx.font = '12px monospace';
  if (g.actor) {
    const ab = g.actor.abilityData;
    ctx.fillText(`HP ${g.actor.hp}/${g.actor.maxHp} · MOVE ${g.actor.move} · ${g.actor.movedLastTurn ? 'moved' : 'ready'}`, x0 + 12, BOARD_Y + 48);
    ctx.fillStyle = COLORS.accent; ctx.font = 'bold 14px monospace';
    ctx.fillText(ab.name + ` (range ${ab.range})`, x0 + 12, BOARD_Y + 76);
    wrapText(ctx, ab.text, x0 + 12, BOARD_Y + 96, w - 24, 15, COLORS.dim, '12px monospace');
  }
  // terrain legend
  const ly = BOARD_Y + 220;
  ctx.fillStyle = COLORS.panel; ctx.fillRect(x0, ly, w, 128);
  ctx.strokeStyle = COLORS.panelEdge; ctx.strokeRect(x0, ly, w, 128);
  ctx.fillStyle = COLORS.text; ctx.font = 'bold 13px monospace';
  ctx.fillText('TERRAIN', x0 + 12, ly + 20);
  let yy = ly + 38;
  for (const k of ['reef', 'kelp', 'deep', 'tide']) {
    const t = TERRAIN[k];
    ctx.fillStyle = COLORS[k]; ctx.fillRect(x0 + 12, yy - 10, 14, 14);
    ctx.fillStyle = COLORS.dim; ctx.font = '11px monospace';
    ctx.fillText(`${t.name}: ${t.note}`, x0 + 32, yy + 2);
    yy += 22;
  }
}

function drawLog(ctx, g) {
  const y0 = BOARD_Y + 356;
  const x0 = BOARD_X + COLS * TILE + 12;
  const w = W - x0 - 8;
  ctx.fillStyle = COLORS.panel; ctx.fillRect(x0, y0, w, H - y0 - 10);
  ctx.strokeStyle = COLORS.panelEdge; ctx.strokeRect(x0, y0, w, H - y0 - 10);
  ctx.fillStyle = COLORS.text; ctx.font = 'bold 13px monospace';
  ctx.fillText('BATTLE LOG', x0 + 12, y0 + 20);
  ctx.font = '11px monospace'; ctx.fillStyle = COLORS.dim;
  g.log.slice(-14).forEach((line, i) => ctx.fillText(line.slice(0, 46), x0 + 12, y0 + 40 + i * 15));
}

function drawForecastPanel(ctx, g) {
  if (!g.forecast) return;
  const f = g.forecast;
  const px = BOARD_X + 8, py = H - 130;
  ctx.fillStyle = 'rgba(8,14,24,0.92)'; ctx.fillRect(px, py, 520, 118);
  ctx.strokeStyle = COLORS.accent; ctx.lineWidth = 2; ctx.strokeRect(px, py, 520, 118);
  ctx.fillStyle = COLORS.accent; ctx.font = 'bold 14px monospace';
  ctx.fillText('FORECAST', px + 12, py + 22);
  ctx.fillStyle = COLORS.text; ctx.font = '13px monospace';
  if (f.ability.heal) {
    ctx.fillText(`${f.target.name} +${f.heal} HP`, px + 110, py + 22);
  } else {
    ctx.fillText(`${f.ability.name} → ${f.target.name}`, px + 110, py + 22);
    ctx.fillText(`damage ${f.dmg}${f.bonus ? ` (incl +${f.bonus}: ${f.bonusWhy})` : ''}`, px + 12, py + 48);
    ctx.fillText(`hit ${Math.round(f.ability.hits * 100)}%  ·  miss ${Math.round(f.miss * 100)}% — a miss wastes the action`, px + 12, py + 70);
    if (f.knock) ctx.fillText('knockback if the target survives', px + 12, py + 92);
  }
}

export function renderExtras(ctx, g) { drawForecastPanel(ctx, g); }

function wrapText(ctx, text, x, y, maxW, lh, color, font) {
  ctx.fillStyle = color; ctx.font = font;
  const words = text.split(' ');
  let line = '', yy = y;
  for (const w of words) {
    if (ctx.measureText(line + w).width > maxW) { ctx.fillText(line, x, yy); line = w + ' '; yy += lh; }
    else line += w + ' ';
  }
  ctx.fillText(line, x, yy);
}

function drawOutcome(ctx, g) {
  ctx.fillStyle = 'rgba(4,8,16,0.82)'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = g.phase === 'victory' ? COLORS.hpGood : COLORS.enemy;
  ctx.font = 'bold 54px monospace'; ctx.textAlign = 'center';
  ctx.fillText(g.phase === 'victory' ? 'VICTORY' : 'DEFEAT', W / 2, 220);
  ctx.fillStyle = COLORS.text; ctx.font = '18px monospace';
  ctx.fillText(`rounds fought: ${g.round} · units left: ${g.units.filter(u => u.alive).length}`, W / 2, 270);
  ctx.fillText('press R to fight the tide again', W / 2, 310);
  ctx.textAlign = 'left';
}

function drawTitle(ctx) {
  ctx.fillStyle = 'rgba(4,8,16,0.85)'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = COLORS.accent; ctx.font = 'bold 58px monospace'; ctx.textAlign = 'center';
  ctx.fillText('TIDEBREAK DEEPS', W / 2, 240);
  ctx.fillStyle = COLORS.text; ctx.font = '17px monospace';
  ctx.fillText('A turn-based tactics skirmish on the drowned reef.', W / 2, 300);
  ctx.fillText('Wardens vs the Voidspawn — rout them all.', W / 2, 330);
  ctx.fillText('Press Enter or click to begin.', W / 2, 380);
  ctx.textAlign = 'left';
}
