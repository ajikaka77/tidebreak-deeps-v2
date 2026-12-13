// Tidebreak Deeps v2 - rebuilt with a real recorded opencode session
// Shared constants: board geometry, colours, timing.
export const COLS = 12;
export const ROWS = 8;
export const TILE = 72;            // px: 12 cols x 8 rows fits 720px height with top bar
export const BOARD_X = 8;
export const BOARD_Y = 122;
export const W = 1280;
export const H = 720;

export const COLORS = {
  bg: '#0b1220',
  panel: '#101a2c',
  panelEdge: '#24405e',
  text: '#dce8f6',
  dim: '#8ea6c0',
  player: '#3fc3ff',
  playerFill: '#155a86',
  enemy: '#ff5a7a',
  enemyFill: '#7a1f38',
  reefA: '#123047', reefB: '#0f2a3f',
  kelp: '#1c5236',
  deep: '#0a1e30',
  tide: '#1a6f8a',
  moveTile: 'rgba(63,195,255,0.16)',
  moveEdge: 'rgba(63,195,255,0.85)',
  attackTile: 'rgba(255,90,122,0.18)',
  attackEdge: 'rgba(255,90,122,0.9)',
  path: 'rgba(255,225,120,0.95)',
  hover: 'rgba(255,225,120,0.9)',
  hpGood: '#59e07f', hpMid: '#e0c959', hpBad: '#e05959',
  accent: '#ffd15c',
};

export const TURN_TIME_ANIM = 260; // ms per step of an animation
