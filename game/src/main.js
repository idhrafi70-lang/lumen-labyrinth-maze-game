// Lumen Labyrinth entry point: canvas scaling, the game loop, wiring
// input to the world, sound cues for world events, and best-run storage.
import { STAGE, BEST_KEY, LEVELS } from './config.js';
import { LumenWorld } from './world.js';
import { drawGame, formatTime } from './render.js';
import { GardenInput } from './input.js';
import { GardenAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || Math.floor(Math.random() * 100000) + 1;
const shot = params.get('shot');
const world = new LumenWorld();
world.reset(shot === 'start' ? 0 : 1, seed);
const audio = new GardenAudio();
const ui = { hover: null, muted: false };
try { world.best = localStorage.getItem(BEST_KEY); } catch { world.best = null; }
if (shot) stageShot(shot, world);

function resizeCanvas() {
  const scale = Math.min(innerWidth / STAGE.width, innerHeight / STAGE.height);
  canvas.width = Math.round(STAGE.width * scale * devicePixelRatio);
  canvas.height = Math.round(STAGE.height * scale * devicePixelRatio);
}
addEventListener('resize', resizeCanvas);
resizeCanvas();

function announce(text) { status.textContent = text; }
function saveBest() {
  if (!world.winStats) return;
  const line = `Lv${world.levelIndex + 1} ${formatTime(world.winStats.time)} · ${world.winStats.steps} steps · ${world.winStats.score} pts`;
  try { localStorage.setItem(BEST_KEY, line); } catch { /* private mode */ }
  world.best = line;
}
function playEvents(events) {
  for (const event of events) {
    if (event === 'step') audio.footstep();
    else if (event === 'star') { audio.collectStar(world.starsTaken - 1); announce(world.message); }
    else if (event === 'portal') { audio.collectStar(2); audio.portalOpens(); announce(world.message); }
    else if (event === 'shade') { audio.shadeSting(); announce(world.message); }
    else if (event === 'win') { audio.winFanfare(); saveBest(); announce(`You escaped in ${formatTime(world.winStats.time)} with ${world.winStats.steps} steps.`); }
  }
}
const actions = {
  hint() { audio.ensureContext(); if (world.useHint(performance.now() / 1000)) audio.hintChime(); },
  restart() { world.reset(world.levelIndex, world.seed); announce('Maze restarted.'); },
  newmaze() { world.reset(world.levelIndex, Math.floor(Math.random() * 100000) + 1); announce('A new garden grew.'); },
  sound() { ui.muted = audio.toggleMute(); },
  confirm() {
    if (!world.won) return;
    const next = world.levelIndex < LEVELS.length - 1 ? world.levelIndex + 1 : 0;
    world.reset(next, Math.floor(Math.random() * 100000) + 1);
    announce(`Level ${next + 1}: ${world.level.name}`);
  },
};
const input = new GardenInput(canvas, {
  world: () => world,
  step(dir) {
    audio.ensureContext();
    if (!world.pathQueue.length && world.stepDirection(dir) === 'wall') audio.bumpWall();
  },
  walkTo(cell) { audio.ensureContext(); world.walkTo(cell); },
  action(name) { if (actions[name]) actions[name](); },
  level(i) { world.reset(i, Math.floor(Math.random() * 100000) + 1); announce(`Level ${i + 1}: ${world.level.name}`); },
});

let last = performance.now();
function frame(nowMs) {
  const dt = Math.min(0.05, (nowMs - last) / 1000);
  last = nowMs;
  if (!shot) {
    // Holding a direction keeps the keeper walking corridor to corridor.
    if (input.heldDir && !world.pathQueue.length && !world.won) world.stepDirection(input.heldDir);
    playEvents(world.update(dt, nowMs / 1000));
  }
  ui.hover = input.hover;
  ctx.setTransform(canvas.width / STAGE.width, 0, 0, canvas.height / STAGE.height, 0, 0);
  drawGame(ctx, world, ui, nowMs / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
announce('Lumen Labyrinth. Find three star seeds, unlock the exit portal, and escape the garden.');
