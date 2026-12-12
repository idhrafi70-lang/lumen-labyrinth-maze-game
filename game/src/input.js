// Keyboard and mouse: WASD/arrows step cell to cell (hold to keep walking),
// clicking a maze tile walks the shortest open route there, and the panel
// buttons drive hint / restart / sound / new maze / level choice.
import { DIRS } from './maze.js';
import { BUTTONS, levelButtonRect, mazeOrigin } from './render.js';
import { LEVELS } from './config.js';

const KEY_DIRS = {
  ArrowUp: DIRS[0], KeyW: DIRS[0], ArrowRight: DIRS[1], KeyD: DIRS[1],
  ArrowDown: DIRS[2], KeyS: DIRS[2], ArrowLeft: DIRS[3], KeyA: DIRS[3],
};

export class GardenInput {
  constructor(canvas, hooks) {
    this.hooks = hooks;
    this.heldDir = null;
    this.hover = null;
    canvas.addEventListener('keydown', () => {});
    window.addEventListener('keydown', (e) => this.onKeyDown(e));
    window.addEventListener('keyup', (e) => { if (KEY_DIRS[e.code] === this.heldDir) this.heldDir = null; });
    canvas.addEventListener('pointermove', (e) => { this.hover = this.hitButton(e, canvas); });
    canvas.addEventListener('pointerdown', (e) => this.onPointer(e, canvas));
  }
  onKeyDown(e) {
    if (KEY_DIRS[e.code]) { e.preventDefault(); this.heldDir = KEY_DIRS[e.code]; this.hooks.step(KEY_DIRS[e.code]); return; }
    if (e.code === 'KeyH') this.hooks.action('hint');
    else if (e.code === 'KeyR') this.hooks.action('restart');
    else if (e.code === 'KeyN') this.hooks.action('newmaze');
    else if (e.code === 'KeyM') this.hooks.action('sound');
    else if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); this.hooks.action('confirm'); }
    else if (/^Digit[1-5]$/.test(e.code)) this.hooks.level(Number(e.code.slice(5)) - 1);
  }
  stagePoint(e, canvas) {
    const rect = canvas.getBoundingClientRect();
    return { x: ((e.clientX - rect.left) / rect.width) * 1280, y: ((e.clientY - rect.top) / rect.height) * 720 };
  }
  hitButton(e, canvas) {
    const p = this.stagePoint(e, canvas);
    for (const b of BUTTONS) if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) return b.id;
    return null;
  }
  onPointer(e, canvas) {
    const p = this.stagePoint(e, canvas);
    const button = this.hitButton(e, canvas);
    if (button) { this.hooks.action(button); return; }
    for (let i = 0; i < LEVELS.length; i++) {
      const r = levelButtonRect(i);
      if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) { this.hooks.level(i); return; }
    }
    const world = this.hooks.world();
    if (world.won) { this.hooks.action('confirm'); return; }
    const geo = mazeOrigin(world);
    const cx = Math.floor((p.x - geo.x) / geo.s), cy = Math.floor((p.y - geo.y) / geo.s);
    const cell = world.maze.at(cx, cy);
    if (cell) this.hooks.walkTo(cell);
  }
}
