import { catalog, traits } from './catalog.ts'
import type { BattleEvent, Effect, Fighter, Foe, Frame, Kind, Match, Piece, Report, Star } from './model.ts'

type Profile = [health: number, damage: number, reach: number, attackMs: number, rechargeMs: number]
const profiles: Record<Kind | Foe, Profile> = {
  jia: [316, 32, 1.6, 1100, 4550],
  yue: [345, 38, 1.6, 1160, 4900],
  shao: [175, 15, 3.5, 1350, 4050],
  mao: [222, 34, 2.6, 900, 3700],
  bo: [417, 23, 1.5, 1250, 5400],
  gou: [187, 18, 3.5, 1300, 4050],
  nu: [181, 31, 4.3, 1230, 4150],
  ma: [315, 33, 1.6, 1070, 4200],
  xiong: [404, 21, 1.6, 1240, 4800],
  lu: [197, 26, 3.5, 1300, 5550],
  lian: [202, 18, 3.5, 1320, 4400],
  yang: [222, 19, 3.5, 1250, 4950],
  pushou: [430, 23, 1.5, 1200, 4900],
  bixie: [223, 34, 1.5, 950, 4900],
  chan: [200, 18, 3.6, 1300, 5050],
  jing: [215, 32, 3.8, 1190, 4800],
  niu: [346, 33, 1.5, 1160, 4600],
  xue: [191, 18, 3.6, 1320, 4950],
  yin: [326, 33, 1.5, 1100, 4400],
  xiang: [432, 22, 1.5, 1240, 5650],
  long: [202, 33, 3.7, 1240, 5050],
  ji: [221, 17, 3.4, 1320, 5400],
  ti: [224, 17, 3.4, 1330, 4800],
  kou: [217, 30, 1.6, 940, 3950],
  ding: [440, 32, 1.5, 1150, 5300],
  gui: [240, 20, 3.2, 1200, 5500],
  yi: [215, 21, 3.6, 1250, 4200],
  pan: [385, 24, 1.5, 1160, 4900],
  li: [285, 21, 2.4, 1150, 5600],
  yan: [240, 31, 3, 1350, 5600],
  fu: [210, 17, 2.5, 1300, 5200],
  jian: [370, 28, 1.5, 1160, 4900],
  jue: [250, 36, 1.5, 900, 4400],
  zun: [220, 39, 3.6, 1150, 4800],
  zhong: [235, 18, 3.6, 1370, 6000],
  you: [435, 24, 1.5, 1200, 5100],
  sword: [218, 35, 1.5, 900, 4600],
  gu: [216, 33, 3.7, 1170, 4900],
  he: [235, 19, 3.3, 1220, 4700],
  dou: [230, 18, 3.3, 1300, 5100],
  hu: [348, 37, 1.5, 1080, 4500],
  ge: [325, 43, 1.5, 1000, 4200],
  'red-ding': [405, 32, 1.5, 1170, 5500],
  'red-gu': [210, 27, 3.7, 1160, 4600],
  'red-li': [310, 23, 2.4, 1170, 5350],
  'red-zun': [230, 34, 3.6, 1210, 5400],
  'red-zhong': [310, 28, 2.4, 1230, 5600],
  boss: [1950, 85, 1.5, 1060, 5000],
}
const power = [0, 1, 1.72, 3.1]
export function stats(kind: Kind | Foe, star: Star) {
  const [hp, atk, range, interval, cycle] = profiles[kind]
  return { hp: Math.round(hp * power[star]), attack: Math.round(atk * power[star]), range, interval, cycle }
}

type Unit = Fighter & {
  power: number
  attack: number
  range: number
  interval: number
  cycle: number
  nextAttack: number
  nextStep: number
  stunTo: number
  hasteTo: number
  fireTo: number
  burnDamage: number
  fireSource?: Unit
  mirror: boolean
}
const dist = (a: Pick<Unit, 'x' | 'y'>, b: Unit) => Math.hypot(a.x - b.x, a.y - b.y)
const byWounds = (a: Unit, b: Unit) => a.hp / a.maxHp - b.hp / b.maxHp
const alive = (u: Unit) => u.hp > 0

