import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { kinds } from '../src/model.ts'
import { simulate } from '../src/battle.ts'
import { newGame, buy, resolveRound, continueRun, opponents, choose, decode } from '../src/game.ts'
import { catalog, pairs } from '../src/catalog.ts'
import { museum, parts } from '../src/museum.ts'

import { clips } from '../src/soundbank.ts'
import { actions, duos, effects, strikes, projectile, type Cue } from '../src/cues.ts'

test('十八件器灵和六组搭配都有各自的拟音，播放器不含人声', () => {
  for (const k of kinds) {
    assert(existsSync('public/art/' + k + '.webp'), k)
    assert(effects[k].length > 0)
    for (const prop of ['pinyin', 'name', 'fact', 'use', 'skill'] as const)
      assert(catalog[k][prop].length > 0)
  }
  assert.equal(new Set(Object.values(effects).map((cue) => JSON.stringify(cue))).size, kinds.length)
  for (const pair of pairs) assert(duos[pair.sound].length > 0)
  assert(!existsSync('public/voice'))
  assert.doesNotMatch(
    readFileSync('src/audio.ts', 'utf8'),
    /speechSynthesis|SpeechSynthesisUtterance|[.]mp3/,
  )
})

test('每个切片有声音、没有削波和越界，所有拟音都有游戏用途', () => {
  const raw = readFileSync('src/bronze.wav')
  const rate = raw.readUInt32LE(24)
  assert.equal(raw.readUInt16LE(22), 1)
  assert.equal(raw.readUInt16LE(34), 16)
  const sounds: Cue[] = [
    ...Object.values(actions),
    ...Object.values(effects),
    ...Object.values(duos),
    ...strikes,
    projectile,
  ]
  const keys = new Set(sounds.flat().map(([k]) => k))
  assert.deepEqual([...keys].sort(), Object.keys(clips).sort())
  let previous = 0
  for (const key of Object.keys(clips) as (keyof typeof clips)[]) {
    const [from, length] = clips[key]
    const start = Math.round(rate * from)
    const end = start + Math.round(rate * length)
    assert(start >= previous && end * 2 + 44 <= raw.length, key)
    let peak = 0
    for (let i = start; i < end; i++) peak = Math.max(peak, Math.abs(raw.readInt16LE(44 + 2 * i)))
    assert(peak > 2000 && peak < 32000, key)
    assert.equal(raw.readInt16LE(44 + 2 * start), 0)
    assert.equal(raw.readInt16LE(44 + 2 * (end - 1)), 0)
    previous = end
  }
})

test('听用途题选已收集的器物，不把两件水器放在同一道听音题中', () => {
  for (let i = 0; i < 100; i++) {
    const g = newGame(i * 5693, {
      seen: Object.fromEntries(kinds.map((k) => [k, 2])),
      victories: 1,
      correct: 0,
    })
    g.round = 5
    resolveRound(g, true)
    continueRun(g)
    assert.equal(g.question?.mode, 'hear')
    const q = g.question!
    assert(g.seen[q.target])
    assert(q.options.filter((k) => catalog[k].family === '水器').length <= 1)
    assert.equal(new Set(q.options.map((k) => effects[k][0][0])).size, 3)
  }
})
test('图鉴与通关方鼎都有实拍、署名、授权和可点击部位', () => {
  for (const k of [...kinds, 'fangding'] as const) {
    assert(existsSync('public/museum/' + k + '.webp'), k)
    assert(museum[k].credit && museum[k].license)
    assert.equal(new URL(museum[k].link).protocol, 'https:')
    assert.equal(new URL(museum[k].url).protocol, 'https:')
    assert(parts[k].length >= 2)
    for (const [x, y, n, d] of parts[k])
      assert(x >= 0 && x <= 100 && y >= 0 && y <= 100 && n.length && d.length)
  }
})
test('入门题只问本场上阵器灵，首次沃盥考查承水', () => {
  for (let i = 1; i < 50; i++) {
    const g = newGame(i, { seen: { fu: 2, ge: 1 }, correct: 5, victories: 0 })
    if (i % 2) {
      buy(g, 1)
      buy(g, 2)
    }
    resolveRound(g, true)
    continueRun(g)
    if (i % 2) assert.equal(g.question!.target, 'pan')
    else assert(['ding', 'gui', 'zun'].includes(g.question!.target))
  }
})
test('只靠开局阵容会耗尽生命，重开保留收藏而不授予通关奖励', () => {
  const g = newGame(1)
  for (let i = 1; i <= 10; i++) {
    const result = simulate({ round: g.round, blue: g.pieces, red: opponents(g.round), boon: g.boon })
    resolveRound(g, result.won)
    if (g.phase === 'end') break
    continueRun(g)
    if (g.phase === 'quiz') continueRun(g)
    if (g.phase === 'choice') choose(g, 'spring')
  }
  const finished = decode(JSON.stringify(g))!
  assert.equal(finished.phase, 'end')
  assert.equal(finished.hp, 0)
  assert.equal(finished.victories, 0)
  const next = newGame(6, finished)
  assert.equal(next.hp, 100)
  assert.deepEqual(next.seen, finished.seen)
})
