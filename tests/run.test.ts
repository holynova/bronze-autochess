import assert from 'node:assert/strict'
import test from 'node:test'
import {
  newGame,
  buy,
  move,
  sell,
  reroll,
  resolveRound,
  continueRun,
  choose,
  answer,
  decode,
  opponents,
  cap,
} from '../src/game.ts'
import { traits } from '../src/catalog.ts'
test('开局买鼎合成，买匜和盘完成两组搭配', () => {
  const g = newGame(9)
  assert.equal(buy(g, 0).star, 2)
  assert.equal(g.pieces.filter((u) => u.kind === 'ding').length, 1)
  const before = g.gold
  assert(buy(g, 0).error)
  assert.equal(g.gold, before)
  buy(g, 1)
  buy(g, 2)
  assert.deepEqual(
    traits(g.pieces).active.map((p) => p.name),
    ['有饭有肉', '沃盥之礼'],
  )
  assert.equal(g.pieces.filter((u) => u.slot < 15).length, 5)
  assert.equal(g.seen.yi, 1)
  const id = g.pieces.find((p) => p.kind === 'yi')!.id
  move(g, id, 15)
  assert.deepEqual(
    traits(g.pieces).active.map((p) => p.name),
    ['有饭有肉'],
  )
  move(g, id, 2)
  assert.equal(g.pieces.find((p) => p.kind === 'ding')!.slot, 15)
  sell(g, id)
  assert.equal(g.gold, before - 2)
})
test('无空位时仍可三合一，两个二星加第三个二星自动升至三星', () => {
  const g = newGame(9)
  g.pieces = [0, 1, 2, 3, 4, 15, 16, 17, 18, 19].map((slot, i) => ({
    slot,
    kind: i < 4 ? 'ding' : 'gui',
    star: i < 2 ? 2 : 1,
    id: 'x' + i,
  }))
  assert(buy(g, 1).error)
  const result = buy(g, 0)
  assert.equal(result.star, 3)
  assert.equal(g.pieces.length, 7)
  assert.equal(g.pieces.find((p) => p.kind === 'ding')?.star, 3)
  assert.equal(g.seen.ding, 3)
})
test('锁定奖励，过关选强化，十轮通关，保留图鉴', () => {
  const g = newGame(42)
  for (let i = 1; i <= 10; i++) {
    assert.equal(g.round, i)
    assert.equal(g.phase, 'prepare')
    assert.ok(opponents(i).length > 0)
    assert(cap(i) >= 5)
    resolveRound(g, true)
    const after = g.gold
    resolveRound(g, true)
    assert.equal(g.gold, after)
    assert(buy(g, 0).error)
    if (i === 10) break
    continueRun(g)
    if (g.phase === 'quiz') {
      const q = g.question!
      answer(g, q.target)
      answer(g, q.target)
      assert.equal(g.gold, after + 1)
      continueRun(g)
    }
    if (g.phase === 'choice') choose(g, 'spring')
    assert.deepEqual(decode(JSON.stringify(g)), g)
  }
  assert.equal(g.phase, 'end')
  assert.equal(g.boon, 'spring')
  assert.equal(g.wins, 10)
})
test('金币不足、坏存档、战败', () => {
  const g = newGame(2)
  g.gold = 0
  assert(reroll(g))
  assert(buy(g, 0).error)
  assert.equal(decode('{"round":1}'), null)
  assert.equal(decode('oops'), null)
  g.hp = 1
  resolveRound(g, false)
  assert.equal(g.phase, 'end')
  assert.equal(g.hp, 0)
})

test('最后一件器灵无法卖掉，买过的卡不会重复扣钱', () => {
  const g = newGame(90)
  for (const u of [...g.pieces]) sell(g, u.id)
  assert.equal(g.pieces.length, 1)
  const id = g.pieces[0].id
  assert.equal(sell(g, id), 0)
  assert.equal(move(g, id, 2), undefined)
  buy(g, 2)
  const after = structuredClone(g)
  assert.ok(buy(g, 2).error)
  assert.deepEqual(g, after)
})

test('满员时备战席只能换位，不能挤进第六人', () => {
  const g = newGame(6)
  buy(g, 1)
  buy(g, 2)
  assert.ok(move(g, 'p4', 4))
  assert.equal(g.pieces.find((u) => u.id === 'p4')!.slot, 15)
  assert.equal(move(g, 'p4', 6), undefined)
  assert.equal(g.pieces.find((u) => u.id === 'p2')!.slot, 15)
  assert.equal(g.pieces.find((u) => u.id === 'p4')!.slot, 6)
})

test('答错、跳过、读档都不会重复领钱', () => {
  const g = newGame(99)
  resolveRound(g, true)
  continueRun(g)
  const question = g.question!
  const wrong = question.options.find((k) => k !== question.target)!
  const before = g.gold
  answer(g, wrong)
  const loaded = decode(JSON.stringify(g))!
  answer(loaded, question.target)
  assert.equal(loaded.correct, 0)
  assert.equal(loaded.gold, before)
  continueRun(loaded)
  assert.equal(loaded.round, 2)
  resolveRound(loaded, true)
  continueRun(loaded)
  resolveRound(loaded, true)
  continueRun(loaded)
  const gold = loaded.gold
  assert.equal(loaded.question!.mode, 'photo')
  continueRun(loaded)
  assert.equal(loaded.gold, gold)
  assert.equal(loaded.round, 4)
})

test('存档拒绝非法关卡、棋格、奖励和答题选项', () => {
  const g = newGame(12)
  const bad = (change: object) => assert.equal(decode(JSON.stringify({ ...g, ...change })), null)
  bad({ round: 11 })
  bad({ phase: 'choice', round: 10 })
  bad({ highlights: [{ kind: 'ding', casts: 2, value: '<b>' }] })
  bad({ pieces: [...g.pieces, { ...g.pieces[0], id: 'p4' }] })
  bad({ pieces: [] })
  bad({ shop: [null, null, null] })
  bad({
    phase: 'quiz',
    lastWin: true,
    question: { options: ['yi', 'pan', 'pan'], target: 'yi', mode: 'use' },
  })
})