function create(piece: Piece | Piece<Foe>, side: 'blue' | 'red', delay: number): Unit {
  const ps = stats(piece.kind, piece.star)
  const row = Math.floor(piece.slot / 5)
  return {
    ...piece,
    ...ps,
    side,
    power: power[piece.star],
    maxHp: ps.hp,
    x: piece.slot % 5,
    y: side === 'blue' ? 3 + row : 2 - row,
    shield: 0,
    charge: piece.kind === 'boss' ? 0.67 : 0.48 - delay / ps.cycle,
    nextAttack: 500 + delay,
    nextStep: 400,
    stunTo: 0,
    hasteTo: 0,
    fireTo: 0,
    burnDamage: 0,
    mirror: false,
    stunned: false,
    burning: false,
  } as Unit
}

function snapshot(u: Unit): Fighter {
  const { id, kind, side, slot, star, x, y, hp, maxHp, charge, shield, burning, stunned } = u
  return { id, kind, side, slot, star, x, y, hp, maxHp, charge, shield, burning, stunned } as Fighter
}

function nextTile(u: Unit, target: Unit, army: Unit[]) {
  const tiles = []
  for (let x = Math.max(0, u.x - 1); x <= Math.min(4, u.x + 1); x++)
    for (let y = Math.max(0, u.y - 1); y <= Math.min(5, u.y + 1); y++) {
      if (army.some((v) => alive(v) && v.x === x && v.y === y)) continue
      tiles.push({ x, y })
    }
  return tiles.sort((a, b) => dist(a, target) - dist(b, target))[0]
}

