import { catalog } from './catalog.ts'
import type { BattleEvent, Kind, Piece } from './model.ts'

export type Highlight = { kind: Kind; casts: number; value: number }

export function summarize(army: Piece[], events: BattleEvent[], round: number): Highlight[] {
  const casters = new Map(army.filter((p) => p.slot < 15).map((p) => [p.id, p.kind]))
  const results = new Map<Kind, Highlight>()
  for (const e of events) {
    const k = casters.get(e.from.replace(/-lid$/, ''))
    if (!k) continue
    const h = results.get(k) ?? { kind: k, casts: 0, value: 0 }
    if (e.effect === 'skill') h.casts++
    if (k === 'yi' && e.effect === 'cleanse') h.value += e.amount ?? 0
    if (['pan', 'you', 'bo', 'pushou', 'xiong', 'xiang', 'gou'].includes(k) && e.effect === 'shield')
      h.value += e.amount ?? 0
    if (k === 'jian' && e.effect === 'reflect') h.value++
    if (['gui', 'zhong', 'xue', 'yang'].includes(k) && e.effect === 'haste') h.value++
    if (['ding', 'li', 'fu', 'he', 'dou', 'lian', 'chan', 'shao', 'ti'].includes(k) && e.effect === 'heal')
      h.value += e.amount ?? 0
    if (
      ['fighter', 'mage', 'assassin'].includes(catalog[k].job) &&
      ['hit', 'bolt', 'burn'].includes(e.effect)
    )
      h.value += e.amount ?? 0
    results.set(k, h)
  }
  const highlights = [...results.values()].filter((h) => h.casts)
  const focus =
    round === 1
      ? ['ding', 'gui']
      : round === 2
        ? ['gui', 'zun']
        : round === 4 || round === 5
          ? ['yi', 'pan']
          : []
  const start = (round - 1) % Math.max(highlights.length, 1)
  const order = [...highlights.slice(start), ...highlights.slice(0, start)]
  const score = (h: Highlight) => (focus.includes(h.kind) ? focus.indexOf(h.kind) : 3)
  return order.sort((a, b) => score(a) - score(b)).slice(0, 2)
}

export function describe(h: Highlight) {
  const n = h.value
  switch (h.kind) {
    case 'yi':
      return '浇水 ' + h.casts + ' 次' + (n ? '，灭火 ' + n + ' 次' : '，为伙伴疗伤')
    case 'you':
      return '合盖固守，护盾 +' + n
    case 'he':
      return '注水疗伤，回血 +' + n
    case 'dou':
      return '分菜加速，回血 +' + n
    case 'pan':
      return '接水护阵，护盾 +' + n
    case 'jian':
      return '水面映照，反击 ' + n + ' 次'
    case 'gui':
      return '分饭，累计加速 ' + n + ' 人次'
    case 'zhong':
      return '奏乐，累计加速 ' + n + ' 人次'
    case 'ding':
      return '煮肉 ' + h.casts + ' 次，回血 +' + n
    case 'li':
      return '熬粥 ' + h.casts + ' 次，回血 +' + n
    case 'fu':
      return '分盛饭食，回血 +' + n
    case 'gou':
    case 'bo':
    case 'pushou':
    case 'xiong':
    case 'xiang':
      return catalog[h.kind].skill + '，护盾 +' + n
    case 'xue':
    case 'yang':
      return catalog[h.kind].skill + '，加速 ' + n + ' 人次'
    case 'ji':
      return '举器行礼，全队充能 ' + h.casts + ' 次'
    case 'chan':
    case 'lian':
    case 'shao':
    case 'ti':
      return catalog[h.kind].skill + '，回血 +' + n
    default:
      return catalog[h.kind].skill + '，伤害 ' + n
  }
}
