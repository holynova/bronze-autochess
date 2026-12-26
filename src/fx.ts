import type { BattleEvent, Fighter } from './model.ts'
import type { Point } from './choreography.ts'

export type Anchor = Point & { w: number; h: number; foot: number }
export type Flash = {
  event: BattleEvent
  source: Fighter
  from: Anchor
  to: Anchor
  landing?: Anchor
  lead: number
  powered: boolean
  seed: number
}
type Ctx = CanvasRenderingContext2D
type Tint = 'water' | 'gold' | 'fire' | 'jade' | 'arcane' | 'scarlet' | 'silver'
type Debris = 'chip' | 'drop' | 'ember' | 'grain' | 'mist'
const colors: Record<Tint, [string, string, string]> = {
  water: ['#0870d8', '#39dcff', '#efffff'],
  gold: ['#bd4e0b', '#ffbd18', '#fffdd3'],
  fire: ['#bd2208', '#ff6608', '#ffed7a'],
  jade: ['#168338', '#a3f934', '#ffffbb'],
  arcane: ['#6927e3', '#dc65ff', '#fff0fc'],
  scarlet: ['#8c103e', '#ff2541', '#fff4e5'],
  silver: ['#335cb4', '#92cafa', '#ffffff'],
}
const TAU = Math.PI * 2
const { sin, cos, atan2 } = Math
const clamp = (t: number) => Math.max(0, Math.min(1, t))
const ease = (t: number) => 1 - (1 - t) * (1 - t)
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const noise = Array.from({ length: 127 }, (_, i) => ((i * 67 + 17) % 127) / 127)
const textures = new Map<string, HTMLImageElement>()
for (const key of [
  'fx-flame',
  'fx-arcane',
  'fx-wave',
  'fx-slash',
  'fx-cloud',
  'fx-splash',
  'meat',
  'jue',
  'sword',
  'bixie',
]) {
  const sprite = new Image()
  sprite.src = '/art/' + key + '.webp'
  textures.set(key, sprite)
}

function sprite(
  ctx: Ctx,
  key: string,
  x: number,
  y: number,
  width: number,
  angle = 0,
  opacity = 1,
  height?: number,
) {
  const s = textures.get(key)
  if (!s?.naturalWidth || width <= 0 || opacity <= 0) return
  const h = height ?? (width * s.naturalHeight) / s.naturalWidth
  ctx.save()
  ctx.translate(x, y)
  if (angle) ctx.rotate(angle)
  ctx.globalAlpha *= clamp(opacity)
  ctx.drawImage(s, -width / 2, -h / 2, width, h)
  ctx.restore()
}

function glow(ctx: Ctx, x: number, y: number, r: number, tint: Tint, alpha: number) {
  if (alpha <= 0 || r <= 0) return
  const [, light, white] = colors[tint]
  const fill = ctx.createRadialGradient(x, y, 0, x, y, r)
  fill.addColorStop(0, white)
  fill.addColorStop(0.33, light + 'aa')
  fill.addColorStop(1, light + '00')
  ctx.save()
  ctx.globalAlpha *= clamp(alpha)
  ctx.globalCompositeOperation = 'lighter'
  ctx.fillStyle = fill
  ctx.fillRect(x - r, y - r, r * 2, r * 2)
  ctx.restore()
}

function ring(
  ctx: Ctx,
  x: number,
  y: number,
  r: number,
  h: number,
  tint: Tint,
  t: number,
  start = 0,
  span = TAU,
) {
  if (t < 0 || t >= 1) return
  const [rim, light, white] = colors[tint]
  ctx.save()
  ctx.globalAlpha *= (1 - t) * 0.92
  ctx.beginPath()
  ctx.ellipse(x, y, r, h, 0, start, start + span)
  for (const [col, w] of [
    [rim, 1.22],
    [light, 0.89],
    [white, 0.37],
  ] as const) {
    ctx.strokeStyle = col
    ctx.lineWidth = w * (1.22 - t)
    ctx.stroke()
  }
  ctx.restore()
}

