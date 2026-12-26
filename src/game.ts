import { coreKinds, classmates } from './learning.ts'
import type { Highlight } from './summary.ts'
import { boons, catalog, salePrice } from './catalog.ts'
import { kinds, type Kind, type Foe, type Piece, type Star, type Boon } from './model.ts'

type Offer = { kind: Kind; sold: boolean }
const offers = (...kinds: Kind[]): Offer[] => kinds.map((kind) => ({ kind, sold: false }))

type Question = { mode: 'use' | 'hear' | 'photo'; target: Kind; options: Kind[]; picked?: Kind }
export type Progress = { seen: Partial<Record<Kind, Star>>; victories: number; correct: number }
export type Game = Progress & {
  v: 1
  phase: 'prepare' | 'result' | 'choice' | 'quiz' | 'end'
  round: number
  hp: number
  gold: number
  wins: number
  rng: number
  serial: number
  shop: Offer[]
  pieces: Piece[]
  boon?: Boon
  lastWin?: boolean
  highlights?: Highlight[]
  question?: Question
}
type Receipt = { error?: string; id?: string; star?: Star; consumed?: number[] }
export const cap = (round: number) => (round >= 6 ? 6 : 5)
export const onField = (g: Game) => g.pieces.filter((u) => u.slot < 15)
export const waves = [
  '初试身手',
  '粮草先行',
  '长流突袭',
  '烈火来袭',
  '群钟震响',
  '宴飨之战',
  '鸮影重重',
  '赤铜壁垒',
  '烈焰前哨',
  '烈焰方鼎',
]

const wavesData: [Foe, number, Star?][][] = [
  [
    ['red-ding', 2],
    ['red-gu', 6],
    ['red-li', 8],
  ],
  [
    ['red-ding', 1],
    ['red-ding', 3],
    ['red-zun', 12],
  ],
  [
    ['red-li', 2],
    ['red-ding', 0],
    ['red-gu', 6],
    ['red-zun', 9],
  ],
  [
    ['red-ding', 2, 2],
    ['red-gu', 6, 2],
    ['red-gu', 8],
    ['red-li', 12, 2],
  ],
  [
    ['red-ding', 1, 2],
    ['red-ding', 3, 2],
    ['red-zhong', 7, 2],
    ['red-zun', 10],
    ['red-zun', 14, 2],
  ],
  [
    ['red-ding', 2, 3],
    ['red-li', 1, 2],
    ['red-gu', 5, 2],
    ['red-zhong', 9, 2],
    ['red-zun', 13, 2],
  ],
  [
    ['red-ding', 1, 2],
    ['red-ding', 3, 2],
    ['red-zhong', 7, 2],
    ['red-zun', 10, 3],
    ['red-zun', 14, 3],
  ],
  [
    ['red-ding', 1, 3],
    ['red-ding', 3, 3],
    ['red-li', 7, 2],
    ['red-gu', 10, 2],
    ['red-gu', 14, 2],
    ['red-zhong', 12, 2],
  ],
  [
    ['red-ding', 2, 3],
    ['red-zhong', 1, 2],
    ['red-zun', 9, 3],
    ['red-gu', 11, 3],
    ['red-gu', 13, 2],
    ['red-li', 5, 2],
  ],
  [
    ['boss', 2],
    ['red-ding', 1, 2],
    ['red-ding', 3, 2],
    ['red-zun', 10, 3],
    ['red-gu', 14, 2],
    ['red-zhong', 12, 2],
  ],
]
export function opponents(round: number): Piece<Foe>[] {
  return wavesData[round - 1].map(([kind, slot, star = 1], i) => ({ id: 'r' + i, kind, slot, star }))
}
export function newGame(seed: number, progress?: Progress): Game {
  return {
    v: 1,
    round: 1,
    phase: 'prepare',
    hp: 100,
    gold: 8,
    wins: 0,
    rng: seed >>> 0,
    serial: 4,
    shop: offers('ding', 'yi', 'pan'),
    pieces: [
      { id: 'p1', slot: 2, kind: 'ding', star: 1 },
      { id: 'p2', slot: 6, kind: 'gui', star: 1 },
      { id: 'p3', slot: 8, kind: 'zun', star: 1 },
      { id: 'p4', slot: 15, kind: 'ding', star: 1 },
    ],
    seen: { ding: 1, gui: 1, zun: 1, ...progress?.seen },
    victories: progress?.victories ?? 0,
    correct: progress?.correct ?? 0,
  }
}
function random(g: Game) {
  g.rng = (1664525 * g.rng + 1013904223) >>> 0
  return g.rng / 4294967296
}
function pick<T>(g: Game, pool: readonly T[]): T {
  return pool[Math.floor(random(g) * pool.length)]
}

