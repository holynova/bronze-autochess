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
    kinds: ['jian', 'yan', 'li', 'fu', 'zhong', 'gui'],
    slots: [2, 8, 6, 3, 11, 13],
    title: '钟鸣开宴',
    guide: '鉴反弹攻击，甗喷蒸汽。簠分成两半，编钟加快攻速。',
  },
  '3': {
    round: 8,
    boon: 'music',
    kinds: ['you', 'hu', 'sword', 'gu', 'he', 'dou'],
    slots: [2, 1, 8, 6, 13, 11],
    title: '流霞剑阵',
    guide: '方卣撑盾，壶撞晕敌人，剑追击残血。觚连击，盉和豆照顾队友。',
  },
  '4': {
    round: 8,
    boon: 'music',
    kinds: ['bo', 'jia', 'yue', 'mao', 'shao', 'gou'],
    slots: [2, 0, 4, 5, 9, 12],
    title: '礼乐出征',
    guide: '镈震晕一片，斝点燃前排。钺破盾，矛连刺，勺和带钩护住伤员。',
  },
  '5': {
    round: 8,
    boon: 'music',
    kinds: ['xiong', 'ma', 'yang', 'nu', 'lu', 'lian'],
    slots: [2, 0, 4, 5, 9, 12],
    title: '汉风车马',
    guide: '熊镇撑盾，铜马踏击。弩托瞄准远敌，博山炉点燃一片，奁守护队友。',
  },
  '6': {
    round: 8,
    boon: 'music',
    kinds: ['pushou', 'niu', 'bixie', 'jing', 'chan', 'xue'],
    slots: [2, 0, 4, 5, 9, 12],
    title: '瑞兽巡门',
    guide: '铺首锁敌，卧牛顶撞，辟邪扑向强敌。葡萄镜反射攻击，铜蟾疗伤。',
  },
  '7': {
    round: 8,
    boon: 'music',
    kinds: ['xiang', 'yin', 'kou', 'long', 'ti', 'ji'],
    slots: [2, 0, 4, 5, 9, 12],
    title: '双龙逐珠',
    guide: '宝象护阵，狮钮印压制充能。双龙镜夹击，提梁壶注水，祭器鼓舞全队。',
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
