// World state and rules: a timed, counted run through the garden.
// Collect every star seed to unlock the exit portal, reveal the map as
// you walk, and dodge the wandering shades (+5s and back to the gate).
import { LEVELS, REVEAL_RADIUS, PLAYER_SPEED, SHADE_SPEED, STAR_COUNT, SHADE_PENALTY_SECONDS, HINT_SECONDS, HINT_COST } from './config.js';
import { generateMaze, placeExitAndStars, pathBetween, openNeighbours, searchFrom } from './maze.js';
import { makeRng } from './random.js';

export class LumenWorld {
  constructor() { this.levelIndex = 1; this.seed = 1; this.best = null; this.reset(1, 1); }

  reset(levelIndex, seed) {
    this.levelIndex = Math.max(0, Math.min(LEVELS.length - 1, levelIndex));
    this.level = LEVELS[this.levelIndex];
    this.seed = seed;
    const rng = makeRng(seed * 7919 + this.levelIndex * 104729 + 13);
    this.maze = generateMaze(this.level.cols, this.level.rows, this.level.loops, rng);
    this.entrance = this.maze.at(0, this.level.rows - 1);
    const placed = placeExitAndStars(this.maze, this.entrance, STAR_COUNT, rng);
    this.exit = placed.exit;
    this.stars = placed.stars.map((cell) => ({ cell, taken: false }));
    this.playerCell = this.entrance;
    this.playerPos = { x: this.entrance.x, y: this.entrance.y };
    this.pathQueue = [];
    this.facing = 1;
    this.moving = false;
    this.walkPhase = 0;
    this.steps = 0;
    this.elapsed = 0;
    this.started = false;
    this.won = false;
    this.winStats = null;
    this.revealed = new Set();
    this.trail = new Set([this.entrance]);
    this.hintPath = [];
    this.hintUntil = 0;
    this.message = 'Find 3 star seeds to unlock the exit portal!';
    this.messageUntil = 6;
    this.particles = [];
    this.shake = 0;
    this.flash = 0;
    const { dist } = searchFrom(this.maze, this.entrance);
    const farCells = this.maze.cells.filter((c) => dist.get(c) > this.level.cols * 0.7 && c !== this.exit);
    this.shades = [];
    for (let i = 0; i < this.level.shades; i++) {
      const cell = farCells[Math.floor(rng() * farCells.length)] || this.exit;
      this.shades.push({ cell, pos: { x: cell.x, y: cell.y }, target: null, rng: makeRng(seed + i * 331) });
    }
    this.revealAround(this.entrance);
    this.optimalSteps = this.routeLength();
  }

  routeLength() {
    // Entrance -> stars in nearest order -> exit: the par for scoring.
    let from = this.entrance, total = 0;
    const left = this.stars.map((s) => s.cell);
    while (left.length) {
      left.sort((a, b) => pathBetween(this.maze, from, a).length - pathBetween(this.maze, from, b).length);
      total += pathBetween(this.maze, from, left[0]).length - 1;
      from = left.shift();
    }
    return total + pathBetween(this.maze, from, this.exit).length - 1;
  }

  revealAround(cell) {
    for (let dy = -REVEAL_RADIUS; dy <= REVEAL_RADIUS; dy++)
      for (let dx = -REVEAL_RADIUS; dx <= REVEAL_RADIUS; dx++) {
        if (Math.abs(dx) + Math.abs(dy) > REVEAL_RADIUS + 1) continue;
        const c = this.maze.at(cell.x + dx, cell.y + dy);
        if (c) this.revealed.add(c);
      }
  }

  get starsTaken() { return this.stars.filter((s) => s.taken).length; }
  get portalOpen() { return this.starsTaken >= STAR_COUNT; }
  get mapPercent() { return Math.round((this.revealed.size / this.maze.cells.length) * 100); }
  get score() {
    const starPoints = this.starsTaken * 300;
    const mapPoints = this.mapPercent * 2;
    const pace = Math.max(0, 900 - Math.floor(this.elapsed) * 4 - Math.max(0, this.steps - this.optimalSteps) * 3);
    return Math.max(0, starPoints + mapPoints + (this.won ? pace + 500 : Math.floor(pace / 3)) - (this.hintsUsed || 0) * HINT_COST);
  }

  say(text, seconds = 3.5) { this.message = text; this.messageUntil = this.elapsed + seconds; }

  walkTo(cell) {
    if (this.won || !cell) return false;
    const path = pathBetween(this.maze, this.playerCell, cell);
    if (path.length < 2) return false;
    this.pathQueue = path.slice(1);
    this.started = true;
    return true;
  }

  stepDirection(dir) {
    if (this.won) return 'won';
    if (this.playerCell.walls[dir.wall]) return 'wall';
    const next = this.maze.at(this.playerCell.x + dir.dx, this.playerCell.y + dir.dy);
    if (!next) return 'wall';
    this.pathQueue = [next];
    this.started = true;
    return 'ok';
  }

