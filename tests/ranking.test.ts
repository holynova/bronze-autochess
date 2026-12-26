import test from 'node:test'
import assert from 'node:assert/strict'
import { simulate } from '../src/battle.ts'
import { battleRanks } from '../src/ranking.ts'
import { buy, decode, newGame, opponents, reroll } from '../src/game.ts'
import { practiceGame, squads } from '../src/practice.ts'
import { coreKinds as kinds } from '../src/learning.ts'

test('只计已经发生的有效数值，分身归入本体，同名两件分列，阵亡不清零', () => {
  const r = simulate({
    blue: [
      { id: 'a', kind: 'fu', star: 1, slot: 2 },
      { id: 'b', kind: 'fu', star: 1, slot: 1 },
      { id: 'c', kind: 'fu', star: 1, slot: 15 },
    ],
    red: opponents(1),
    round: 1,
  })
  const ranks = battleRanks(r.frames[0].units)
  assert.deepEqual(
    ranks.sorted('damage').map((v) => v.id),
    ['b', 'a'],
  )
  assert.equal(ranks.sorted('damage')[0].damage, 0)
  ranks.record({ at: 100, effect: 'bolt', from: 'a', to: 'r', amount: 33 })
  ranks.record({ at: 110, effect: 'hit', from: 'b', to: 'r', amount: 40 })
  assert.equal(ranks.sorted('damage')[0].id, 'b')
  ranks.record({ at: 120, effect: 'reflect', from: 'a-lid', to: 'r', amount: 12 })
  ranks.record({ at: 200, effect: 'burn', from: 'r', to: 'a-lid', amount: 9 })
  ranks.record({ at: 220, effect: 'shield', from: 'b', to: 'a', amount: 17 })
  ranks.record({ at: 250, effect: 'heal', from: 'a-lid', to: 'b', amount: 14 })
  ranks.record({ at: 260, effect: 'cleanse', from: 'a', to: 'b', amount: 1 })
  ranks.record({ at: 270, effect: 'ko', from: 'r', to: 'a' })
  assert.deepEqual(ranks.sorted('damage')[0], {
    id: 'a',
    slot: 2,
    damage: 45,
    taken: 9,
    heal: 14,
    shield: 0,
  })
  assert.equal(ranks.sorted('shield')[0].shield, 17)
  assert.equal(ranks.sorted('taken')[0].id, 'a')
  assert.equal(ranks.sorted('heal')[0].id, 'a')
})

test('第三套阵容的六件器灵都能释放技能，累计伤害、治疗与剩余生命相符', () => {
  const g = practiceGame('3')
  const r = simulate({ blue: g.pieces, red: opponents(g.round), round: g.round, boon: g.boon })
  const ranks = battleRanks(r.frames[0].units)
  for (const e of r.events) ranks.record(e)
  const rows = ranks.sorted('damage')
  for (const row of rows) {
    assert(r.events.some((e) => e.from === row.id && e.effect === 'skill'))
    assert(row.damage > 0)
  }
  assert(rows.find((v) => v.id === 'p1')!.shield > 0)
  assert(rows.find((v) => v.id === 'p5')!.heal > 0)
  const total = (frame: number, side: string) =>
    r.frames[frame].units.filter((u) => u.side === side).reduce((n, u) => n + u.hp, 0)
  const last = r.frames.length - 1
  assert.equal(
    rows.reduce((n, u) => n + u.taken - u.heal, 0),
    total(0, 'blue') - total(last, 'blue'),
  )
  const enemyHealing = r.events
    .filter((e) => e.effect === 'heal' && !rows.some((u) => u.id === e.from))
    .reduce((n, e) => n + (e.amount ?? 0), 0)
  assert.equal(
    rows.reduce((n, u) => n + u.damage, 0),
    total(0, 'red') + enemyHealing - total(last, 'red'),
  )
})

test('试招覆盖全图鉴，新增器灵可刷出、三合一并读档', () => {
  assert.deepEqual([...new Set(Object.values(squads).flatMap((s) => s.kinds))].sort(), [...kinds].sort())
  const shop = newGame(101)
  const offered = new Set()
  for (let i = 0; i < 300; i++) {
    shop.gold = 10
    reroll(shop)
    shop.shop.forEach((o) => offered.add(o.kind))
  }
  assert.equal(offered.size, kinds.length)
  for (const kind of kinds) {
    assert(offered.has(kind))
    const g = newGame(98)
    g.pieces = []
    g.gold = 12
    g.shop = [0, 1, 2].map(() => ({ kind, sold: false }))
    for (let i = 0; i < 3; i++) buy(g, i)
    const restored = decode(JSON.stringify(g))
    assert.equal(restored?.seen[kind], 2)
    assert.equal(restored?.pieces.filter((p) => p.kind === kind).length, 1)
  }
})