function droplet(ctx: Ctx, size: number, tint: Tint) {
  const [rim, light, white] = colors[tint]
  ctx.fillStyle = rim
  ctx.beginPath()
  ctx.moveTo(-size * 1.65, 0)
  ctx.bezierCurveTo(size * 1.75, -size * 2.2, size * 1.75, size * 2.2, -size * 1.65, 0)
  ctx.fill()
  ctx.fillStyle = light
  ctx.beginPath()
  ctx.ellipse(0, -size * 0.09, size * 0.84, size * 0.5, 0, 0, TAU)
  ctx.fill()
  ctx.fillStyle = white
  ctx.beginPath()
  ctx.ellipse(0.24 * size, -size * 0.28, size * 0.32, size * 0.16, 0.15, 0, TAU)
  ctx.fill()
}

function burst(
  ctx: Ctx,
  x: number,
  y: number,
  age: number,
  tint: Tint,
  shape: Debris,
  count: number,
  power: number,
  seed: number,
) {
  if (age < 0 || age > 780) return
  const [rim, light, white] = colors[tint]
  const mist = shape === 'mist',
    chip = shape === 'chip',
    water = shape === 'drop',
    grain = shape === 'grain'
  const duration = mist ? 740 : chip ? 570 : water ? 535 : grain ? 645 : 380
  for (let i = 0; i < count; i++) {
    const n = (seed + i * 39) % 127
    const a = noise[n],
      b = noise[(n * 7 + 3) % 127],
      c = noise[(n * 11 + 21) % 127]
    const t = (age - (i % 3) * 15) / (duration * (0.65 + 0.35 * b))
    if (t < 0 || t >= 1) continue
    const dir = TAU * (i / count + 0.073 * a + 0.17 * seed)
    const speed = (0.52 + a * 0.63) * power
    const radius = (0.13 + ease(t) * 0.93) * speed
    const px = x + cos(dir) * radius
    const gravity = chip || water
    const py =
      y +
      sin(dir) * radius * (grain ? 0.25 : 0.73) +
      power * t * (gravity ? 1.52 * t - 1.05 : mist || grain ? -1.24 : -0.52)
    const size = (0.4 + 0.61 * c) * (1 - t * t) * Math.min(1.32, power / 6)
    ctx.save()
    ctx.globalAlpha *= clamp((1 - t) * 3)
    if (mist) {
      sprite(ctx, 'fx-cloud', px, py, (2.5 + 8 * t) * (0.48 + b), dir * 0.07, 0.79 * (1 - t))
    } else {
      ctx.translate(px, py)
      if (chip) {
        ctx.rotate(dir + t * 8)
        ctx.scale(size, size)
        ctx.fillStyle = rim
        ctx.beginPath()
        ctx.moveTo(-1.16, -0.32)
        ctx.lineTo(0.18, -0.96)
        ctx.lineTo(1.34, 0.02)
        ctx.lineTo(0.62, 1.01)
        ctx.lineTo(-0.73, 0.46)
        ctx.fill()
        ctx.fillStyle = light
        ctx.beginPath()
        ctx.moveTo(-1.16, -0.32)
        ctx.lineTo(0.18, -0.96)
        ctx.lineTo(1.34, 0.02)
        ctx.lineTo(-0.25, 0.18)
        ctx.fill()
        ctx.fillStyle = white
        ctx.fillRect(-0.3, -0.65, 0.74, 0.33)
      } else if (water) {
        ctx.rotate(atan2(sin(dir) * 0.73 + 3 * t - 1, cos(dir)))
        droplet(ctx, size, tint)
      } else {
        ctx.rotate(grain ? dir + t * 3 : dir)
        ctx.fillStyle = light
        ctx.beginPath()
        ctx.ellipse(0, 0, size * (grain ? 1.3 : 2.5), size * (grain ? 0.73 : 0.51), 0, 0, TAU)
        ctx.fill()
        ctx.fillStyle = white
        ctx.beginPath()
        ctx.ellipse(size * 0.16, -size * 0.1, size * (grain ? 0.9 : 1.75), size * 0.26, 0, 0, TAU)
        ctx.fill()
      }
    }
    ctx.restore()
  }
}