  useHint(now) {
    if (this.won) return null;
    const target = this.portalOpen ? this.exit : (this.stars.find((s) => !s.taken)?.cell || this.exit);
    this.hintPath = pathBetween(this.maze, this.playerCell, target);
    this.hintUntil = now + HINT_SECONDS;
    this.hintsUsed = (this.hintsUsed || 0) + 1;
    this.say(this.portalOpen ? 'Follow the fireflies to the portal!' : 'The fireflies scent a star seed…', 3);
    return target;
  }

  burst(cell, colour, count = 22) {
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      this.particles.push({
        x: cell.x + 0.5, y: cell.y + 0.5,
        vx: Math.cos(angle) * (0.8 + Math.random() * 1.6),
        vy: Math.sin(angle) * (0.8 + Math.random() * 1.6) - 0.6,
        life: 0.9 + Math.random() * 0.5, age: 0, colour, size: 0.05 + Math.random() * 0.07,
      });
    }
  }

  enterCell(cell, events) {
    this.playerCell = cell;
    this.steps += 1;
    this.trail.add(cell);
    this.revealAround(cell);
    events.push('step');
    const star = this.stars.find((s) => !s.taken && s.cell === cell);
    if (star) {
      star.taken = true;
      this.burst(cell, '#ffc857', 30);
      this.flash = 0.35;
      events.push(this.portalOpen ? 'portal' : 'star');
      this.say(this.portalOpen ? 'The exit portal is OPEN! Run for the golden arch!' : `Star seed ${this.starsTaken} of ${STAR_COUNT} — the garden glows brighter!`, 4);
      if (this.portalOpen) this.burst(this.exit, '#2ee6c8', 40);
    }
    if (cell === this.exit) {
      if (this.portalOpen) this.winRun(events);
      else this.say(`The portal is sealed — ${STAR_COUNT - this.starsTaken} star seed(s) still hidden!`, 3.5);
    }
  }

  winRun(events) {
    this.won = true;
    this.pathQueue = [];
    this.burst(this.exit, '#ffc857', 60);
    this.burst(this.exit, '#2ee6c8', 40);
    const rating = this.steps <= this.optimalSteps * 1.35 && this.elapsed < this.optimalSteps * 0.85 ? 3
      : this.steps <= this.optimalSteps * 2 ? 2 : 1;
    this.winStats = { time: this.elapsed, steps: this.steps, score: this.score, rating, map: this.mapPercent };
    events.push('win');
  }

  caughtByShade(events) {
    this.elapsed += SHADE_PENALTY_SECONDS;
    this.shake = 0.45;
    this.flash = 0.5;
    this.playerCell = this.entrance;
    this.playerPos = { x: this.entrance.x, y: this.entrance.y };
    this.pathQueue = [];
    this.say(`A shade caught you! +${SHADE_PENALTY_SECONDS}s — back to the gate…`, 4);
    events.push('shade');
  }

  update(dt, now) {
    const events = [];
    if (this.started && !this.won) this.elapsed += dt;
    this.shake = Math.max(0, this.shake - dt);
    this.flash = Math.max(0, this.flash - dt);
    for (const p of this.particles) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 2.2 * dt; }
    this.particles = this.particles.filter((p) => p.age < p.life);

    // Player glides cell to cell along the queued path.
    this.moving = this.pathQueue.length > 0;
    if (this.moving && !this.won) {
      const target = this.pathQueue[0];
      const dx = target.x - this.playerPos.x, dy = target.y - this.playerPos.y;
      const dist = Math.hypot(dx, dy);
      const travel = PLAYER_SPEED * dt;
      this.walkPhase += dt * 11;
      if (dx !== 0) this.facing = Math.sign(dx);
      if (travel >= dist) {
        this.playerPos = { x: target.x, y: target.y };
        this.pathQueue.shift();
        this.enterCell(target, events);
      } else {
        this.playerPos.x += (dx / dist) * travel;
        this.playerPos.y += (dy / dist) * travel;
      }
    }

    // Shades wander the corridors, drifting toward the keeper when close.
    if (!this.won) for (const shade of this.shades) {
      if (!shade.target || (shade.pos.x === shade.target.x && shade.pos.y === shade.target.y)) {
        shade.cell = shade.target || shade.cell;
        const options = openNeighbours(this.maze, shade.cell).map((o) => o.cell);
        const nearPlayer = Math.abs(shade.cell.x - this.playerCell.x) + Math.abs(shade.cell.y - this.playerCell.y) <= 5;
        if (nearPlayer && shade.rng() < 0.65) {
          const route = pathBetween(this.maze, shade.cell, this.playerCell);
          shade.target = route[1] || shade.cell;
        } else {
          shade.target = options[Math.floor(shade.rng() * options.length)] || shade.cell;
        }
      }
      const dx = shade.target.x - shade.pos.x, dy = shade.target.y - shade.pos.y;
      const dist = Math.hypot(dx, dy), travel = SHADE_SPEED * dt;
      if (travel >= dist) shade.pos = { x: shade.target.x, y: shade.target.y };
      else { shade.pos.x += (dx / dist) * travel; shade.pos.y += (dy / dist) * travel; }
      if (this.started && Math.hypot(shade.pos.x - this.playerPos.x, shade.pos.y - this.playerPos.y) < 0.42) {
        this.caughtByShade(events);
        break;
      }
    }
    return events;
  }
}
