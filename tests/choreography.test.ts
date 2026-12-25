import test from 'node:test'
import assert from 'node:assert/strict'
import { choreography } from '../src/choreography.ts'
import { simulate } from '../src/battle.ts'
import { opponents } from '../src/game.ts'
import type { Kind } from '../src/model.ts'

test('出手在前，命中与扣血同步。爵落到后排，对着实际伤害目标出刀', () => {
  const names: Kind[] = ['ding', 'pan', 'ge', 'jue', 'yi', 'zun']
  const report = simulate({
    round: 10,
    red: opponents(10),
    blue: names.map((kind, i) => ({ id: 'p' + i, kind, slot: [2, 1, 3, 9, 11, 13][i], star: 2 })),
  })
  const { strikes } = choreography(report)
  assert.equal(
    strikes.length,
    report.events.filter((e) => ['hit', 'bolt', 'reflect'].includes(e.effect)).length,
  )
  assert.ok(
    strikes.every(
      ({ event, start }, i) => start >= 0 && start < event.at && (!i || start >= strikes[i - 1].start),
    ),
  )
  const leap = strikes.find((s) => s.landing)!
  assert.ok(leap.powered)
  assert.equal(leap.event.from, 'p3')
  const target = report.frames
    .find((f) => f.at === leap.event.at - 100)!
    .units.find((u) => u.id === leap.event.to)!
  assert.equal(target.y, 0)
  assert.ok(Math.hypot(leap.landing!.x - target.x, leap.landing!.y - target.y) <= 1.5)
})
