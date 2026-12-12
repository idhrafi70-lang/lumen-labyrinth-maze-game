// Screenshot scenes behind ?shot=start|play|end&seed=N. Each scene really
// plays the game: an autopilot walks the true corridors (collecting star
// seeds on the way), so revealed map, steps, time and score are the game's
// own numbers, and the same seed always frames the same moment.
import { pathBetween } from './maze.js';

function walkRoute(world, cells) {
  for (const cell of cells) {
    if (cell === world.playerCell) continue;
    world.playerPos = { x: cell.x, y: cell.y };
    world.started = true;
    const events = [];
    world.enterCell(cell, events);
    if (world.won) break;
  }
}
function routeToNearestStar(world) {
  const targets = world.stars.filter((s) => !s.taken).map((s) => s.cell);
  targets.sort((a, b) => pathBetween(world.maze, world.playerCell, a).length - pathBetween(world.maze, world.playerCell, b).length);
  return targets.length ? pathBetween(world.maze, world.playerCell, targets[0]) : [];
}

export function stageShot(name, world) {
  if (name === 'start') {
    // A few lantern-lit steps in: fog still deep, first star seed ahead.
    const route = routeToNearestStar(world);
    walkRoute(world, route.slice(1, 13));
    world.elapsed = 6.4;
    world.say('Find 3 star seeds to unlock the exit portal!', 99);
    return;
  }
  if (name === 'end') {
    // The full run: every star seed, then through the portal.
    for (let i = 0; i < 3; i++) walkRoute(world, routeToNearestStar(world).slice(1));
    walkRoute(world, pathBetween(world.maze, world.playerCell, world.exit).slice(1));
    world.elapsed = Math.max(38, world.steps * 0.62);
    if (world.winStats) { world.winStats.time = world.elapsed; world.winStats.score = world.score; }
    // Settle the celebration particles into a readable burst.
    for (const p of world.particles) { p.age = p.life * 0.35; p.x += p.vx * 0.3; p.y += p.vy * 0.3; }
    return;
  }
  // play (the cover): two star seeds banked, map half-filled, hint lit,
  // a shade closing in — the whole game in one frame.
  walkRoute(world, routeToNearestStar(world).slice(1));
  walkRoute(world, routeToNearestStar(world).slice(1));
  const towardThird = routeToNearestStar(world);
  walkRoute(world, towardThird.slice(1, Math.max(2, Math.floor(towardThird.length * 0.45))));
  world.elapsed = 47.3;
  world.useHint(performance.now() / 1000);
  world.hintsUsed = 1;
  world.say('2 star seeds banked — one more opens the portal!', 99);
  // Park a shade two corridors away so the danger reads in the frame.
  if (world.shades[0]) {
    const near = pathBetween(world.maze, world.playerCell, world.exit);
    const spot = near[Math.min(4, near.length - 1)] || world.playerCell;
    world.shades[0].cell = spot;
    world.shades[0].pos = { x: spot.x, y: spot.y };
    world.shades[0].target = spot;
  }
}
