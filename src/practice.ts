import { newGame, type Game } from './game.ts'
import type { Kind } from './model.ts'

export const squads = {
  '1': {
    round: 10,
    boon: 'spring',
    kinds: ['ding', 'pan', 'ge', 'jue', 'yi', 'zun'],
    slots: [2, 1, 3, 9, 11, 13],
    title: '破阵突袭',
    guide: '鼎扛伤，戈横扫，爵突袭后排。匜浇水，盘接水护阵。',
  },
  '2': {
    round: 8,
    boon: 'music',
    kinds: ['ding', 'yan', 'li', 'dou', 'zhong', 'gui'],
    slots: [2, 8, 6, 3, 11, 13],
    title: '钟鸣鼎食',
    guide: '鼎煮肉，鬲煮粥，甗蒸食物。簋盛饭，豆盛菜，编钟奏乐。',
  },
  '3': {
    round: 8,
    boon: 'music',
    kinds: ['pan', 'hu', 'sword', 'mao', 'yi', 'jing'],
    slots: [2, 0, 4, 6, 12, 8],
    title: '洗漱与整装',
    guide: '匜浇水，盘接水，铜镜照面。看清矛的长锋和剑的双刃。',
  },
} as const

export type Squad = keyof typeof squads
export function practiceGame(key: Squad): Game {
  const squad = squads[key]
  const g = newGame(0)
  g.round = squad.round
  g.boon = squad.boon
  g.serial = squad.kinds.length
  g.seen = {}
  g.pieces = squad.kinds.map((kind: Kind, i) => {
    const star = i === 0 ? 3 : 2
    g.seen[kind] = star
    return { id: 'p' + (i + 1), kind, star, slot: squad.slots[i] }
  })
  g.shop = []
  return g
}