function ribbon(
  ctx: Ctx,
  from: Point,
  to: Point,
  arc: number,
  head: number,
  tail: number,
  width: number,
  tint: Tint,
) {
  if (head <= tail) return
  const [rim, light, white] = colors[tint]
  const dx = to.x - from.x,
    dy = to.y - from.y
  const x = (t: number) => from.x + t * dx,
    y = (t: number) => from.y + t * dy - 4 * arc * t * (1 - t)
  const grad = ctx.createLinearGradient(x(tail), y(tail), x(head) + 0.001, y(head))
  grad.addColorStop(0, rim + '00')
  grad.addColorStop(0.36, light + 'bf')
  grad.addColorStop(1, white)
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(x(tail), y(tail))
  ctx.quadraticCurveTo(
    mix(x(tail), x(head), 0.5),
    mix(y(tail), y(head), 0.5) - 2 * arc * (head - tail) ** 2,
    x(head),
    y(head),
  )
  ctx.lineWidth = width * 1.5
  ctx.strokeStyle = grad
  ctx.globalAlpha *= 0.54
  ctx.stroke()
  ctx.globalAlpha = 1
  ctx.lineWidth = width
  ctx.stroke()
  if (width > 1) {
    ctx.lineWidth = width * 0.28
    ctx.strokeStyle = white + 'bf'
    ctx.stroke()
  }
  ctx.restore()
}

function boltStyle(f: Flash): Tint {
  switch (f.source.kind) {
    case 'jia':
    case 'ma':
    case 'niu':
    case 'yin':
    case 'yue':
    case 'hu':
    case 'red-gu':
    case 'boss':
    case 'red-li':
      return 'fire'
    case 'he':
    case 'yi':
    case 'jian':
    case 'chan':
    case 'ti':
    case 'lian':
    case 'pan':
      return 'water'
    case 'jing':
    case 'long':
    case 'lu':
    case 'gu':
    case 'zun':
    case 'red-zun':
    case 'red-zhong':
      return 'arcane'
    case 'nu':
    case 'mao':
    case 'bixie':
    case 'kou':
      return 'scarlet'
    case 'pushou':
    case 'xiang':
    case 'bo':
    case 'xiong':
    case 'yan':
      return 'silver'
    case 'li':
    case 'shao':
    case 'dou':
    case 'gui':
    case 'fu':
      return 'jade'
    default:
      return 'gold'
  }
}

function projectile(ctx: Ctx, f: Flash, t: number) {
  const {
    from,
    to,
    source: { kind },
    powered,
  } = f
  const tint = boltStyle(f)
  const scale = powered ? 1.33 : 1
  const arc = tint === 'jade' ? 6 : 2.6
  const x = mix(from.x, to.x, t),
    y = mix(from.y, to.y, t) - 4 * arc * t * (1 - t)
  const angle = atan2(to.y - from.y - 4 * arc * (1 - 2 * t), to.x - from.x)
  const sound = kind === 'zhong' || kind === 'red-zhong'
  if (!sound) ribbon(ctx, from, to, arc, t, Math.max(0, t - 0.265), 0.79 * scale, tint)
  glow(ctx, x, y, 4.5 * scale, tint, 0.78)
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)
  ctx.scale(scale, scale)
  if (sound) {
    for (let i = 0; i < 3; i++)
      ring(ctx, -i * 1.55, 0, 2.5 + i * 0.44, 2.5 + i * 0.48, tint, i * 0.21, -0.96, 1.92)
  } else if (kind === 'yan') {
    for (let i = 0; i < 3; i++)
      sprite(ctx, 'fx-cloud', -i * 2.4, sin(t * 6 + i) * 0.75, 6 - i, 0, 0.95 - i * 0.2)
  } else if (tint === 'jade') {
    droplet(ctx, 1.76, 'gold')
    for (let i = 0; i < 3; i++) {
      ctx.translate(-1.63, i % 2 ? -1.85 : 1.24)
      droplet(ctx, 0.77, i % 2 ? 'gold' : 'jade')
    }
  } else {
    const key = tint === 'arcane' ? 'fx-arcane' : tint === 'water' ? 'fx-wave' : 'fx-flame'
    sprite(ctx, key, -1.8, 0, 9.5, 0, 1, 4.5 + 0.54 * sin(t * 13))
    for (let i = 0; i < 4; i++) {
      const q = (i * 0.25 + t * 2) % 1
      ctx.fillStyle = i % 2 ? colors[tint][1] : '#fffcc1'
      ctx.beginPath()
      ctx.ellipse(-4 - 6 * q, sin(i * 7 + q * 4) * 2.1, 0.97 * (1 - q), 0.38 * (1 - q), 0, 0, TAU)
      ctx.fill()
    }
  }
  ctx.restore()
}