function stock(g: Game) {
  const available = coreKinds.filter((k) => !g.pieces.some((u) => u.kind === k && u.star === 3))
  const owned = available.filter((k) => g.pieces.some((u) => u.kind === k))
  const near = owned.filter((k) => g.pieces.filter((u) => u.kind === k && u.star === 1).length === 2)
  const shop: Kind[] = []
  for (let i = 0; i < 3; i++) {
    const pool =
      i === 0 && near.length && random(g) < 0.68
        ? near
        : owned.length && random(g) < 0.38
          ? owned
          : available
    const fresh = pool.filter((k) => !shop.includes(k))
    shop.push(pick(g, fresh.length ? fresh : available))
  }
  g.shop = offers(...shop)
}
export function reroll(g: Game): string | undefined {
  if (g.phase !== 'prepare') return '回到布阵后再刷新'
  if (g.gold < 1) return '刷新需要 1 金币'
  g.gold--
  stock(g)
}
function empty(g: Game, k: Kind) {
  const front = ['tank', 'fighter'].includes(catalog[k].job)
  const field = front
    ? [2, 1, 3, 0, 4, 7, 6, 8, 5, 9, 12, 11, 13, 10, 14]
    : [6, 8, 12, 7, 11, 13, 5, 9, 10, 14, 1, 3, 2, 0, 4]
  const slots = onField(g).length < cap(g.round) ? field : ([] as number[])
  return [...slots, 15, 16, 17, 18, 19].find((n) => !g.pieces.some((u) => u.slot === n))
}

export function willMerge(g: Game, k: Kind) {
  return g.pieces.filter((u) => u.kind === k && u.star === 1).length >= 2
}
export function buy(g: Game, index: number): Receipt {
  const offer = g.shop[index]
  if (!offer || offer.sold || g.phase !== 'prepare') return { error: '这格已售出' }
  const { kind } = offer
  const { cost } = catalog[kind]
  if (g.gold < cost) return { error: '金币不足，出售器灵可回收金币' }
  const slot = empty(g, kind)
  if (slot === undefined && !willMerge(g, kind)) return { error: '备战席已满，点选器灵可出售' }
  offer.sold = true
  g.gold -= cost
  let unit: Piece = { id: 'p' + ++g.serial, slot: slot ?? 20, kind, star: 1 }
  const consumed: number[] = []
  while (unit.star < 3) {
    const same = g.pieces
      .filter((p) => p.kind === kind && p.star === unit.star)
      .sort((a, b) => a.slot - b.slot)
    if (same.length < 2) break
    const [a, b] = same
    g.pieces = g.pieces.filter((p) => p !== a && p !== b)
    consumed.push(a.slot, b.slot)
    unit = {
      ...unit,
      star: unit.star === 1 ? 2 : 3,
      slot: unit.star === 1 ? a.slot : Math.min(unit.slot, a.slot),
    }
  }
  g.pieces.push(unit)
  if ((g.seen[kind] ?? 0) < unit.star) g.seen[kind] = unit.star
  return { id: unit.id, star: unit.star, consumed }
}
export function move(g: Game, id: string, slot: number): string | undefined {
  const u = g.pieces.find((p) => p.id === id)
  if (g.phase !== 'prepare' || !u || !Number.isInteger(slot) || slot < 0 || slot >= 20)
    return '请选择己方布阵格'
  const other = g.pieces.find((p) => p.slot === slot)
  if (!other && slot < 15 && u.slot >= 15 && onField(g).length >= cap(g.round))
    return '上阵已满，拖到队友身上可替换'
  if (other) other.slot = u.slot
  u.slot = slot
}
export function sell(g: Game, id: string) {
  const u = g.pieces.find((p) => p.id === id)
  if (!u || g.phase !== 'prepare' || g.pieces.length === 1) return 0
  const price = salePrice(u.kind, u.star)
  g.gold += price
  g.pieces = g.pieces.filter((p) => p !== u)
  return price
}

