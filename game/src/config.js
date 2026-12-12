// Lumen Labyrinth tuning: one fixed 1280x720 stage, five garden depths.
export const STAGE = { width: 1280, height: 720 };
export const MAZE_BOX = { x: 28, y: 96, width: 884, height: 596 };
export const PANEL = { x: 932, y: 96, width: 320, height: 596 };
export const LEVELS = [
  { name: 'Dawn Hedge', cols: 17, rows: 13, shades: 1, loops: 5 },
  { name: 'Moss Court', cols: 19, rows: 13, shades: 2, loops: 6 },
  { name: 'Moonwell', cols: 21, rows: 15, shades: 2, loops: 8 },
  { name: 'Thorn Arcade', cols: 23, rows: 15, shades: 3, loops: 9 },
  { name: 'Star Vault', cols: 25, rows: 17, shades: 3, loops: 11 },
];
export const STAR_COUNT = 3;
export const REVEAL_RADIUS = 2;
export const PLAYER_SPEED = 5.2; // cells per second
export const SHADE_SPEED = 1.55;
export const HINT_SECONDS = 4;
export const HINT_COST = 150;
export const SHADE_PENALTY_SECONDS = 5;
export const PALETTE = {
  ink: '#eaf6ff', muted: '#9fc3cf', gold: '#ffc857', amber: '#ff9f43',
  teal: '#2ee6c8', violet: '#b388ff', panel: '#0d2433', panelEdge: '#2a5a6e',
};
export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const BEST_KEY = 'lumen-labyrinth.best';
