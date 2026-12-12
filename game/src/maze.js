// Maze generation and pathfinding: recursive-backtracker garden, a few loops
// knocked through for escape routes, star seeds hidden at far dead ends,
// and the exit portal planted in the cell farthest from the entrance.
import { shuffled } from './random.js';

export const DIRS = [
  { name: 'north', dx: 0, dy: -1, wall: 0, opposite: 2 },
  { name: 'east', dx: 1, dy: 0, wall: 1, opposite: 3 },
  { name: 'south', dx: 0, dy: 1, wall: 2, opposite: 0 },
  { name: 'west', dx: -1, dy: 0, wall: 3, opposite: 1 },
];

export function generateMaze(cols, rows, loops, rng) {
  const cells = [];
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++)
      cells.push({ x, y, walls: [true, true, true, true], visited: false });
  const at = (x, y) => (x < 0 || y < 0 || x >= cols || y >= rows ? null : cells[y * cols + x]);
  const stack = [at(0, 0)];
  stack[0].visited = true;
  while (stack.length) {
    const cur = stack[stack.length - 1];
    const options = DIRS.filter((d) => { const n = at(cur.x + d.dx, cur.y + d.dy); return n && !n.visited; });
    if (!options.length) { stack.pop(); continue; }
    const dir = options[Math.floor(rng() * options.length)];
    const next = at(cur.x + dir.dx, cur.y + dir.dy);
    cur.walls[dir.wall] = false;
    next.walls[dir.opposite] = false;
    next.visited = true;
    stack.push(next);
  }
  // Knock a few extra walls down so a shade can be dodged, not just fled.
  for (let i = 0; i < loops; i++) {
    const cell = cells[Math.floor(rng() * cells.length)];
    const dir = DIRS[Math.floor(rng() * 4)];
    const next = at(cell.x + dir.dx, cell.y + dir.dy);
    if (next) { cell.walls[dir.wall] = false; next.walls[dir.opposite] = false; }
  }
  return { cols, rows, cells, at };
}

export function openNeighbours(maze, cell) {
  const out = [];
  for (const dir of DIRS) {
    if (cell.walls[dir.wall]) continue;
    const next = maze.at(cell.x + dir.dx, cell.y + dir.dy);
    if (next) out.push({ cell: next, dir });
  }
  return out;
}

// Breadth-first distances + parents from a start cell: the one search that
// powers star placement, click-to-walk, the hint trail and shade patrols.
export function searchFrom(maze, start) {
  const dist = new Map([[start, 0]]);
  const parent = new Map();
  const queue = [start];
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    for (const { cell: next } of openNeighbours(maze, cur)) {
      if (dist.has(next)) continue;
      dist.set(next, dist.get(cur) + 1);
      parent.set(next, cur);
      queue.push(next);
    }
  }
  return { dist, parent };
}

export function pathBetween(maze, from, to) {
  if (from === to) return [from];
  const { parent, dist } = searchFrom(maze, from);
  if (!dist.has(to)) return [];
  const path = [to];
  while (path[path.length - 1] !== from) path.push(parent.get(path[path.length - 1]));
  return path.reverse();
}

// Exit = farthest cell from the entrance; stars = far dead ends spread apart.
export function placeExitAndStars(maze, entrance, starCount, rng) {
  const { dist } = searchFrom(maze, entrance);
  const byFar = maze.cells.slice().sort((a, b) => dist.get(b) - dist.get(a));
  const exit = byFar[0];
  const deadEnds = shuffled(
    maze.cells.filter((c) => c !== entrance && c !== exit && c.walls.filter(Boolean).length === 3),
    rng,
  ).sort((a, b) => dist.get(b) - dist.get(a));
  const stars = [];
  for (const candidate of deadEnds) {
    if (stars.length >= starCount) break;
    if (stars.every((s) => Math.abs(s.x - candidate.x) + Math.abs(s.y - candidate.y) >= 6)) stars.push(candidate);
  }
  for (const candidate of byFar) {
    if (stars.length >= starCount) break;
    if (candidate !== entrance && candidate !== exit && !stars.includes(candidate)) stars.push(candidate);
  }
  return { exit, stars };
}
