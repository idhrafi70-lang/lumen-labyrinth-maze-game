// Rendering: a moonlit stone garden at night. Explored corridors glow
// warm from the keeper's lantern, unexplored ones sleep under blue fog,
// and the right panel carries the filling map, the run's time and steps,
// the star-seed goal and every button.
import { STAGE, MAZE_BOX, PANEL, LEVELS, STAR_COUNT, PALETTE, FONT } from './config.js';
import { cellHash } from './random.js';

export const BUTTONS = [
  { id: 'hint', label: '✦ HINT  −150', x: PANEL.x + 18, y: 520, w: 136, h: 44 },
  { id: 'restart', label: '↻ RESTART', x: PANEL.x + 166, y: 520, w: 136, h: 44 },
  { id: 'sound', label: 'SOUND: ON', x: PANEL.x + 18, y: 576, w: 136, h: 44 },
  { id: 'newmaze', label: '✦ NEW MAZE', x: PANEL.x + 166, y: 576, w: 136, h: 44 },
];
export function levelButtonRect(i) { return { x: PANEL.x + 18 + i * 58, y: 452, w: 50, h: 40 }; }
export function cellSize(world) {
  return Math.min(MAZE_BOX.width / world.maze.cols, MAZE_BOX.height / world.maze.rows);
}
export function mazeOrigin(world) {
  const s = cellSize(world);
  return { x: MAZE_BOX.x + (MAZE_BOX.width - s * world.maze.cols) / 2, y: MAZE_BOX.y + (MAZE_BOX.height - s * world.maze.rows) / 2, s };
}
export function formatTime(seconds) {
  const m = Math.floor(seconds / 60), s = Math.floor(seconds % 60), t = Math.floor((seconds % 1) * 10);
  return `${m}:${String(s).padStart(2, '0')}.${t}`;
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function text(ctx, str, x, y, size, colour, align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = colour; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function drawBackdrop(ctx, now) {
  const sky = ctx.createLinearGradient(0, 0, 0, STAGE.height);
  sky.addColorStop(0, '#0a2233'); sky.addColorStop(0.55, '#071826'); sky.addColorStop(1, '#04101a');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, STAGE.width, STAGE.height);
  for (let i = 0; i < 90; i++) {
    const x = cellHash(i, 3) * STAGE.width, y = cellHash(i, 9) * 90;
    ctx.globalAlpha = 0.25 + 0.55 * Math.abs(Math.sin(now * 0.8 + i));
    ctx.fillStyle = '#cfeaff'; ctx.beginPath(); ctx.arc(x, y, cellHash(i, 5) * 1.6 + 0.6, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Moon
  const moon = ctx.createRadialGradient(1218, 44, 4, 1218, 44, 60);
  moon.addColorStop(0, 'rgba(255,244,200,0.9)'); moon.addColorStop(0.35, 'rgba(255,230,160,0.35)'); moon.addColorStop(1, 'rgba(255,230,160,0)');
  ctx.fillStyle = moon; ctx.beginPath(); ctx.arc(1218, 44, 60, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(1218, 44, 21, 0, 7); ctx.fill();
  ctx.fillStyle = '#0a2233'; ctx.beginPath(); ctx.arc(1228, 38, 18, 0, 7); ctx.fill();
}

function drawHeader(ctx, world) {
  text(ctx, '✦ LUMEN LABYRINTH', 30, 34, 34, PALETTE.gold, 'left', 900);
  text(ctx, `The Sunken Star Garden  ·  Level ${world.levelIndex + 1}: ${world.level.name}`, 32, 66, 16, PALETTE.muted, 'left', 600);
  const chips = [
    ['⏱ TIME', formatTime(world.elapsed)], ['👣 STEPS', String(world.steps)],
    ['★ SCORE', String(world.score)], ['▦ MAP', `${world.mapPercent}%`],
  ];
  chips.forEach(([label, value], i) => {
    const x = 520 + i * 158;
    ctx.fillStyle = 'rgba(13,36,51,0.92)'; roundRect(ctx, x, 14, 146, 58, 12); ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 1.5; ctx.stroke();
    text(ctx, label, x + 73, 30, 12, PALETTE.muted, 'center', 800);
    text(ctx, value, x + 73, 54, 24, PALETTE.ink, 'center', 900);
  });
}

function drawFloorAndWalls(ctx, world, now) {
  const { x: ox, y: oy, s } = mazeOrigin(world);
  const { cols, rows } = world.maze;
  ctx.fillStyle = '#0b2e2a'; roundRect(ctx, ox - 14, oy - 14, cols * s + 28, rows * s + 28, 18); ctx.fill();
  ctx.strokeStyle = '#1d5c50'; ctx.lineWidth = 3; ctx.stroke();
  for (const cell of world.maze.cells) {
    const x = ox + cell.x * s, y = oy + cell.y * s;
    const explored = world.revealed.has(cell);
    const onTrail = world.trail.has(cell);
    const checker = (cell.x + cell.y) % 2 === 0;
    ctx.fillStyle = onTrail ? (checker ? '#3d6b4f' : '#356147') : explored ? (checker ? '#24584c' : '#1f4f44') : (checker ? '#173a42' : '#14333c');
    ctx.fillRect(x, y, s + 0.5, s + 0.5);
    // Speckles, moss and tiny garden flowers, fixed per cell.
    const h1 = cellHash(cell.x, cell.y, 1), h2 = cellHash(cell.x, cell.y, 2), h3 = cellHash(cell.x, cell.y, 3);
    ctx.fillStyle = explored ? 'rgba(140,230,180,0.20)' : 'rgba(120,180,200,0.10)';
    ctx.beginPath(); ctx.arc(x + h1 * s, y + h2 * s, s * 0.07, 0, 7); ctx.fill();
    if (h3 > 0.82) {
      const fx = x + (0.25 + h1 * 0.5) * s, fy = y + (0.25 + h2 * 0.5) * s;
      ctx.fillStyle = explored ? '#ff8fab' : '#5d7d8c';
      for (let p = 0; p < 5; p++) { ctx.beginPath(); ctx.arc(fx + Math.cos(p * 1.257) * s * 0.07, fy + Math.sin(p * 1.257) * s * 0.07, s * 0.055, 0, 7); ctx.fill(); }
      ctx.fillStyle = '#ffe08a'; ctx.beginPath(); ctx.arc(fx, fy, s * 0.045, 0, 7); ctx.fill();
    }
    if (onTrail) { ctx.fillStyle = 'rgba(255,200,87,0.30)'; ctx.beginPath(); ctx.arc(x + s / 2, y + s / 2, s * 0.10, 0, 7); ctx.fill(); }
  }
  // Hint fireflies
  if (now < world.hintUntil && world.hintPath.length > 1) {
    ctx.strokeStyle = 'rgba(46,230,200,0.85)'; ctx.lineWidth = Math.max(3, s * 0.14); ctx.lineCap = 'round';
    ctx.setLineDash([1, s * 0.42]); ctx.beginPath();
    world.hintPath.forEach((c, i) => {
      const px = ox + (c.x + 0.5) * s, py = oy + (c.y + 0.5) * s;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.stroke(); ctx.setLineDash([]);
  }
  // Stone walls: thick rounded blocks with a lit top edge and moss.
  const wall = Math.max(5, s * 0.20);
  const segments = [];
  for (const cell of world.maze.cells) {
    const x = ox + cell.x * s, y = oy + cell.y * s;
    if (cell.walls[0]) segments.push([x, y, x + s, y]);
    if (cell.walls[3]) segments.push([x, y, x, y + s]);
    if (cell.y === rows - 1 && cell.walls[2]) segments.push([x, y + s, x + s, y + s]);
    if (cell.x === cols - 1 && cell.walls[1]) segments.push([x + s, y, x + s, y + s]);
  }
  ctx.lineCap = 'round';
  for (const pass of [[wall + 3, '#0a1f28'], [wall, '#2e5f6b'], [wall * 0.45, '#4b93a3']]) {
    ctx.strokeStyle = pass[1]; ctx.lineWidth = pass[0]; ctx.beginPath();
    for (const [x1, y1, x2, y2] of segments) { ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); }
    ctx.stroke();
  }
  for (const cell of world.maze.cells) {
    if (cellHash(cell.x, cell.y, 7) > 0.72 && cell.walls[0]) {
      ctx.fillStyle = 'rgba(94,201,140,0.75)';
      ctx.beginPath(); ctx.arc(ox + (cell.x + cellHash(cell.x, cell.y, 8)) * s, oy + cell.y * s, s * 0.09, 0, 7); ctx.fill();
    }
  }
  // Fog over unexplored ground (walls stay readable, the route does not).
  for (const cell of world.maze.cells) {
    if (world.revealed.has(cell)) continue;
    ctx.fillStyle = 'rgba(6,24,42,0.52)';
    ctx.fillRect(ox + cell.x * s, oy + cell.y * s, s + 0.5, s + 0.5);
  }
  return { ox, oy, s };
}

function drawPortal(ctx, world, geo, now) {
  const { ox, oy, s } = geo;
  const cx = ox + (world.exit.x + 0.5) * s, cy = oy + (world.exit.y + 0.5) * s;
  const open = world.portalOpen;
  const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, s * 1.5);
  glow.addColorStop(0, open ? 'rgba(46,230,200,0.75)' : 'rgba(255,159,67,0.55)');
  glow.addColorStop(1, 'rgba(255,159,67,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(cx, cy, s * 1.5, 0, 7); ctx.fill();
  // Arch
  ctx.strokeStyle = open ? '#2ee6c8' : '#ffc857'; ctx.lineWidth = Math.max(4, s * 0.16); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(cx, cy + s * 0.08, s * 0.36, Math.PI, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx - s * 0.36, cy + s * 0.08); ctx.lineTo(cx - s * 0.36, cy + s * 0.42);
  ctx.moveTo(cx + s * 0.36, cy + s * 0.08); ctx.lineTo(cx + s * 0.36, cy + s * 0.42); ctx.stroke();
  // Swirling doorway
  for (let i = 0; i < 3; i++) {
    ctx.strokeStyle = i % 2 ? 'rgba(255,255,255,0.85)' : (open ? 'rgba(46,230,200,0.9)' : 'rgba(255,159,67,0.9)');
    ctx.lineWidth = Math.max(2, s * 0.07);
    ctx.beginPath();
    ctx.arc(cx, cy + s * 0.10, s * (0.10 + i * 0.09), now * (1.6 + i * 0.5), now * (1.6 + i * 0.5) + 4.2);
    ctx.stroke();
  }
  text(ctx, open ? 'EXIT →' : '🔒 EXIT', cx, world.exit.y === 0 ? cy + s * 0.72 : cy - s * 0.58, Math.max(13, s * 0.34), open ? '#7dffe4' : '#ffd98a', 'center', 900);
}

function drawStarsAndEntrance(ctx, world, geo, now) {
  const { ox, oy, s } = geo;
  const ex = ox + (world.entrance.x + 0.5) * s, ey = oy + (world.entrance.y + 0.5) * s;
  text(ctx, 'START', ex, world.entrance.y === world.maze.rows - 1 ? ey - s * 0.34 : ey + s * 0.30, Math.max(10, s * 0.26), '#a7e8c8', 'center', 900);
  ctx.strokeStyle = 'rgba(167,232,200,0.8)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(ex, ey, s * 0.34, 0, 7); ctx.stroke();
  world.stars.forEach((star, i) => {
    if (star.taken) return;
    const cx = ox + (star.cell.x + 0.5) * s, cy = oy + (star.cell.y + 0.5) * s + Math.sin(now * 2.4 + i * 2) * s * 0.06;
    const glow = ctx.createRadialGradient(cx, cy, 1, cx, cy, s * 0.85);
    glow.addColorStop(0, 'rgba(255,200,87,0.85)'); glow.addColorStop(1, 'rgba(255,200,87,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(cx, cy, s * 0.85, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffd166'; ctx.strokeStyle = '#fff3c4'; ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let p = 0; p < 10; p++) {
      const r = p % 2 ? s * 0.16 : s * 0.36, a = -Math.PI / 2 + p * Math.PI / 5 + Math.sin(now * 1.8 + i) * 0.15;
      const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r;
      if (p === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
  });
}

function drawKeeper(ctx, world, geo, now) {
  const { ox, oy, s } = geo;
  const bob = world.moving ? Math.abs(Math.sin(world.walkPhase)) * s * 0.07 : Math.sin(now * 2.2) * s * 0.025;
  const cx = ox + (world.playerPos.x + 0.5) * s, cy = oy + (world.playerPos.y + 0.5) * s - bob;
  const lantern = ctx.createRadialGradient(cx, cy, 2, cx, cy, s * 2.1);
  lantern.addColorStop(0, 'rgba(255,205,110,0.50)'); lantern.addColorStop(0.5, 'rgba(255,180,80,0.16)'); lantern.addColorStop(1, 'rgba(255,180,80,0)');
  ctx.fillStyle = lantern; ctx.beginPath(); ctx.arc(cx, cy, s * 2.1, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(cx, cy + s * 0.40 + bob, s * 0.30, s * 0.10, 0, 0, 7); ctx.fill();
  // Cloak
  ctx.fillStyle = '#ff7a59';
  ctx.beginPath();
  ctx.moveTo(cx, cy - s * 0.42);
  ctx.quadraticCurveTo(cx + s * 0.40, cy - s * 0.10, cx + s * 0.34, cy + s * 0.42);
  ctx.quadraticCurveTo(cx, cy + s * 0.30, cx - s * 0.34, cy + s * 0.42);
  ctx.quadraticCurveTo(cx - s * 0.40, cy - s * 0.10, cx, cy - s * 0.42);
  ctx.fill();
  ctx.fillStyle = '#e85d3f';
  ctx.beginPath(); ctx.moveTo(cx, cy - s * 0.42); ctx.quadraticCurveTo(cx + s * 0.40, cy - s * 0.10, cx + s * 0.34, cy + s * 0.42); ctx.lineTo(cx, cy + s * 0.34); ctx.closePath(); ctx.fill();
  // Face + hood rim
  ctx.fillStyle = '#ffe3c2'; ctx.beginPath(); ctx.arc(cx, cy - s * 0.16, s * 0.24, 0, 7); ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = Math.max(2.5, s * 0.08);
  ctx.beginPath(); ctx.arc(cx, cy - s * 0.18, s * 0.30, Math.PI * 0.95, Math.PI * 2.05); ctx.stroke();
  ctx.fillStyle = '#263238';
  ctx.beginPath(); ctx.arc(cx + world.facing * s * 0.09 - s * 0.08, cy - s * 0.16, s * 0.035, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + world.facing * s * 0.09 + s * 0.08, cy - s * 0.16, s * 0.035, 0, 7); ctx.fill();
  ctx.strokeStyle = '#b3543f'; ctx.lineWidth = Math.max(1.5, s * 0.045);
  ctx.beginPath(); ctx.arc(cx + world.facing * s * 0.05, cy - s * 0.08, s * 0.09, 0.3, Math.PI - 0.3); ctx.stroke();
  ctx.fillStyle = 'rgba(255,140,140,0.65)';
  ctx.beginPath(); ctx.arc(cx - s * 0.16, cy - s * 0.07, s * 0.055, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + s * 0.16, cy - s * 0.07, s * 0.055, 0, 7); ctx.fill();
  // Lantern in hand
  const lx = cx + world.facing * s * 0.42, ly = cy + s * 0.16 + Math.sin(world.walkPhase) * s * 0.04;
  ctx.strokeStyle = '#5d4037'; ctx.lineWidth = Math.max(2, s * 0.06);
  ctx.beginPath(); ctx.moveTo(cx + world.facing * s * 0.24, cy + s * 0.05); ctx.lineTo(lx, ly - s * 0.16); ctx.stroke();
  ctx.fillStyle = '#fff0b3'; roundRect(ctx, lx - s * 0.11, ly - s * 0.15, s * 0.22, s * 0.30, s * 0.05); ctx.fill();
  ctx.strokeStyle = '#8d6e00'; ctx.lineWidth = Math.max(1.5, s * 0.045); ctx.stroke();
  ctx.fillStyle = '#ff9f43'; ctx.beginPath(); ctx.arc(lx, ly, s * 0.06 + Math.sin(now * 9) * s * 0.012, 0, 7); ctx.fill();
}

function drawShades(ctx, world, geo, now) {
  const { ox, oy, s } = geo;
  world.shades.forEach((shade, i) => {
    const cx = ox + (shade.pos.x + 0.5) * s, cy = oy + (shade.pos.y + 0.5) * s + Math.sin(now * 3 + i * 2.4) * s * 0.05;
    const glow = ctx.createRadialGradient(cx, cy, 1, cx, cy, s * 0.9);
    glow.addColorStop(0, 'rgba(150,90,255,0.55)'); glow.addColorStop(1, 'rgba(150,90,255,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(cx, cy, s * 0.9, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(38,22,74,0.94)';
    ctx.beginPath();
    ctx.arc(cx, cy - s * 0.06, s * 0.32, Math.PI, 0);
    for (let w = 0; w <= 4; w++) ctx.lineTo(cx + s * 0.32 - w * s * 0.16, cy + s * (w % 2 ? 0.22 : 0.40));
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d9c2ff';
    ctx.beginPath(); ctx.arc(cx - s * 0.12, cy - s * 0.10, s * 0.055, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + s * 0.12, cy - s * 0.10, s * 0.055, 0, 7); ctx.fill();
    ctx.strokeStyle = '#b388ff'; ctx.lineWidth = Math.max(1.5, s * 0.05);
    ctx.beginPath(); ctx.arc(cx, cy + s * 0.10, s * 0.10, Math.PI + 0.4, -0.4); ctx.stroke();
  });
}

function drawMinimap(ctx, world) {
  const x = PANEL.x + 18, y = 182, w = PANEL.width - 36, h = 164;
  text(ctx, `▦  GARDEN MAP — ${world.mapPercent}% revealed`, x, 164, 15, PALETTE.ink, 'left', 900);
  ctx.fillStyle = '#081c2a'; roundRect(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 1.5; ctx.stroke();
  const s = Math.min(w / world.maze.cols, h / world.maze.rows);
  const ox = x + (w - s * world.maze.cols) / 2, oy = y + (h - s * world.maze.rows) / 2;
  for (const cell of world.maze.cells) {
    if (!world.revealed.has(cell)) continue;
    ctx.fillStyle = world.trail.has(cell) ? '#ffd98a' : '#2e7d6b';
    ctx.fillRect(ox + cell.x * s + 0.5, oy + cell.y * s + 0.5, s - 1, s - 1);
  }
  const dot = (cell, colour, r) => { ctx.fillStyle = colour; ctx.beginPath(); ctx.arc(ox + (cell.x + 0.5) * s, oy + (cell.y + 0.5) * s, r, 0, 7); ctx.fill(); };
  world.stars.forEach((star) => { if (!star.taken && world.revealed.has(star.cell)) dot(star.cell, '#ffc857', 4); });
  dot(world.exit, world.portalOpen ? '#2ee6c8' : '#ff9f43', 5);
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(ox + (world.playerPos.x + 0.5) * s, oy + (world.playerPos.y + 0.5) * s, 5.5, 0, 7); ctx.stroke();
  dot(world.playerCell, '#ff7a59', 4);
}

function drawPanel(ctx, world, ui) {
  ctx.fillStyle = 'rgba(13,36,51,0.96)'; roundRect(ctx, PANEL.x, PANEL.y, PANEL.width, PANEL.height, 18); ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 2; ctx.stroke();
  // Goal
  for (let i = 0; i < STAR_COUNT; i++) {
    const cx = PANEL.x + 44 + i * 52, cy = 122;
    ctx.fillStyle = i < world.starsTaken ? '#ffc857' : 'rgba(255,200,87,0.18)';
    ctx.strokeStyle = '#ffc857'; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let p = 0; p < 10; p++) {
      const r = p % 2 ? 9 : 20, a = -Math.PI / 2 + p * Math.PI / 5;
      const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r;
      if (p === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  text(ctx, world.portalOpen ? 'PORTAL OPEN!' : `${world.starsTaken} / ${STAR_COUNT} found`, PANEL.x + 196, 116, 19, world.portalOpen ? PALETTE.teal : PALETTE.gold, 'left', 900);
  text(ctx, world.portalOpen ? 'Reach the golden EXIT arch' : 'then the EXIT unlocks', PANEL.x + 196, 140, 13, PALETTE.muted, 'left', 600);
  drawMinimap(ctx, world);
  // Message
  ctx.fillStyle = 'rgba(255,200,87,0.12)'; roundRect(ctx, PANEL.x + 18, 360, PANEL.width - 36, 52, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,200,87,0.45)'; ctx.lineWidth = 1.5; ctx.stroke();
  wrapText(ctx, world.message, PANEL.x + PANEL.width / 2, 386, PANEL.width - 56, 16, '#ffe9b8');
  // Level picker
  text(ctx, 'LEVEL', PANEL.x + 18, 432, 13, PALETTE.muted, 'left', 900);
  text(ctx, `par ${world.optimalSteps} steps`, PANEL.x + PANEL.width - 18, 432, 13, PALETTE.muted, 'right', 700);
  LEVELS.forEach((level, i) => {
    const r = levelButtonRect(i), active = i === world.levelIndex;
    ctx.fillStyle = active ? PALETTE.gold : '#16394d'; roundRect(ctx, r.x, r.y, r.w, r.h, 10); ctx.fill();
    ctx.strokeStyle = active ? '#fff3c4' : PALETTE.panelEdge; ctx.lineWidth = 1.5; ctx.stroke();
    text(ctx, String(i + 1), r.x + r.w / 2, r.y + r.h / 2 + 1, 20, active ? '#3a2a00' : PALETTE.ink, 'center', 900);
  });
  for (const b of BUTTONS) {
    const hover = ui.hover === b.id;
    ctx.fillStyle = hover ? '#1f5670' : '#16394d'; roundRect(ctx, b.x, b.y, b.w, b.h, 12); ctx.fill();
    ctx.strokeStyle = hover ? PALETTE.teal : PALETTE.panelEdge; ctx.lineWidth = 1.5; ctx.stroke();
    const label = b.id === 'sound' && ui.muted ? 'SOUND: OFF' : b.label;
    text(ctx, label, b.x + b.w / 2, b.y + b.h / 2 + 1, 15, PALETTE.ink, 'center', 900);
  }
  text(ctx, 'WASD / arrows move · click a tile to walk', PANEL.x + PANEL.width / 2, 644, 13.5, PALETTE.muted, 'center', 700);
  text(ctx, 'H hint · R restart · N new maze · M mute', PANEL.x + PANEL.width / 2, 666, 13.5, PALETTE.muted, 'center', 700);
  if (world.best) text(ctx, `best: ${world.best}`, PANEL.x + PANEL.width / 2, 688, 12.5, '#7fa8b5', 'center', 600);
}
function wrapText(ctx, str, cx, cy, maxWidth, size, colour) {
  ctx.font = `700 ${size}px ${FONT}`;
  const words = str.split(' '); const lines = []; let line = '';
  for (const word of words) {
    if (ctx.measureText(`${line} ${word}`).width > maxWidth && line) { lines.push(line); line = word; }
    else line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(line);
  lines.slice(0, 2).forEach((l, i) => text(ctx, l, cx, cy + (i - (Math.min(lines.length, 2) - 1) / 2) * 20, size, colour, 'center', 700));
}

function drawWinOverlay(ctx, world, now) {
  ctx.fillStyle = 'rgba(4,16,26,0.62)'; ctx.fillRect(0, 0, STAGE.width, STAGE.height);
  const x = 330, y = 150, w = 620, h = 420;
  ctx.fillStyle = '#0d2c3f'; roundRect(ctx, x, y, w, h, 26); ctx.fill();
  ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, '✦  YOU ESCAPED THE GARDEN!  ✦', x + w / 2, y + 62, 34, PALETTE.gold, 'center', 900);
  for (let i = 0; i < 3; i++) {
    const cx = x + w / 2 + (i - 1) * 84, cy = y + 138 + Math.sin(now * 3 + i) * 4;
    ctx.fillStyle = i < world.winStats.rating ? '#ffc857' : 'rgba(255,200,87,0.20)';
    ctx.beginPath();
    for (let p = 0; p < 10; p++) {
      const r = p % 2 ? 17 : 38, a = -Math.PI / 2 + p * Math.PI / 5;
      const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r;
      if (p === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
  }
  const rows = [
    ['⏱  Time', formatTime(world.winStats.time)], ['👣  Steps', `${world.winStats.steps}  (par ${world.optimalSteps})`],
    ['▦  Map revealed', `${world.winStats.map}%`], ['★  Final score', String(world.winStats.score)],
  ];
  rows.forEach(([label, value], i) => {
    text(ctx, label, x + 150, y + 218 + i * 42, 21, PALETTE.muted, 'left', 700);
    text(ctx, value, x + w - 150, y + 218 + i * 42, 23, PALETTE.ink, 'right', 900);
  });
  text(ctx, world.levelIndex < LEVELS.length - 1 ? 'Press ENTER or click NEXT LEVEL →' : 'You cleared every depth! Press ENTER to play again', x + w / 2, y + h - 38, 19, PALETTE.teal, 'center', 900);
}

export function drawGame(ctx, world, ui, now) {
  ctx.save();
  if (world.shake > 0) ctx.translate((Math.random() - 0.5) * world.shake * 18, (Math.random() - 0.5) * world.shake * 18);
  drawBackdrop(ctx, now);
  drawHeader(ctx, world);
  const geo = drawFloorAndWalls(ctx, world, now);
  drawStarsAndEntrance(ctx, world, geo, now);
  drawPortal(ctx, world, geo, now);
  drawShades(ctx, world, geo, now);
  drawKeeper(ctx, world, geo, now);
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = p.colour;
    ctx.beginPath(); ctx.arc(geo.ox + p.x * geo.s, geo.oy + p.y * geo.s, p.size * geo.s, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Fireflies drifting over the garden
  for (let i = 0; i < 26; i++) {
    const fx = MAZE_BOX.x + ((cellHash(i, 21) + now * 0.008 * (1 + cellHash(i, 22))) % 1) * MAZE_BOX.width;
    const fy = MAZE_BOX.y + cellHash(i, 23) * MAZE_BOX.height + Math.sin(now * 1.4 + i * 1.7) * 12;
    ctx.globalAlpha = 0.35 + 0.5 * Math.abs(Math.sin(now * 2 + i * 2.1));
    ctx.fillStyle = '#ffe98a'; ctx.beginPath(); ctx.arc(fx, fy, 2.2, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  drawPanel(ctx, world, ui);
  if (world.flash > 0) { ctx.fillStyle = `rgba(255,220,140,${world.flash * 0.35})`; ctx.fillRect(0, 0, STAGE.width, STAGE.height); }
  if (world.won) drawWinOverlay(ctx, world, now);
  ctx.restore();
}
