// Tidebreak Deeps v2 - rebuilt with a real recorded opencode session
// Scripted screenshot scenes (?shot=name): deterministic mid-battle states, real renders.
import { forecast as mkForecast } from './rules.js';
import { terrainAt } from './map.js';

// Scenes use the real game state and only set up a good-looking moment.
export function shotScene(g, helpers) {
  g.phase = 'player';
  g.turnIdx = 0;
  helpers.beginTurn();
  const name = g.shotMode;

  if (name === 'battle' || name === 'cover') {
    // Warden's turn mid-battle: forecast open, path preview on.
    const warden = g.units.find(u => u.type === 'warden' && u.side === 0 && u.alive);
    if (warden) {
      g.turnIdx = g.order.indexOf(warden);
      helpers.beginTurn();
      const foe = g.units.find(u => u.side === 1 && u.alive);
      if (foe) { // place the foe within melee reach so the FORECAST panel shows a real read
        const fx = Math.min(11, warden.x + 1);
        if (!g.units.some(u => u.alive && u !== foe && u.x === fx && u.y === warden.y)) { foe.x = fx; foe.y = warden.y; }
        g.forecast = mkForecast(g.units, warden, warden.abilityData, foe);
        g.hoverTile = { x: foe.x, y: foe.y };
      }
    }
  } else if (name === 'forecast') {
    const chanter = g.units.find(u => u.type === 'chanter' && u.alive);
    if (chanter) {
      g.turnIdx = g.order.indexOf(chanter);
      helpers.beginTurn();
      const foe = g.units.find(u => u.side === 1 && u.alive);
      if (foe) { // a WET target standing in the Deep shows the +4 bonus line in the forecast
        let fx = null, fy = null;
        for (let y = 0; y < 8 && fx === null; y++) for (let x = 0; x < 12; x++) {
          const t = terrainAt(x, y);
          const d = Math.abs(x - chanter.x) + Math.abs(y - chanter.y);
          if ((t === 'deep' || t === 'tide') && d >= 1 && d <= 3 && !g.units.some(u => u.alive && u !== foe && u.x === x && u.y === y)) { fx = x; fy = y; break; }
        }
        if (fx === null) { fx = Math.min(11, chanter.x + 2); fy = chanter.y; }
        foe.x = fx; foe.y = fy;
        g.forecast = mkForecast(g.units, chanter, chanter.abilityData, foe);
        g.hoverTile = { x: foe.x, y: foe.y };
      }
    }
  } else if (name === 'terrain') {
    const shade = g.units.find(u => u.type === 'shade' && u.alive);
    if (shade) {
      g.turnIdx = g.order.indexOf(shade);
      helpers.beginTurn();
      g.showCosts = true;
    }
  } else if (name === 'victory') {
    for (const u of g.units) if (u.side === 1) u.alive = false;
    g.log.push('VICTORY — the voidspawn rout. The reef holds.');
    g.phase = 'victory';
    g.round = 6;
  }
  if (name === 'cover') g.showCosts = true;
}
