import { catalog } from '../src/catalog.ts'
import { cap, onField } from '../src/game.ts'

export function purchase(g, sixth = 'ge') {
  const kinds = ['ding', 'gui', 'yi', 'pan', 'zun', sixth]
  const slots = onField(g).length < cap(g.round) || g.pieces.filter((p) => p.slot >= 15).length < 5
  const sale = g.shop.flatMap(({ kind: k, sold }, i) => {
    if (sold || !kinds.includes(k) || catalog[k].cost > g.gold) return []
    const pieces = g.pieces.filter((p) => p.kind === k)
    const copies = pieces.filter((p) => p.star === 1).length
    if (pieces.some((p) => p.star >= 2) || (!slots && copies < 2)) return []
    const rank = (copies === 2 ? 50 : copies === 0 ? 20 : 10) - kinds.indexOf(k)
    return [{ i, rank }]
  })
  return sale.sort((a, b) => b.rank - a.rank)[0]?.i
}
export function benchMove(g) {
  const deployed = onField(g)
  const extra = g.pieces.find((u) => u.slot >= 15 && !deployed.some((p) => p.kind === u.kind))
  if (!extra || deployed.length >= cap(g.round)) return
  const slot = [3, 1, 4, 0, 7, 10, 14, 11, 13].find((n) => !deployed.some((p) => p.slot === n))
  if (slot !== undefined) return { id: extra.id, slot }
}
