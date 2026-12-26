import { purchase, benchMove } from './strategy.mjs'
import { simulate } from '../src/battle.ts'
import {
  newGame,
  opponents,
  resolveRound,
  continueRun,
  answer,
  choose,
  buy,
  reroll,
  move,
  onField,
} from '../src/game.ts'

function campaign(seed, sixth, boon, maxRerolls) {
  const g = newGame(seed)
  const history = []
  for (let r = 1; r <= 10; r++) {
    let roll = 0
    if (r === 1) for (let i = 0; i < 3; i++) buy(g, i)
    else
      for (let i = 0; i < 16; i++) {
        const m = benchMove(g)
        if (m) move(g, m.id, m.slot)
        const k = purchase(g, sixth)
        if (k !== undefined) buy(g, k)
        else if (g.gold >= 4 && roll++ < maxRerolls) reroll(g)
        else break
      }
    const m = simulate({ blue: g.pieces, red: opponents(r), round: r, boon: g.boon })
    history.push(m.won ? 1 : 0)
    resolveRound(g, m.won)
    if (g.phase === 'end') break
    continueRun(g)
    if (g.phase === 'quiz') {
      answer(g, g.question.target)
      continueRun(g)
    }
    if (g.phase === 'choice') choose(g, boon)
  }
  return { wins: history, roster: onField(g).map((p) => p.kind + p.star) }
}
const trials = Number(process.argv[2] ?? 30)
for (const sixth of ['ge', 'zhong', 'li', 'yan', 'jing', 'jue', 'dou']) {
  for (const boon of ['music', 'spring', 'feast']) {
    for (const maxRerolls of [0, 2]) {
      const wins = Array(10).fill(0)
      for (let i = 0; i < trials; i++) {
        const s = campaign(i + 1, sixth, boon, maxRerolls)
        s.wins.forEach((w, i) => (wins[i] += w))
      }
      console.log(sixth, boon, 'rerolls', maxRerolls, 'wins per round from', trials, 'runs', wins.join(' '))
    }
  }
}
