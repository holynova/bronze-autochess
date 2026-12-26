import { test } from 'node:test'
import assert from 'node:assert/strict'
import { kinds } from '../src/model.ts'
import { coreKinds, collected, lessons, classmates } from '../src/learning.ts'
import { history } from '../src/history.ts'
import { newGame, resolveRound, continueRun, choose, opponents, decode, answer } from '../src/game.ts'
import { simulate } from '../src/battle.ts'
import { squads, practiceGame, type Squad } from '../src/practice.ts'
import { catalog, pairs } from '../src/catalog.ts'
import { museum } from '../src/museum.ts'
import { readFileSync } from 'node:fs'

test('入门器物只出现一次，图鉴、对照和羁绊不引入冷门器物', () => {
  assert.equal(coreKinds.length, 15)
  assert.equal(new Set(coreKinds).size, coreKinds.length)
  assert.equal(lessons.length, 5)
  for (const k of coreKinds) {
    assert.equal(classmates(k).length, 2)
    assert(classmates(k).every((o) => coreKinds.includes(o) && o !== k))
  }
  assert(pairs.every((p) => coreKinds.includes(p.a) && coreKinds.includes(p.b)))
  assert(!coreKinds.some((k) => ['xue', 'nu', 'kou', 'xiong', 'bo', 'ji'].includes(k)))
  const credits = readFileSync('public/credits.txt', 'utf8')
  for (const k of kinds) assert(credits.includes(museum[k].link))
  for (const [era, story, link] of history) assert(era && story && new URL(link).protocol === 'https:')
})

test('十轮商店、题目和干扰选项均限入门范围，旧收藏不影响计数', () => {
  for (let seed = 0; seed < 100; seed++) {
    const g = newGame(seed, {
      seen: Object.fromEntries(kinds.map((k) => [k, 2])),
      victories: 1,
      correct: 0,
    })
    assert.equal(collected(g.seen), 15)
    for (let round = 1; round <= 10; round++) {
      assert.equal(g.round, round)
      assert(g.shop.every((o) => coreKinds.includes(o.kind)))
      resolveRound(g, true)
      if (round === 10) break
      continueRun(g)
      if (g.question) {
        const q = g.question
        assert(q.options.every((o) => coreKinds.includes(o)))
        assert.equal(new Set(q.options).size, 3)
        if (q.mode !== 'hear') assert(classmates(q.target).some((other) => q.options.includes(other)))
        continueRun(g)
      }
      if (g.phase === 'choice') choose(g, 'music')
    }
  }
})

test('兼容旧队伍，已答的冷门题不重复发钱，未答的换入门题', () => {
  const g = newGame(42)
  g.pieces[1].kind = 'xue'
  g.seen.xue = 3
  g.shop[1].kind = 'nu'
  const loaded = decode(JSON.stringify(g))!
  assert.deepEqual(loaded.pieces, g.pieces)
  assert.equal(loaded.seen.xue, 3)
  assert.equal(collected(loaded.seen), 3)
  assert(loaded.shop.every((o) => coreKinds.includes(o.kind)))
  resolveRound(g, true)
  continueRun(g)
  g.question = { mode: 'use', options: ['nu', 'xue', 'ding'], target: 'xue' }
  const current = decode(JSON.stringify(g))!
  assert.equal(current.phase, 'quiz')
  assert(current.question!.options.every((k) => coreKinds.includes(k)))
  answer(g, 'xue')
  const next = decode(JSON.stringify(g))!
  assert.equal(next.phase, 'prepare')
  assert.equal(next.round, 2)
  assert.equal(next.gold, g.gold)
  assert.equal(next.correct, 1)
  assert.deepEqual(newGame(10, next).seen, next.seen)
})

test('入门阵容每件器灵都能施放技能，生命与充能不越界', () => {
  for (const key of Object.keys(squads)) {
    const g = practiceGame(key as Squad)
    const r = simulate({ blue: g.pieces, red: opponents(g.round), round: g.round, boon: g.boon })
    for (const p of g.pieces) {
      assert(
        r.events.some((e) => e.from === p.id && e.effect === 'skill' && e.label === catalog[p.kind].skill),
        p.kind,
      )
    }
    for (const frame of r.frames)
      for (const u of frame.units) {
        assert(u.charge >= 0 && u.charge <= 1 && u.hp >= 0 && u.hp <= u.maxHp && u.shield >= 0, u.kind)
      }
  }
})

test('归档角色仍可在旧对局中正常战斗', () => {
  for (const [kind, action] of Object.entries({
    jia: 'burn',
    bo: 'stun',
    xiong: 'shield',
    lu: 'burn',
    lian: 'heal',
    pushou: 'shield',
    bixie: 'stun',
    chan: 'heal',
    xue: 'haste',
    ti: 'heal',
    kou: 'stun',
  })) {
    const g = newGame(0)
    const k = kinds.find((k) => k === kind)!
    g.pieces[0].kind = k
    g.pieces[0].star = 3
    const r = simulate({ blue: g.pieces, red: opponents(5), round: 5 })
    assert(
      r.events.some((e) => e.from === 'p1' && e.effect === action),
      kind + ' ' + action,
    )
  }
})