function rush(ctx: Ctx, f: Flash, t: number) {
  const { from, landing } = f
  if (!landing) return
  const arc = 4.8
  const x = mix(from.x, landing.x, t),
    y = mix(from.y, landing.y, t) - 4 * arc * t * (1 - t)
  ribbon(ctx, from, landing, arc, t, Math.max(0, t - 0.78), 2.3, 'scarlet')
  ribbon(
    ctx,
    { x: from.x - 2, y: from.y },
    { x: landing.x - 1, y: landing.y },
    arc + 2,
    t,
    Math.max(0, t - 0.53),
    0.68,
    'arcane',
  )
  for (let i = 1; i <= 3; i++) {
    const s = t - i * 0.135
    if (s >= 0)
      sprite(
        ctx,
        f.source.kind,
        mix(from.x, landing.x, s),
        mix(from.y, landing.y, s) - 4 * arc * s * (1 - s),
        from.w,
        -0.24,
        0.4 / i,
      )
  }
  glow(ctx, x, y, 6, 'scarlet', 0.56)
}

function blade(ctx: Ctx, f: Flash, age: number) {
  const rogue = ['jue', 'sword', 'mao', 'bixie', 'kou'].includes(f.source.kind)
  const { powered, seed, from, to } = f
  const duration = rogue ? 225 : 320
  const t = clamp((age + 78) / duration)
  if (t >= 1 || age < -78) return
  const side = seed % 2 ? -1 : 1
  const angle = atan2(to.y - from.y, to.x - from.x)
  ctx.save()
  ctx.translate(to.x, to.y)
  ctx.rotate(angle)
  ctx.scale(1, side)
  ctx.globalAlpha = clamp((1 - t) * 1.85) * clamp(t * 5)
  if (rogue) {
    const cut = (p: number, sign: number) => {
      if (p < 0 || p >= 1) return
      const len = (powered ? 22 : 15) * (0.6 + ease(p) * 0.4)
      ctx.save()
      ctx.scale(1, sign)
      ctx.rotate(0.63)
      ctx.translate((ease(p) - 0.65) * 7, 0)
      for (const [w, fill] of [
        [1.9, '#8f0028a8'],
        [1.22, '#ff2447'],
        [0.64, '#ffe9dc'],
        [0.19, '#fff'],
      ] as const) {
        ctx.fillStyle = fill
        ctx.beginPath()
        ctx.moveTo(-len * 0.5, 0)
        ctx.quadraticCurveTo(0.3, -w * 1.72, len * 0.5, -0.8)
        ctx.quadraticCurveTo(0.3, w * 1.6, -len * 0.5, 0)
        ctx.fill()
      }
      ctx.restore()
    }
    cut(t, 1)
    if (powered) cut(t - 0.24, -1)
  } else {
    const size = (powered ? 24 : 17) * (0.69 + ease(t) * 0.31)
    ctx.rotate((ease(t) - 0.5) * 1.65)
    sprite(ctx, 'fx-slash', -2.3 + 2 * t, 0.5, size * 0.52, 0.06, 0.98, size)
    if (powered) sprite(ctx, 'fx-slash', -5, -1, size * 0.43, -0.27, 0.66, size * 0.8)
  }
  ctx.restore()
}