export const damageFor = (round: number) => (round < 4 ? 15 : round < 8 ? 22 : 28)
export const reward = (won: boolean) => (won ? 6 : 5)
export function resolveRound(g: Game, won: boolean, highlights: Highlight[] = []) {
  if (g.phase !== 'prepare') return
  g.lastWin = won
  g.highlights = highlights
  if (won) g.wins++
  else g.hp = Math.max(0, g.hp - damageFor(g.round))
  if (g.round === 10 || !g.hp) {
    if (won) g.victories++
    g.phase = 'end'
    return
  }
  g.gold += reward(won)
  g.phase = 'result'
}
function advance(g: Game) {
  g.round++
  g.phase = 'prepare'
  delete g.question
  delete g.lastWin
  delete g.highlights
  stock(g)
  if (g.round === 2) g.shop = offers('ding', 'jue', 'gui')
  if (g.round === 3) g.shop = offers('ge', 'yan', pick(g, ['ding', 'gui'] as const))
  if (g.round === 4) g.shop = offers('yi', 'pan', pick(g, ['li', 'jing'] as const))
}
const soundChoices: Kind[] = ['ding', 'gui', 'yi', 'pan', 'yan', 'zhong', 'ge']
export function continueRun(g: Game) {
  if (g.phase === 'result' && [1, 3, 5, 7, 9].includes(g.round)) {
    const mode = g.round === 1 || g.round === 7 ? 'use' : g.round === 5 ? 'hear' : 'photo'
    const seen = coreKinds.filter((k) => g.seen[k])
    const field = onField(g).map((p) => p.kind)
    const recalled = seen.filter((k) => field.includes(k))
    const firstWash = g.round === 1 && g.victories === 0 && field.includes('yi') && field.includes('pan')
    let pool: Kind[] = seen
    if (mode === 'hear') pool = seen.filter((k) => soundChoices.includes(k))
    else if (firstWash) pool = ['pan']
    else if (g.round === 1 && recalled.length) pool = recalled
    const target = pick<Kind>(g, pool.length ? pool : ['ding'])
    const water = (k: Kind) => k === 'yi' || k === 'pan'
    const others = (mode === 'hear' ? soundChoices : coreKinds).filter(
      (k) => k !== target && !(mode === 'hear' && water(target) && water(k)),
    )
    // Invite a direct comparison with one object from the same daily activity.
    const similar = classmates(target)
    const distractor = pick(g, mode !== 'hear' && similar.length ? similar : others)
    const options = [
      distractor,
      pick(
        g,
        others.filter((k) => k !== distractor && !(mode === 'hear' && water(distractor) && water(k))),
      ),
    ]
    options.splice(Math.floor(random(g) * 3), 0, target)
    g.question = { mode, target, options }
    g.phase = 'quiz'
  } else if (g.phase === 'result' || g.phase === 'quiz') {
    if (g.round === 5) {
      g.phase = 'choice'
      delete g.question
    } else advance(g)
  }
}
export function answer(g: Game, kind: Kind) {
  const q = g.question
  if (g.phase !== 'quiz' || !q || q.picked || !q.options.includes(kind)) return
  q.picked = kind
  if (kind === q.target) {
    g.gold++
    g.correct++
  }
}
export function choose(g: Game, key: Boon) {
  if (g.phase !== 'choice') return
  g.boon = key
  advance(g)
}
export function decode(raw: string | null): Game | null {
  if (!raw) return null
  try {
    const g = JSON.parse(raw)
    const nat = (v: number, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(v) && v >= 0 && v <= max
    const star = (n: unknown) => n === 1 || n === 2 || n === 3
    const list = (a: Kind[]) => Array.isArray(a) && a.length === 3 && a.every((k) => kinds.includes(k))
    if (
      g.v !== 1 ||
      !nat(g.round, 10) ||
      !g.round ||
      !nat(g.hp, 100) ||
      !nat(g.gold) ||
      !nat(g.serial) ||
      !nat(g.rng, 0xffffffff) ||
      !nat(g.wins, 10) ||
      !nat(g.correct) ||
      !nat(g.victories)
    )
      return null
    if (
      !Array.isArray(g.shop) ||
      g.shop.length !== 3 ||
      !g.shop.every((o: Offer) => kinds.includes(o.kind) && typeof o.sold === 'boolean')
    )
      return null
    if (!g.seen || !Object.entries(g.seen).every(([k, n]) => kinds.includes(k as Kind) && star(n)))
      return null
    if (
      !Array.isArray(g.pieces) ||
      !g.pieces.length ||
      !g.pieces.every(
        (p: Piece) => /^p\d+$/.test(p.id) && nat(p.slot, 19) && star(p.star) && kinds.includes(p.kind),
      )
    )
      return null
    for (const field of ['slot', 'id'] as const)
      if (new Set(g.pieces.map((u: Piece) => u[field])).size !== g.pieces.length) return null
    if (
      onField(g).length > cap(g.round) ||
      !['prepare', 'result', 'quiz', 'choice', 'end'].includes(g.phase)
    )
      return null
    if (g.pieces.some((p: Piece) => Number(p.id.slice(1)) > g.serial || !g.seen[p.kind])) return null
    if (g.phase === 'choice' && g.round !== 5) return null
    if (g.phase === 'quiz' && g.round % 2 === 0) return null
    if (g.phase !== 'end' && g.hp === 0) return null
    if (g.phase === 'end' && g.round !== 10 && g.hp > 0) return null
    if (g.phase === 'result' && g.round >= 10) return null
    if (g.phase !== 'prepare' && typeof g.lastWin !== 'boolean') return null
    if (
      g.highlights !== undefined &&
      (!Array.isArray(g.highlights) ||
        g.highlights.length > 2 ||
        !g.highlights.every((h: Highlight) => kinds.includes(h.kind) && nat(h.casts) && nat(h.value)))
    )
      return null
    if (g.boon !== undefined && !Object.hasOwn(boons, g.boon)) return null
    if (g.phase === 'quiz') {
      const q = g.question
      if (
        !q ||
        !list(q.options) ||
        new Set(q.options).size !== 3 ||
        !q.options.includes(q.target) ||
        (q.picked !== undefined && !q.options.includes(q.picked)) ||
        !['hear', 'photo', 'use'].includes(q.mode)
      )
        return null
    }
    // Let existing teams finish their run. Retire old offers and questions without
    // losing stars, sold slots, or the reward state of an already answered quiz.
    const game: Game = g
    for (const offer of game.shop) {
      if (offer.sold || coreKinds.includes(offer.kind)) continue
      const options = coreKinds.filter(
        (k) =>
          !game.shop.some((o) => o.kind === k) && !game.pieces.some((p) => p.kind === k && p.star === 3),
      )
      offer.kind = pick(game, options)
    }
    if (game.phase === 'quiz' && game.question?.options.some((k) => !coreKinds.includes(k))) {
      if (game.question.picked) continueRun(game)
      else {
        game.phase = 'result'
        continueRun(game)
      }
    }
    return game
  } catch {
    return null
  }
}
