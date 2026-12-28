export const COLS = 15, ROWS = 11

export const directions = {
  up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0],
}

export function newGame() {
  return {
    phase: 'ready', facing: 'right', turns: [], score: 0,
    snake: [[8, 5], [7, 5], [6, 5], [6, 4], [6, 3], [5, 3], [4, 3], [3, 3], [3, 4], [3, 5], [3, 6], [3, 7], [2, 7]],
    apple: [11, 5],
  }
}

export const interval = game => Math.max(92, 240 - 12 * Math.floor(game.score / 30))
export const same = (a, b) => a[0] === b[0] && a[1] === b[1]

export function turn(game, dir) {
  if (!['running', 'ready'].includes(game.phase) || game.turns.length >= 2) return false
  const previous = game.turns.at(-1) ?? game.facing
  // Perpendicular turns only, including when two inputs arrive in one tick.
  if (directions[previous][0] * directions[dir][0] + directions[previous][1] * directions[dir][1]) return false
  game.turns.push(dir)
  return true
}

function spawn(snake, random) {
  const occupied = new Set(snake.map(([x, y]) => y * COLS + x))
  const free = COLS * ROWS - occupied.size
  if (!free) return null
  let choice = Math.floor(random() * free)
  for (let i = 0; i < COLS * ROWS; ++i) {
    if (!occupied.has(i) && choice-- === 0) return [i % COLS, Math.floor(i / COLS)]
  }
}

export function step(game, random = Math.random) {
  if (game.phase !== 'running') return
  const dir = game.turns.shift() ?? game.facing
  const [dx, dy] = directions[dir]
  const [x, y] = game.snake[0]
  const next = [x + dx, y + dy]
  const eats = same(next, game.apple)
  const wall = next[0] < 0 || next[0] >= COLS || next[1] < 0 || next[1] >= ROWS
  // The last cell is free on the same tick that the tail leaves it.
  const length = game.snake.length - Number(!eats)
  const hit = game.snake.some((part, i) => i < length && same(part, next))
  if (wall || hit) {
    game.phase = 'lost'
    return wall ? 'wall' : 'self'
  }
  game.facing = dir
  game.snake = [next, ...game.snake.slice(0, length)]
  if (!eats) return 'move'
  game.score += 10
  game.apple = spawn(game.snake, random)
  if (!game.apple) game.phase = 'won'
  return 'eat'
}