function impact(ctx: Ctx, f: Flash, age: number) {
  const {
    from,
    to,
    source: { kind },
    seed,
    powered,
  } = f
  const melee = f.event.effect === 'hit'
  const heavy = melee && kind !== 'jue' && kind !== 'sword' && kind !== 'ge'
  const tint = kind === 'jue' || kind === 'sword' ? 'scarlet' : kind === 'red-ding' ? 'fire' : boltStyle(f)
  const t = clamp(age / 395)
  const a = atan2(from.y - to.y, from.x - to.x)
  const x = to.x + cos(a) * to.w * 0.23,
    y = to.y + sin(a) * to.h * 0.23
  const power = powered ? 9.7 : heavy ? 7.8 : 6.7
  glow(ctx, x, y, power * (0.8 + t), tint, 0.9 - age / 166)
  if (heavy) {
    ring(ctx, to.x, to.foot, 3 + ease(t) * 8, 1.1 + ease(t) * 3.5, tint, t, 0.28, 2.55)
    burst(ctx, to.x, to.foot, age, 'gold', 'mist', 3, 5.2, seed)
  }
  if (tint === 'water') {
    sprite(ctx, 'fx-splash', x, y - 2 * t, 4 + ease(t) * 8, 0, 1 - t)
    burst(ctx, x, y, age, tint, 'drop', 6, power, seed)
  } else if (kind === 'yan') {
    burst(ctx, x, y, age, 'silver', 'mist', powered ? 6 : 3, power * 0.84, seed)
  } else {
    burst(ctx, x, y, age, tint, tint === 'jade' ? 'grain' : 'ember', powered ? 9 : 5, power, seed)
    if (melee)
      burst(
        ctx,
        x,
        y,
        age,
        kind === 'jue' || kind === 'sword' ? 'silver' : 'gold',
        'chip',
        powered || heavy ? 5 : 3,
        power,
        seed + 11,
      )
  }
}

function pour(ctx: Ctx, f: Flash, age: number) {
  const { from, to, seed } = f
  const spout = { x: from.x - from.w * 0.39, y: from.y + from.h * 0.16 }
  const basin = { x: to.x, y: to.y - to.h * 0.19 }
  const head = clamp(age / 290),
    tail = clamp((age - 370) / 285)
  if (head > tail) {
    const stream = (s: number) => {
      const bend = 4 * s * (1 - s)
      return {
        x: mix(spout.x, basin.x, s) - 7.3 * bend + 0.29 * sin(s * 15 + age * 0.022),
        y: mix(spout.y, basin.y, s) - 6 * bend,
      }
    }
    ctx.save()
    ctx.beginPath()
    for (let i = 0; i <= 28; i++) {
      const p = stream(mix(tail, head, i / 28))
      ctx.lineTo(p.x, p.y)
    }
    for (const [color, size] of [
      ['#086cbdba', 2.52],
      ['#2dc9fd', 1.94],
      ['#9cfff7', 0.96],
      ['#fff', 0.42],
    ] as const) {
      ctx.strokeStyle = color
      ctx.lineWidth = size
      ctx.stroke()
    }
    ctx.restore()
    for (let i = 0; i < 6; i++) {
      const s = (age / 293 + i / 6) % 1
      if (s < tail || s > head) continue
      const { x, y } = stream(s)
      ctx.save()
      ctx.translate(x + 1.52 * cos(i * 2), y + 1.44 * sin(i * 2))
      ctx.rotate(atan2(basin.y - spout.y - 24 * (1 - 2 * s), basin.x - spout.x - 29 * (1 - 2 * s)))
      droplet(ctx, 0.67, 'water')
      ctx.restore()
    }
  }
  const t = clamp((age - 242) / 520)
  if (t > 0 && t < 1) {
    sprite(ctx, 'fx-splash', basin.x, basin.y - 2.15, 6 + ease(t) * 11, 0, clamp(2 - 2 * t))
    ring(ctx, basin.x, basin.y, 3 + ease(t) * 7, 1 + ease(t) * 2, 'water', t)
    burst(ctx, basin.x, basin.y, age - 242, 'water', 'drop', 10, 8, seed)
  }
}

