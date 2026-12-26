import { test } from 'node:test'
import assert from 'node:assert/strict'
import { kinds } from '../src/model.ts'
import { chapters, chapterOf, comparisons } from '../src/history.ts'
import { newGame, continueRun, choose, opponents } from '../src/game.ts'
import { simulate } from '../src/battle.ts'
import { squads, practiceGame, type Squad } from '../src/practice.ts'
import { catalog } from '../src/catalog.ts'
import { museum } from '../src/museum.ts'
import { readFileSync } from 'node:fs'

test('每件器灵都有唯一的通史章节、可查的实物与来源', () => {
  assert.deepEqual(chapters.flatMap((c) => c.pieces).sort(), [...kinds].sort())
  const credits = readFileSync('public/credits.txt', 'utf8')
  for (const c of chapters) {
    assert(c.story && c.pieces.length && c.span && c.title)
    assert.equal(new URL(c.source).protocol, 'https:')
    for (const k of c.pieces) {
      assert.equal(chapterOf(k), c)
      assert(credits.includes(museum[k].link))
    }
  }
  for (const [a, b] of comparisons) {
    assert.notEqual(a, b)
    assert.notEqual(museum[a].link, museum[b].link)
  }
})

test('第五至十回合的初始商店按时代推荐，刷新与合成仍可使用全图鉴', () => {
  for (let seed = 0; seed < 25; seed++) {
    const g = newGame(seed)
    for (let round = 5; round <= 10; round++) {
      g.round = round - 1
      g.phase = 'result'
      continueRun(g)
      if (String(g.phase) === 'quiz') continueRun(g)
      if (String(g.phase) === 'choice') choose(g, 'music')
      assert.equal(g.round, round)
      assert(g.shop.some((o) => chapterOf(o.kind).round === round))
    }
  }
})

test('新阵容每件器灵都能在实际演武中施放招式，且生命与充能不越界', () => {
  for (const key of Object.keys(squads).slice(3)) {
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

test('器形和用途在战斗中触发对应效果', () => {
  const examples = {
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
  }
  for (const key of Object.keys(squads).slice(3)) {
    const g = practiceGame(key as Squad)
    const r = simulate({ blue: g.pieces, red: opponents(g.round), round: g.round, boon: g.boon })
    for (const p of g.pieces)
      if (p.kind in examples) {
        const action = examples[p.kind as keyof typeof examples]
        assert(
          r.events.some((e) => e.from === p.id && e.effect === action),
          p.kind + ' ' + action,
        )
      }
  }
})
