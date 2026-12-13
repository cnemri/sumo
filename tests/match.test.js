import test from 'node:test'
import assert from 'node:assert/strict'
import { Match, limit } from '../src/match.js'

const dt = 1 / 120
const still = { x: 0, z: 0 }
function advance(match, seconds, input = still) {
  for (let i = 0; i < Math.round(seconds / dt); i++) match.update(dt, input)
}
function duel(events = []) {
  const m = new Match(
    (event) => events.push(event),
    () => 0.52,
  )
  m.begin()
  m.cpu = () => still
  return m
}

test('the opening scene waits for the player', () => {
  const game = new Match()
  advance(game, 61)
  assert.equal(game.phase, 'ready')
  assert.equal(game.time, 60)
})

test('a push only strikes once and uses stamina even when it misses', () => {
  const events = []
  const game = duel(events)
  advance(game, 0.4, { ...still, push: true })
  const [a, b] = game.players
  assert.equal(a.stamina, 83)
  assert.equal(events.includes('hit'), false)
  b.x = a.x + 2.3
  advance(game, 0.6)
  advance(game, 0.4, { ...still, push: true })
  assert.equal(events.filter((e) => e === 'hit').length, 1)
  assert.ok(b.vx > 0)
  advance(game, 2)
  assert.equal(a.stamina, 100)
})

test('bracing at impact counters a charge, holding brace absorbs it', () => {
  for (const early of [false, true]) {
    const events = []
    const game = duel(events)
    game.cpu = () => ({ ...still, brace: early || game.elapsed > 0.2 })
    if (early) advance(game, 0.45)
    advance(game, 0.4, { ...still, charge: true })
    assert.ok(events.includes(early ? 'block' : 'counter'))
    if (!early) assert.ok(game.players[0].vx < 0)
  }
})

test('simultaneous push attempts recoil in opposite directions', () => {
  const game = duel()
  game.players[1].x = 0.3
  game.cpu = () => ({ ...still, push: true })
  advance(game, 0.12, { ...still, push: true })
  assert.ok(game.players[0].vx < 0)
  assert.ok(game.players[1].vx > 0)
})

test('a ring out awards one point, two points finish the match, rematch resets scores', () => {
  const game = duel()
  for (let round = 1; round <= 3; round++) {
    const loser = round % 2
    game.players[loser].z = limit + 0.1
    advance(game, 1)
    assert.equal(game.phase, 'result')
    assert.equal(game.result.final, round === 3)
    assert.equal(game.result.winner, 1 - loser)
    assert.equal(game.score[0] + game.score[1], round)
    game.begin()
  }
  assert.equal(game.round, 1)
  assert.deepEqual(game.score, [0, 0])
})

test('the time limit awards the round to the wrestler closer to center', () => {
  const game = duel()
  game.players[1].z = 1
  game.time = 0.01
  advance(game, 0.1)
  assert.deepEqual(game.result, { final: false, reason: 'Center control', winner: 0 })
})

test('the CPU can win and can be beaten by moving and attacking', () => {
  for (const fight of [true, false]) {
    const game = new Match(
      () => {},
      () => 0.4,
    )
    game.begin()
    for (let i = 0; i < 60 * 120 + 1 && game.phase === 'fight'; i++) {
      const [a, b] = game.players
      const x = b.x - a.x,
        z = b.z - a.z
      const d = Math.hypot(x, z)
      game.update(
        dt,
        fight ? { x: x / d, z: z / d, charge: d > 3, push: d < 2.8, brace: b.action === 'push' } : still,
      )
    }
    assert.equal(game.result.winner, fight ? 0 : 1)
  }
})
