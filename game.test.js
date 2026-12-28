import { test } from 'node:test'
import assert from 'node:assert/strict'
import { COLS, ROWS, interval, newGame, step, turn } from './game.js'

const running = () => ({ ...newGame(), phase: 'running' })

test('ready, pause and end states freeze the board', () => {
  for (const phase of ['ready', 'paused', 'lost', 'won']) {
    const game = { ...newGame(), phase }
    step(game)
    assert.deepEqual(game, { ...newGame(), phase })
  }
})

test('first apple grows the snake, awards points and respawns on free grass', () => {
  for (const random of [0, .25, .5, .91, .999999]) {
    const game = running()
    const length = game.snake.length
    assert.equal(step(game), 'move')
    assert.equal(step(game), 'move')
    assert.equal(step(game, () => random), 'eat')
    assert.equal(game.score, 10)
    assert.equal(game.snake.length, length + 1)
    assert.ok(!game.snake.some(p => String(p) === String(game.apple)))
  }
})

test('two quick turns are buffered without an instant reversal', () => {
  const game = running()
  assert.ok(!turn(game, 'left'))
  assert.ok(turn(game, 'up'))
  assert.ok(!turn(game, 'down'))
  assert.ok(turn(game, 'right'))
  assert.ok(!turn(game, 'down'))
  step(game)
  step(game)
  assert.deepEqual(game.snake[0], [9, 4])
})

test('wall and body hits end the run on the last safe tile', () => {
  const game = running()
  for (let i = 0; i < 6; i++) step(game, () => 0)
  assert.equal(step(game), 'wall')
  assert.equal(game.phase, 'lost')
  assert.deepEqual(game.snake[0], [14, 5])
  const loop = running()
  for (const dir of ['up', 'left', 'left']) {
    turn(loop, dir)
    step(loop)
  }
  assert.equal(loop.phase, 'lost')
})

test('the vacating tail is a legal destination', () => {
  const game = { ...running(), snake: [[0, 0], [0, 1], [1, 1], [1, 0]] }
  assert.equal(step(game), 'move')
  assert.deepEqual(game.snake[0], [1, 0])
})

test('a full board wins without an endless search for food', () => {
  const cells = Array.from({length: ROWS * COLS}, (_, i) => {
    const y = Math.floor(i / COLS)
    return [y % 2 ? i % COLS : COLS - i % COLS - 1, y]
  })
  const game = { ...running(), snake: cells.slice(1), apple: cells[0] }
  assert.equal(step(game), 'eat')
  assert.equal(game.phase, 'won')
  assert.equal(game.apple, null)
  assert.equal(game.snake.length, COLS * ROWS)
})

test('speed ramps up but remains playable', () => {
  assert.ok(interval({ score: 30 }) < interval(newGame()))
  assert.equal(interval({ score: 1500 }), 92)
})