export function simulate(match: Match): Report {
  const team = match.blue.filter((u) => u.slot < 15)
  const army = [
    ...team.map((u, i) => create(u, 'blue', i * 160)),
    ...match.red.map((u, i) => create(u, 'red', i * 170 + 90)),
  ]
  if (match.round >= 4) {
    const torch = army.find((u) => u.kind === 'red-gu')
    if (torch) torch.charge = 0.69
  }
  const { counts } = traits(team)
  const events: BattleEvent[] = []
  const frames: Frame[] = []
  const pulses: { at: number; from: Unit; amount: number }[] = []
  const friends = (u: Unit) => army.filter((a) => alive(a) && a.side === u.side)
  const foes = (u: Unit) =>
    army
      .filter((a) => alive(a) && a.side !== u.side)
      .sort((a, b) => dist(a, u) - dist(b, u) || byWounds(a, b))
  const find = (kind: Kind) => army.find((a) => alive(a) && a.kind === kind)
  let at = 0
  function emit(effect: Effect, from: Unit, to: Unit, amount?: number, label?: string) {
    events.push({ at, effect, from: from.id, to: to.id, amount, label })
  }
  function damage(u: Unit, v: Unit, raw: number, fx: Effect = 'hit') {
    if (!alive(v)) return
    const ramp = at > 15500 ? 1 + (at - 15500) / 5400 : 1
    const total = Math.round(raw * ramp)
    const absorbed = Math.min(v.shield, total)
    const hurt = Math.min(v.hp, total - absorbed)
    v.shield -= absorbed
    v.hp -= hurt
    emit(fx, u, v, hurt)
    if (v.kind === 'ding') v.charge = Math.min(1, v.charge + 0.055)
    if (!alive(v)) emit('ko', u, v)
  }
  function heal(u: Unit, v: Unit, amount: number) {
    const isFood = u.side === 'blue' && catalog[u.kind].family === '食器'
    const factor = isFood ? (match.boon === 'feast' ? 1.5 : 1) * (counts.食器 >= 3 ? 1.35 : 1) : 1
    const add = Math.min(v.maxHp - v.hp, Math.round(amount * u.power * factor))
    if (!alive(v)) return
    v.hp += add
    emit('heal', u, v, add)
  }
  function protect(u: Unit, v: Unit, amount: number) {
    const limit = Math.round(v.maxHp * 0.55)
    const add = Math.min(
      limit - v.shield,
      Math.round(amount * u.power * (u.side === 'blue' && counts.水器 >= 2 ? 1.25 : 1)),
    )
    v.shield += add
    emit('shield', u, v, add)
  }
  function burn(u: Unit, v: Unit) {
    if (!alive(v)) return
    v.burning = true
    v.fireTo = at + 3800
    v.burnDamage = Math.round((u.kind === 'boss' ? 18 : 10) * u.power)
    v.fireSource = u
    emit('burn', u, v)
  }
  function stun(u: Unit, v: Unit) {
    if (!alive(v)) return
    v.stunTo = at + 1050
    v.stunned = true
    emit('stun', u, v)
  }
  function haste(u: Unit, v: Unit) {
    v.hasteTo = Math.max(v.hasteTo, at + 3100)
    emit('haste', u, v)
  }
  function skill(u: Unit, target: Unit) {
    const allies = friends(u).sort(byWounds)
    const group = foes(u).filter((v) => dist(target, v) <= 1.5)
    const combo = (partner: Kind, label: string, act: (v: Unit) => void) => {
      const other = find(partner)
      if (!other) return
      emit('combo', u, other, undefined, label)
      act(other)
    }
    u.charge = 0
    if (u.side === 'blue') emit('skill', u, target, undefined, catalog[u.kind].skill)
    else emit('skill', u, target, undefined, u.kind === 'boss' ? '烈焰焚阵' : undefined)
    switch (u.kind) {
      case 'ding':
        for (const v of allies.slice(0, [0, 1, 3, 99][u.star])) heal(u, v, 80)
        if (u.star === 3) for (const v of allies) protect(u, v, 14)
        combo('gui', '有饭有肉', (partner) => {
          for (const v of allies) {
            heal(partner, v, 25)
            haste(partner, v)
          }
        })
        break
      case 'gui':
        for (const v of allies) haste(u, v)
        break
      case 'yi': {
        const wash = (v: Unit) => {
          const burning = v.fireTo > at
          v.fireTo = 0
          v.burning = false
          emit('cleanse', u, v, burning ? 1 : 0)
        }
        const first = allies.find((v) => v.burning) ?? allies[0]
        wash(first)
        heal(u, allies[0], 52)
        combo('pan', '沃盥之礼', (pan) => {
          for (const v of allies) {
            if (v !== first) wash(v)
            protect(pan, v, 32)
          }
        })
        break
      }
      case 'pan':
        protect(u, allies[0], 88)
        break
      case 'li':
        for (let i = 0; i < 3; i++) pulses.push({ at: at + i * 850, from: u, amount: 13 })
        break
      case 'yan':
        for (const v of group) {
          damage(u, v, 55 * u.power, 'bolt')
          stun(u, v)
        }
        combo('ding', '蒸煮双全', () => {
          for (const v of group) burn(u, v)
        })
        break
      case 'fu':
        heal(u, allies[0], 36)
        if (allies.length > 1) combo('gui', '盛食成双', () => heal(u, allies[1], 36))
        break
      case 'jian':
        protect(u, u, 68)
        u.mirror = true
        break
      case 'jue':
      case 'zun': {
        const partner = find(u.kind === 'jue' ? 'zun' : 'jue')
        const boost = partner ? 1.3 : 1
        if (u.kind === 'jue') {
          const last = foes(u).sort((a, b) => a.y - b.y || byWounds(a, b))[0]
          const tile = nextTile(last, u, army)
          if (tile) Object.assign(u, tile)
          damage(u, last, 115 * u.power * boost)
        } else {
          for (const v of group) damage(u, v, 63 * u.power * boost, 'bolt')
        }
        if (partner) emit('combo', u, partner, undefined, '酒器满堂')
        break
      }
      case 'zhong':
        for (const v of allies) {
          haste(u, v)
          if (v !== u && v.kind !== 'zhong') v.charge = Math.min(1, v.charge + 0.3)
        }
        combo('ding', '钟鸣鼎食', () => {
          for (const v of allies) protect(u, v, 45)
        })
        break
      case 'ge':
        for (const v of group) damage(u, v, 64 * u.power)
        break
      case 'you': {
        protect(u, u, 76)
        const other = allies.find((v) => v !== u)
        if (other) protect(u, other, 48)
        break
      }
      case 'sword': {
        const weakest = foes(u).sort(byWounds)[0]
        if (dist(u, weakest) > u.range) {
          const tile = nextTile(weakest, u, army)
          if (tile) Object.assign(u, tile)
        }
        damage(u, weakest, (weakest.hp * 2 < weakest.maxHp ? 168 : 84) * u.power)
        break
      }
      case 'gu':
        for (const v of foes(u).slice(0, 3)) damage(u, v, 52 * u.power, 'bolt')
        break
      case 'he':
        heal(u, allies[0], 78)
        allies[0].charge = Math.min(1, allies[0].charge + 0.2)
        break
      case 'dou':
        for (const v of allies.sort((a, b) => b.attack - a.attack).slice(0, 2)) {
          haste(u, v)
          heal(u, v, 26)
        }
        break
      case 'hu':
        damage(u, target, 88 * u.power)
        stun(u, target)
        break
      case 'jia':
        damage(u, target, 70 * u.power)
        burn(u, target)
        break
      case 'yue':
        target.shield = 0
        damage(u, target, 106 * u.power)
        break
      case 'shao':
        for (const v of allies.slice(0, 2)) heal(u, v, 44)
        break
      case 'mao': {
        const second = foes(u)
          .filter((v) => v !== target)
          .sort((a, b) => dist(a, target) - dist(b, target))[0]
        damage(u, target, 71 * u.power)
        if (second) damage(u, second, 48 * u.power)
        break
      }
      case 'bo':
        for (const v of group) stun(u, v)
        protect(u, u, 75)
        break
      case 'gou':
        protect(u, allies[0], 61)
        haste(u, allies[0])
        break
      case 'nu':
        damage(u, foes(u).at(-1)!, 109 * u.power, 'bolt')
        break
      case 'ma':
        damage(u, target, 78 * u.power)
        haste(u, u)
        break
      case 'xiong': {
        const near = allies.filter((v) => v !== u).sort((a, b) => dist(u, a) - dist(u, b))[0]
        protect(u, u, 66)
        if (near) protect(u, near, 46)
        break
      }
      case 'lu':
        for (const v of group) {
          damage(u, v, 39 * u.power, 'bolt')
          burn(u, v)
        }
        break
      case 'lian':
        heal(u, allies[0], 58)
        protect(u, allies[0], 42)
        break
      case 'yang':
        for (const v of allies.sort((a, b) => b.attack - a.attack).slice(0, 2)) {
          haste(u, v)
          v.charge = Math.min(1, v.charge + 0.25)
        }
        break
      case 'pushou':
        protect(u, u, 95)
        stun(u, target)
        break
      case 'bixie': {
        const strongest = foes(u).sort((a, b) => b.attack - a.attack)[0]
        const tile = nextTile(strongest, u, army)
        if (tile && dist(u, strongest) > u.range) Object.assign(u, tile)
        damage(u, strongest, 97 * u.power)
        stun(u, strongest)
        break
      }
      case 'chan':
        heal(u, allies[0], 57)
        pulses.push({ at: at + 900, from: u, amount: 15 })
        break
      case 'jing':
        damage(u, target, 87 * u.power, 'bolt')
        u.mirror = true
        break
      case 'niu':
        damage(u, target, 76 * u.power)
        protect(u, u, 49)
        break
      case 'xue':
        for (const v of allies.sort((a, b) => a.y - b.y).slice(0, 3)) {
          haste(u, v)
          v.charge = Math.min(1, v.charge + 0.1)
        }
        break
      case 'yin':
        damage(u, target, 84 * u.power)
        target.charge = Math.max(0, target.charge - 0.3)
        break
      case 'xiang':
        protect(u, u, 64)
        for (const v of allies.filter((v) => v !== u).slice(0, 2)) protect(u, v, 44)
        break
      case 'long': {
        const weakest = foes(u).sort(byWounds)[0]
        damage(u, weakest, 77 * u.power, 'bolt')
        const last = foes(u).at(-1)
        if (last) damage(u, last, 77 * u.power, 'bolt')
        break
      }
      case 'ji':
        for (const v of allies) v.charge = Math.min(1, v.charge + 0.15)
        break
      case 'ti':
        for (const v of allies.slice(0, 3)) heal(u, v, 40)
        break
      case 'kou':
        damage(u, target, 65 * u.power)
        stun(u, target)
        break
      case 'red-ding':
        protect(u, u, 46)
        break
      case 'red-li':
        heal(u, allies[0], 63)
        break
      case 'red-gu':
        damage(u, target, 30 * u.power, 'bolt')
        if (match.round >= 4) burn(u, target)
        break
      case 'red-zun':
        for (const v of group) damage(u, v, 55 * u.power, 'bolt')
        break
      case 'red-zhong':
        for (const v of group) {
          damage(u, v, 22 * u.power, 'bolt')
          stun(u, v)
        }
        break
      case 'boss':
        for (const v of foes(u)) burn(u, v)
        break
    }
  }
  function tick(u: Unit) {
    if (!alive(u)) return
    u.burning = u.fireTo > at
    u.stunned = u.stunTo > at
    if (u.burning && at % 1000 === 0 && u.fireSource) damage(u.fireSource, u, u.burnDamage, 'burn')
    if (u.stunned || !alive(u)) return
    const target = foes(u)[0]
    if (!target) return
    let speed = 1
    if (u.side === 'blue') {
      const family = catalog[u.kind].family
      if (family === '食器' && counts.食器 >= 2) speed += 0.2
      if (family === '水器' && match.boon === 'spring') speed += 0.3
      if (family === '酒器' && counts.酒器 >= 2) speed += 0.2
    }
    u.charge = Math.min(1, u.charge + (100 * speed) / u.cycle)
    if (u.charge >= 1) {
      skill(u, target)
      return
    }
    if (dist(u, target) > u.range) {
      if (at >= u.nextStep) {
        const p = nextTile(u, target, army)
        if (p && dist(p, target) <= dist(u, target)) Object.assign(u, p)
        u.nextStep = at + 540
      }
      return
    }
    if (at < u.nextAttack) return
    const rate = (u.hasteTo > at ? 1.5 : 1) * (u.side === 'blue' && match.boon === 'music' ? 1.2 : 1)
    u.nextAttack = at + u.interval / rate
    if (target.mirror && u.range > 2) {
      target.mirror = false
      damage(target, u, u.attack, 'reflect')
    } else damage(u, target, u.attack, u.range > 2 ? 'bolt' : 'hit')
  }
  const live = (side: 'blue' | 'red') => army.some((u) => alive(u) && u.side === side)
  for (; at <= 30000; at += 100) {
    if (at === 600) {
      for (const u of [...army]) {
        if (u.kind !== 'fu' || !alive(u)) continue
        const p = nextTile(u, u, army)
        if (!p) continue
        const lid = { ...u, ...p, id: u.id + '-lid', charge: 0.1, nextAttack: at + 350 }
        army.push(lid)
        emit('split', u, lid, undefined, '一分为二')
      }
    }
    if (at > 0) for (const u of army) tick(u)
    for (let i = pulses.length - 1; i >= 0; i--) {
      const pulse = pulses[i]
      if (pulse.at > at) continue
      for (const v of friends(pulse.from)) heal(pulse.from, v, pulse.amount)
      pulses.splice(i, 1)
    }
    frames.push({ at, units: army.filter(alive).map(snapshot) })
    if (!live('red') || !live('blue') || at === 30000) break
  }
  return { frames, events, duration: at, won: live('blue') && !live('red') }
}
