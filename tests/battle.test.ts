import test from 'node:test'
import assert from 'node:assert/strict'
import { buy, newGame, opponents } from '../src/game.ts'
import { summarize } from '../src/summary.ts'
import { simulate } from '../src/battle.ts'
import { kinds, type Kind, type Match, type Star } from '../src/model.ts'

function setup(k: Kind[], star: Star = 1): Match {
  return {
    blue: k.map((kind, i) => ({ id: 'a' + i, kind, slot: [2, 6, 8, 12, 10, 14][i], star })),
    red: [
      { id: 'r', kind: 'red-ding', slot: 2, star: 2 },
      { id: 'b', kind: 'red-gu', slot: 6, star: 1 },
    ],
    round: 4,
  }
}
test('鼎煮肉回血，簋加速，一起供餐有额外治疗', () => {
  const alone = simulate(setup(['ding']))
  assert(alone.events.some((e) => e.effect === 'heal' && e.from === 'a0' && e.amount! > 0))
  assert(!alone.events.some((e) => e.effect === 'combo'))
  const duo = simulate(setup(['ding', 'gui']))
  assert(duo.events.some((e) => e.effect === 'haste' && e.from === 'a1'))
  assert(duo.events.some((e) => e.label === '有饭有肉'))
})
test('匜灭火，盘承水，移走盘就不再触发全队水盾', () => {
  const duo = simulate(setup(['pan', 'yi']))
  assert(duo.events.some((e) => e.effect === 'burn'))
  assert(duo.events.some((e) => e.effect === 'cleanse' && e.to === 'a0'))
  assert(duo.events.some((e) => e.effect === 'shield' && e.to === 'a1'))
  assert(duo.events.some((e) => e.label === '沃盥之礼'))
  assert(!simulate(setup(['yi'])).events.some((e) => e.effect === 'shield' && e.to === 'a0'))
})
test('回放可重现，战斗不修改布阵，战斗有时限', () => {
  const m = setup(['ding', 'gui', 'yi', 'pan'])
  const copy = structuredClone(m)
  const result = simulate(m)
  assert.deepEqual(m, copy)
  assert.deepEqual(simulate(m), result)
  assert.ok(result.won)
  assert(result.duration <= 30000)
  assert.equal(result.frames[0].units.length, 6)
  assert(result.events.every((e, i, all) => !i || all[i - 1].at <= e.at))
  assert(
    result.frames.every((f) =>
      f.units.every((u) => u.hp >= 0 && u.hp <= u.maxHp && u.charge >= 0 && u.charge <= 1),
    ),
  )
})
test('每件器物都有自己的技能，簠额外分身', () => {
  for (const k of kinds) {
    const r = simulate(setup([k], 2))
    assert.ok(
      r.events.some((e) => e.effect === 'skill' && e.from === 'a0'),
      k,
    )
    if (k === 'fu') assert(r.frames.some((f) => f.units.filter((u) => u.side === 'blue').length === 2))
  }
})

test('匜确实洗去第四关已点燃的火，盘随即为全队撑盾', () => {
  const g = newGame(10)
  for (const i of [0, 1, 2]) buy(g, i)
  const report = simulate({ blue: g.pieces, red: opponents(4), round: 4 })
  const clear = report.events.find((e) => e.effect === 'cleanse' && e.amount === 1)!
  assert.ok(clear)
  const before = report.frames.find((f) => f.at === clear.at - 100)!
  const after = report.frames.find((f) => f.at === clear.at)!
  assert.ok(before.units.find((u) => u.id === clear.to)!.burning)
  assert.ok(!after.units.find((u) => u.id === clear.to)!.burning)
  assert.ok(after.units.filter((u) => u.side === 'blue').every((u) => u.shield > 0))
  const [yi, pan] = summarize(g.pieces, report.events, 4)
  assert.equal(yi.kind, 'yi')
  assert.equal(yi.value, report.events.filter((e) => e.effect === 'cleanse' && e.amount === 1).length)
  assert.ok(pan.value > 0)
})

test('加成只给己方，敌方的方鼎不会分享水器护盾', () => {
  const m = setup(['pan', 'yi'])
  const report = simulate(m)
  const shield = report.events.find((e) => e.from === 'r' && e.effect === 'shield')!
  assert.ok(shield)
  assert.equal(shield.amount, Math.round(46 * 1.72))
})

test('只计算上阵单位，分身、死亡和位移不会重复占格', () => {
  for (let round = 1; round <= 10; round++) {
    const blue = setup(['ding', 'fu', 'yan', 'jue', 'yi', 'pan'], 2).blue
    blue.push({ id: 'benched', kind: 'li', slot: 15, star: 3 })
    const report = simulate({ blue, red: opponents(round), round })
    for (const frame of report.frames) {
      const occupied = new Set()
      for (const u of frame.units) {
        assert.ok(u.x >= 0 && u.x <= 4 && u.y >= 0 && u.y <= 5)
        assert.notEqual(u.id, 'benched')
        assert.ok(!occupied.has(u.x + u.y * 5))
        occupied.add(u.x + u.y * 5)
      }
    }
  }
})

test('鼎的治疗随星级扩大，三星额外为所有伙伴加盾', () => {
  for (const star of [1, 2, 3] as const) {
    const m = setup(['ding', 'zun', 'ge', 'pan'], star)
    const events = simulate(m).events
    const first = events.find((e) => e.from === 'a0' && e.effect === 'skill')!
    const casts = events.filter((e) => e.at === first.at && e.from === 'a0')
    assert.equal(casts.filter((e) => e.effect === 'heal').length, [0, 1, 3, 4][star])
    assert.equal(casts.filter((e) => e.effect === 'shield').length, star === 3 ? 4 : 0)
  }
})

test('爵的后排突袭和鸮尊的齐射都会触发酒器满堂', () => {
  const { events } = simulate(setup(['ding', 'jue', 'zun']))
  for (const [caster, partner] of [
    ['a1', 'a2'],
    ['a2', 'a1'],
  ]) {
    const first = events.find((e) => e.effect === 'skill' && e.from === caster)!
    assert.ok(
      events.some(
        (e) =>
          e.at === first.at &&
          e.effect === 'combo' &&
          e.from === caster &&
          e.to === partner &&
          e.label === '酒器满堂',
      ),
    )
  }
  const strike = events.find((e) => e.effect === 'hit' && e.from === 'a1' && e.amount! > 50)
  assert.equal(strike?.to, 'b')
  assert.equal(strike?.amount, Math.round(115 * 1.3))
  assert.ok(!simulate(setup(['jue'])).events.some((e) => e.label === '酒器满堂'))
})