function cast(ctx: Ctx, f: Flash, age: number) {
  const {
    from,
    source: { kind },
    seed,
  } = f
  const { x, y, foot, h } = from
  const t = clamp(age / 690)
  switch (kind) {
    case 'jia':
    case 'ma':
    case 'niu':
    case 'yin':
    case 'yue':
    case 'hu':
      ring(ctx, x, foot, 6 + 10 * ease(t), 2 + 5 * ease(t), 'fire', t)
      burst(ctx, x, foot, age, 'fire', 'ember', 10, 8, seed)
      break
    case 'boss':
      for (let i = 0; i < 2; i++) {
        const s = (age - i * 130) / 580
        if (s >= 0 && s < 1) ring(ctx, x, foot, 7 + s * 29, 3 + s * 16, 'fire', s)
      }
      for (let i = 0; i < 6; i++) {
        const a = (i * TAU) / 6 + 0.25
        const r = ease(t) * 19
        sprite(ctx, 'fx-flame', x + cos(a) * r, foot + sin(a) * r * 0.65, 10, a, clamp(1.2 - t * 1.65))
      }
      burst(ctx, x, y, age, 'fire', 'ember', 14, 16, seed)
      break
    case 'ji':
    case 'xue':
    case 'yang':
    case 'bo':
    case 'zhong':
    case 'red-zhong':
      for (let i = 0; i < 3; i++) {
        const s = (age - i * 104) / 490
        if (s >= 0 && s < 1)
          ring(ctx, x, y, 4 + 17 * s, 2.4 + 10 * s, kind === 'zhong' ? 'gold' : 'arcane', s)
      }
      break
    case 'ding':
    case 'li':
    case 'red-li':
    case 'yan': {
      const top = y - h * 0.28
      burst(ctx, x, top, age, 'gold', 'mist', 5, 6.5, seed)
      burst(ctx, x, foot, age, 'fire', 'ember', 6, 6, seed)
      if (kind === 'ding' || kind === 'red-li') {
        const p = clamp(age / 620)
        sprite(
          ctx,
          'meat',
          x,
          top - 1.75 - 5 * sin(p * Math.PI),
          3.4 + 2.5 * sin(p * Math.PI),
          -0.38 + 0.65 * p,
          1 - p * p,
        )
      }
      break
    }
    case 'shao':
    case 'dou':
    case 'gui':
    case 'fu':
      burst(ctx, x, y - h * 0.26, age, 'gold', 'grain', 10, 7.4, seed)
      break
    case 'chan':
    case 'ti':
    case 'lian':
    case 'pan':
    case 'jian':
      burst(ctx, x, y - h * 0.23, age, 'water', 'drop', 8, 7, seed)
      break
    case 'jing':
    case 'long':
    case 'lu':
    case 'gu':
    case 'zun':
    case 'red-zun':
      for (let i = 0; i < 2; i++)
        ring(ctx, x, y, 4 + 9 * ease(t), 3 + 7 * ease(t), 'arcane', t, TAU * t + i * Math.PI, 2.2)
      break
  }
}

export function paintEffect(ctx: Ctx, f: Flash, now: number, reduce: boolean) {
  const {
    event: e,
    from,
    to,
    seed,
    lead,
    source: { kind },
  } = f
  const age = now - e.at
  const { x, y, foot } = to
  if (reduce) {
    if (age >= 0 && age < 170 && (lead || e.effect === 'heal'))
      glow(ctx, x, y, 5, e.effect === 'heal' ? 'jade' : boltStyle(f), 0.58 - age / 290)
    return
  }
  if (lead) {
    const t = clamp(1 + age / lead)
    if (age < 0) {
      if (f.landing) rush(ctx, f, ease(t))
      else if (e.effect !== 'hit') projectile(ctx, f, t)
    }
    if (['ge', 'jue', 'sword', 'mao', 'bixie', 'kou', 'yue'].includes(kind)) blade(ctx, f, age)
    if (age >= 0) impact(ctx, f, age)
    return
  }
  const t = clamp(age / 565)
  switch (e.effect) {
    case 'skill':
    case 'split':
      cast(ctx, f, age)
      break
    case 'combo':
      if (kind === 'yi') pour(ctx, f, age)
      if (kind === 'ding') burst(ctx, to.x, to.y - to.h * 0.27, age, 'gold', 'grain', 9, 7.7, seed)
      break
    case 'cleanse':
      if (kind === 'yi' && !f.powered) pour(ctx, f, age)
      if (e.amount) burst(ctx, x, foot - 3, age, 'water', 'mist', 4, 5.6, seed)
      break
    case 'heal':
      if ((kind === 'he' || kind === 'ti') && e.from !== e.to) pour(ctx, f, age)
      if (kind === 'ding' && e.from !== e.to && t < 0.68) {
        const p = t / 0.68
        const top = { x: from.x, y: from.y - from.h * 0.29 }
        ribbon(ctx, top, to, 7, p, Math.max(0, p - 0.32), 0.85, 'jade')
        sprite(
          ctx,
          'meat',
          mix(top.x, x, p),
          mix(top.y, y, p) - 28 * p * (1 - p),
          4.4,
          p * 0.58,
          clamp((1 - p) * 3),
        )
      }
      ring(ctx, x, foot, 3 + ease(t) * 5, 1.2 + ease(t) * 2, 'jade', t)
      burst(ctx, x, foot - 2, age, 'jade', 'grain', 4, 6.8, seed)
      break
    case 'shield': {
      const p = clamp((age - (kind === 'pan' && f.powered ? 240 : 0)) / 505)
      if (p <= 0 || p >= 1) return
      const tint = kind === 'pan' || kind === 'jian' || kind === 'you' ? 'water' : 'gold'
      const r = to.w * (0.31 + 0.24 * ease(p))
      ring(ctx, x, y, r, to.h * 0.52 + 1.4, tint, 0.12 + 0.88 * p, 0.38, Math.PI - 0.76)
      glow(ctx, x + r * 0.8, y + 2, 3.4, tint, 1 - p)
      break
    }
    case 'haste':
      if (t < 1) {
        for (let i = 0; i < 2; i++) {
          const a = t * 5 + i * Math.PI
          ring(ctx, x, foot - t * 5, 6, 2.4, 'gold', t, a, 1.58)
        }
      }
      break
    case 'burn':
      burst(ctx, x, foot, age, 'fire', 'ember', e.amount ? 3 : 5, 6, seed)
      break
    case 'ko': {
      burst(ctx, x, y, age, 'gold', 'mist', 6, 7.5, seed)
      burst(ctx, x, y, age, 'gold', 'chip', 7, 11, seed)
      burst(ctx, x, y, age, seed % 2 ? 'fire' : 'silver', 'chip', 5, 8, seed + 4)
      ring(ctx, x, foot, 4 + 9 * ease(t), 1 + 4 * ease(t), 'gold', t)
      break
    }
  }
}

function flames(ctx: Ctx, unit: Anchor, time: number) {
  const { x, foot, w } = unit
  const clock = time + x * 1.73
  glow(ctx, x, foot, w * 0.58, 'fire', 0.63)
  ctx.save()
  ctx.translate(x, foot - 1)
  for (let i = -2; i <= 2; i++) {
    const angle = i * 4.73 + clock * 3.8
    const height = 3.7 + 1.2 * sin(angle) + 0.65 * cos(i + clock * 2)
    const r = Math.min(2.6, w * 0.145)
    const bend = sin(angle * 0.73)
    ctx.save()
    ctx.translate(i * r * 0.97, 0.56 * cos(i * 0.91))
    for (const [scale, col] of [
      [1.06, '#c62d0a'],
      [0.97, '#ff6509'],
      [0.71, '#ffc818'],
      [0.44, '#fffda6'],
    ] as const) {
      const h = height * scale,
        b = r * scale
      ctx.fillStyle = col
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.bezierCurveTo(-b * 1.8, -0.4, -0.24 * b, -h * 0.62, bend, -h)
      ctx.bezierCurveTo(b + bend, -h * 0.7, b * 1.6, -0.2, 0, 0)
      ctx.fill()
    }
    const q = (i * 0.44 + clock * 0.46 + 999) % 1
    ctx.globalAlpha = 1 - q
    ctx.fillStyle = i % 2 ? '#fff394' : '#ff7817'
    ctx.beginPath()
    ctx.ellipse(bend, -3.8 - q * 5, 0.28, 0.66, 0.4 * bend, 0, TAU)
    ctx.fill()
    ctx.restore()
  }
  ctx.restore()
}

export function status(ctx: Ctx, u: Fighter, body: Anchor, time: number, reduce: boolean) {
  const { kind, charge } = u
  const { x, y, foot, w, h } = body
  const clock = reduce ? 0 : time * 0.005
  if (u.burning) flames(ctx, body, clock)
  if (u.stunned) {
    for (let i = 0; i < 3; i++) {
      const a = (i * TAU) / 3 + clock * 2
      ring(ctx, x, foot - h * 0.86, 5.6, 1.6, 'arcane', 0.08, a, 1.65)
    }
  }
  if (u.shield > 0) {
    const tint = u.side === 'red' ? 'gold' : 'water'
    const r = w * 0.534 + 0.28
    const v = h * 0.52 + 1.24
    ring(ctx, x, y, r, v, tint, 0.53, 0.12, Math.PI - 0.24)
    ring(ctx, x, y, r - 0.33, v - 0.6, tint, 0.26, 3.68 + 0.21 * sin(clock), 0.66)
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(r, v)
    const sheen = ctx.createRadialGradient(0, 0, 0.6, 0, 0, 1)
    sheen.addColorStop(0, colors[tint][1] + '00')
    sheen.addColorStop(0.97, colors[tint][1] + '4a')
    sheen.addColorStop(1, colors[tint][2] + 'a0')
    ctx.fillStyle = sheen
    ctx.beginPath()
    ctx.arc(0, 0, 1, 0, TAU)
    ctx.fill()
    ctx.restore()
  }
  if (!u.burning && (kind === 'ding' || kind === 'li' || kind === 'yan')) {
    const top = foot - h * (kind === 'ding' ? 0.77 : kind === 'li' ? 0.84 : 0.76)
    const size = 2.9 + 2.05 * charge + sin(clock * 3) * 0.28
    glow(ctx, x, foot - 0.6, size, 'fire', 0.56)
    sprite(ctx, 'fx-flame', x, foot - 0.79, size * 1.25, -Math.PI / 2, 0.98, size * 0.88)
    if (charge > 0.46) {
      if (kind === 'ding') sprite(ctx, 'meat', x + 0.53, top - 0.13 + sin(clock) * 0.24, 3.1)
      for (let i = 0; i < 2; i++) {
        const p = (clock * 0.34 + i * 0.5) % 1
        sprite(
          ctx,
          'fx-cloud',
          x + cos(i * 3 + p) * 1.47,
          top - 0.64 - p * 4,
          1.4 + p * 2.5,
          0.32 * p,
          (1 - p) * 0.88,
        )
      }
    }
  } else if (kind === 'jian' || kind === 'pan') {
    const p = (clock * 0.31) % 1
    ring(
      ctx,
      x,
      foot - h * (kind === 'pan' ? 0.78 : 0.7),
      w * (0.1 + 0.19 * p),
      0.46 + p * 0.54,
      'water',
      0.48 + 0.51 * p,
    )
  } else if (kind === 'yi' && charge > 0.6) {
    ctx.save()
    ctx.translate(x - w * 0.45, y + h * 0.04 + ((clock * 0.43) % 1) * 1.55)
    ctx.rotate(1.5)
    droplet(ctx, 0.78, 'water')
    ctx.restore()
  } else if (
    charge > 0.82 &&
    (kind === 'gu' || kind === 'zun' || kind === 'red-zun' || kind === 'red-gu')
  ) {
    glow(ctx, x, foot - h * 0.89, 2.7 + sin(clock) * 0.46, kind === 'red-gu' ? 'fire' : 'arcane', 0.77)
  }
}

export type Amount = { target: string; at: number; value: number; x: number; y: number }
export function paintAmount(ctx: Ctx, d: Amount, time: number, reduce: boolean) {
  const t = clamp((time - d.at) / 605)
  const gain = d.value > 0
  const ty = d.y - 1.16 - (reduce ? 0 : 4.3 * ease(t))
  const tx = Math.min(92, Math.max(8, d.x + (gain ? -5 : 5)))
  ctx.save()
  ctx.globalAlpha = clamp((1 - t) * 3)
  ctx.textAlign = 'center'
  ctx.font = '900 3.6px digits,sans-serif'
  ctx.lineWidth = 0.91
  ctx.lineJoin = 'round'
  ctx.strokeStyle = gain ? '#113329' : '#321529'
  ctx.fillStyle = gain ? '#c1ff69' : '#fff4bf'
  const label = (gain ? '+' : '−') + Math.abs(d.value)
  ctx.strokeText(label, tx, ty)
  ctx.fillText(label, tx, ty)
  ctx.restore()
}
