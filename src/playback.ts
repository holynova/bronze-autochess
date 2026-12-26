import { battleRanks, metrics, type Metric } from './ranking.ts'
import { catalog, pairs } from './catalog.ts'
import { duet } from './interactions.ts'
import { el, fieldPoint, figureSize, img, lineup, makeUnit, position } from './view.ts'
import { choreography, type Point, type Strike } from './choreography.ts'
import { paintEffect, paintAmount, status, type Anchor, type Flash, type Amount } from './fx.ts'
import type { AudioDirector } from './audio.ts'
import type { BattleEvent, Fighter, Kind, Report } from './model.ts'

const powers: Record<Kind, string> = {
  jia: '热酒点燃目标',
  yue: '先破盾再劈砍',
  shao: '分汤治疗两人',
  mao: '连续刺向两人',
  bo: '震晕一片并自护',
  gou: '单体加盾加速',
  nu: '直射最远敌人',
  ma: '踏击并自加速',
  xiong: '护住身边一人和自己',
  lu: '香雾群伤并点燃',
  lian: '单体治疗加盾',
  yang: '两名强攻手充能加速',
  pushou: '撑盾并震晕敌人',
  bixie: '扑晕最强攻手',
  chan: '先救急再群疗',
  jing: '发射镜光并反弹',
  niu: '顶撞并加盾',
  xue: '前排三人攻速提升',
  yin: '重击削减充能',
  xiang: '为三人加盾',
  long: '双龙追击残血与远敌',
  ji: '全队充能',
  ti: '注水治疗三人',
  kou: '扣住并眩晕',
  ding: '煮肉为伤员回血',
  gui: '分饭让全队加速',
  yi: '浇水灭火并治疗',
  pan: '接水为队友撑盾',
  li: '熬粥持续恢复生命',
  yan: '喷出蒸汽击晕敌人',
  fu: '分成两半一起供餐',
  jian: '以水为镜反射攻击',
  jue: '长流突袭敌方后排',
  zun: '蓄满酒液，发射光球',
  zhong: '敲钟为队友充能',
  you: '合盖保护自己和伙伴',
  sword: '突刺残血敌人',
  gu: '喇叭口射出三道紫光',
  he: '注水治疗并充能',
  dou: '分菜为主力加速回血',
  hu: '圆腹撞晕敌人',
  ge: '勾击一片敌人',
}
type UnitView = {
  node: HTMLElement
  body: HTMLImageElement
  avatar: HTMLElement
  state: Fighter
  last: Point
  current: Point
  step: number
  lift: number
  lastAttack: number
  lastHit: number
  dash?: { from: Point; to: Point; start: number; end: number }
}

export class Playback {
  private ranks: ReturnType<typeof battleRanks>
  private metric: Metric = 'damage'
  private report: Report
  private audio: AudioDirector
  private done: (won: boolean) => void
  private fighters = new Map<string, UnitView>()
  private flashes: Flash[] = []
  private amounts: Amount[] = []
  private strikes: Strike[]
  private nextStrike = 0
  private aspect = 1
  private cursor = 0
  private frameIndex = -1
  private elapsed = 0
  private wall = 0
  private raf = 0
  private context = el<HTMLCanvasElement>('fx').getContext('2d')!
  private lastCall = -2000
  private combos: Set<string>
  private washes: Set<number>
  private reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  paused = false
  speed = 1

  constructor(report: Report, audio: AudioDirector, speed: number, done: (won: boolean) => void) {
    this.report = report
    const { combos, strikes } = choreography(report)
    this.combos = combos
    this.washes = new Set(
      report.events.filter((e) => e.effect === 'combo' && e.label === '沃盥之礼').map((e) => e.at),
    )
    this.strikes = strikes
    this.audio = audio
    this.speed = speed
    this.done = done
    el('arena').classList.add('playing')
    el('units').replaceChildren()
    lineup(report.frames[0].units)
    this.ranks = battleRanks(report.frames[0].units)
    this.setMetric('damage')
    el('cells').inert = true
    el('cue').textContent = ''
    el('dock').setAttribute('aria-label', '战斗控制')
    el('dock').innerHTML = `<div id="spotlight"><div class="duet">${img('blades')}</div>
      <div><strong>自动交战中</strong><p>点头像暂停看技能</p></div></div>
      <div class="actions"><button class="btn blue" data-action="speed">${speed}×</button>
      <button class="btn gold" data-action="pause">暂停</button></div>`
    this.render()
    this.audio.action('start')
    this.wall = performance.now()
    this.raf = requestAnimationFrame(this.tick)
  }

  setMetric(key: string) {
    if (!Object.hasOwn(metrics, key)) return
    this.metric = key as Metric
    for (const tab of el('bench').querySelectorAll<HTMLElement>('[data-metric]'))
      tab.setAttribute('aria-pressed', String(tab.dataset.metric === key))
    el('rankings').dataset.metric = key
    this.updateScores()
  }

  private updateScores() {
    const rows = this.ranks.sorted(this.metric)
    const max = rows[0]?.[this.metric] || 1
    rows.forEach((row, i) => {
      const node = el('actor-' + row.id)
      const value = String(row[this.metric])
      const order = String(i + 1)
      if (node.style.order !== order) {
        node.style.order = order
        node.classList.toggle('leader', i === 0)
        node.querySelector('i')!.textContent = order
      }
      const score = node.querySelector('.score')!
      if (score.textContent !== value) score.textContent = value
      node.style.setProperty('--score', (100 * row[this.metric]) / max + '%')
      const name = catalog[node.dataset.actor as Kind].name
      node.setAttribute(
        'aria-label',
        `第${order}名，${name}，${metrics[this.metric]}${value}，暂停查看技能`,
      )
    })
  }

  pause(value: boolean) {
    if (value === this.paused) return
    this.paused = value
    for (const animation of this.animations) value ? animation.pause() : animation.play()
    el('arena').classList.toggle('paused', value)
    el('dock').querySelector('[data-action=pause]')!.textContent = value ? '继续' : '暂停'
    if (value) {
      cancelAnimationFrame(this.raf)
      this.audio.stop()
    } else {
      this.wall = performance.now()
      this.raf = requestAnimationFrame(this.tick)
    }
  }
  toggleSpeed() {
    this.speed = this.speed === 1 ? 2 : 1
    for (const animation of this.animations) animation.playbackRate = this.speed
    el('dock').querySelector('[data-action=speed]')!.textContent = this.speed + '×'
  }
  destroy() {
    cancelAnimationFrame(this.raf)
    for (const animation of this.animations) animation.cancel()
    this.animations.clear()
    this.context.resetTransform()
    this.context.clearRect(0, 0, this.context.canvas.width, this.context.canvas.height)
    el('arena').classList.remove('playing', 'paused')
    el('bench').replaceChildren()
    el('cells').inert = false
    el('dock').setAttribute('aria-label', '招募器灵')
  }

  private tick = (now: number) => {
    this.elapsed += Math.max(0, Math.min(90, now - this.wall)) * this.speed
    this.wall = now
    this.render()
    if (this.elapsed >= this.report.duration + 805) {
      this.destroy()
      this.done(this.report.won)
    } else this.raf = requestAnimationFrame(this.tick)
  }

  private sync(at: number, units: Fighter[]) {
    for (const u of units) {
      let visual = this.fighters.get(u.id)
      if (!visual) {
        const node = makeUnit(u, u.side === 'blue')
        node.disabled = true
        el('units').append(node)
        visual = {
          node,
          state: u,
          avatar: node.querySelector<HTMLElement>('.avatar')!,
          body: node.querySelector('img')!,
          step: at - 300,
          lift: 0,
          lastAttack: -1,
          lastHit: -1,
          current: { x: u.x, y: u.y },
          last: { x: u.x, y: u.y },
        }
        this.fighters.set(u.id, visual)
      }
      const { node, state } = visual
      if (u.x !== state.x || u.y !== state.y) {
        visual.last = { x: state.x, y: state.y }
        visual.step = at
      }
      visual.state = u
      node.style.setProperty('--health', (100 * u.hp) / u.maxHp + '%')
      node.style.setProperty('--guard', (100 * u.shield) / u.maxHp + '%')
      node.style.setProperty('--charge', u.charge * 100 + '%')
      node.classList.toggle('ready', u.charge > 0.78)
      node.classList.toggle('stunned', u.stunned)
    }
  }

  private announce(e: BattleEvent, u: Fighter) {
    const pair = e.effect === 'combo' ? pairs.find((p) => p.name === e.label) : null
    if (u.side === 'red' && u.kind !== 'boss') return
    if (!pair && this.combos.has(e.from + '-' + e.at)) return
    if (!pair && this.elapsed - this.lastCall < 1600) return
    const box = el('spotlight')
    let art: string, title: string, desc: string
    if (pair) {
      art = duet(pair.a, pair.b)
      title = pair.name
      desc = pair.desc.split('。')[0]
    } else if (u.side === 'blue') {
      art = `<div class="duet">${img(u.kind)}</div>`
      title = catalog[u.kind].name + ' · ' + catalog[u.kind].skill
      desc = powers[u.kind]
    } else {
      art = `<div class="duet">${img('boss')}</div>`
      title = '烈焰方鼎'
      desc = '开盖点燃全队'
    }
    this.lastCall = this.elapsed
    box.innerHTML = `${art}<div><strong>${title}</strong><p>${desc}</p></div>`
  }

  private animations = new Set<Animation>()

  private motion(node: HTMLElement, frames: Keyframe[], duration: number) {
    if (this.reduce) return
    const anim = node.animate(frames, { duration, easing: 'linear' })
    anim.playbackRate = this.speed
    this.animations.add(anim)
    anim.onfinish = anim.oncancel = () => this.animations.delete(anim)
  }

  private anchor(v: UnitView, at = v.current, lift = v.lift): Anchor {
    const u = v.state
    const { left, top } = fieldPoint(at.x, at.y, true)
    const { width, limit } = figureSize(u)
    const ratio = v.body.naturalHeight / v.body.naturalWidth || 0.83
    const split = u.kind === 'fu' && v.node.matches('.opened,.lid')
    const w = Math.min(width, (limit * this.aspect) / ratio)
    const h = w * ratio * (split ? 0.52 : 1)
    const foot = (top + (u.side === 'blue' ? 5.125 : 4.8375)) * this.aspect - lift
    return { x: left, y: foot - h * 0.48, foot, w, h }
  }

  private launch(strike: Strike) {
    const { event: e, landing, powered, start } = strike
    const f = this.fighters.get(e.from),
      t = this.fighters.get(e.to)
    if (!f || !t) return
    const from = this.anchor(f),
      to = this.anchor(t)
    const lead = e.at - start
    const land = landing ? this.anchor(f, landing, 0) : undefined
    this.flashes.push({
      event: e,
      source: f.state,
      from,
      to,
      landing: land,
      seed: this.nextStrike * 23,
      powered,
      lead,
    })
    if (f.lastAttack === e.at) return
    f.lastAttack = e.at
    if (e.effect === 'bolt') this.audio.impact(t.current.x, true, this.speed === 2)
    if (this.reduce) return
    const k = f.state.kind
    if (landing) {
      f.dash = { from: { ...f.current }, to: landing, start, end: e.at }
      this.motion(
        f.avatar,
        [
          { scale: '1 1', rotate: '0deg' },
          { scale: '1.22 0.78', rotate: '-16deg', offset: 0.26 },
          { scale: '.92 1.08', rotate: '10deg', offset: 0.7 },
          { scale: '1 1', rotate: '0deg' },
        ],
        335,
      )
      return
    }
    const x = to.x - from.x,
      y = to.y - from.y
    const d = Math.hypot(x, y) || 1
    const toward = (n: number) => `${(x * n) / d}cqw ${(y * n) / d}cqw`
    const blade = ['ge', 'jue', 'sword', 'mao', 'bixie', 'kou', 'yue'].includes(k)
    const reach = blade ? 6.3 : e.effect === 'hit' ? 4.9 : 1.7
    const swing = k === 'ge' ? 41 : k === 'jue' || k === 'sword' ? -20 : e.effect === 'hit' ? 7 : 4
    const rest = { translate: '0 0', rotate: '0deg', scale: '1 1' }
    this.motion(
      f.avatar,
      [
        rest,
        { translate: toward(-1.13), rotate: -swing * 0.52 + 'deg', scale: '1.06 .92', offset: 0.18 },
        {
          translate: toward(reach),
          rotate: swing + 'deg',
          scale: blade ? '1.1 .93' : '.99 1.08',
          offset: 0.47,
        },
        { translate: toward(reach * 0.74), rotate: swing * 0.6 + 'deg', scale: '1.04 .97', offset: 0.59 },
        rest,
      ],
      lead / 0.47,
    )
  }

  private record(e: BattleEvent, to: Anchor) {
    if (!e.amount) return
    const gain = e.effect === 'heal'
    if (!gain && e.effect !== 'bolt' && e.effect !== 'hit' && e.effect !== 'reflect') return
    if (e.amount < (gain ? 34 : 66)) return
    const old = this.amounts.find((d) => d.target === e.to && d.value > 0 === gain)
    const value = (gain ? 1 : -1) * e.amount
    if (old && e.at - old.at < 460) {
      old.value += value
      return
    }
    const label = { target: e.to, at: e.at, value, x: to.x, y: to.foot - to.h * 0.74 }
    if (old) Object.assign(old, label)
    else this.amounts.push(label)
  }

  private trigger(e: BattleEvent) {
    const f = this.fighters.get(e.from),
      t = this.fighters.get(e.to)
    if (!f || !t) return
    const to = this.anchor(t),
      from = this.anchor(f)
    const k = f.state.kind
    const paired = this.combos.has(e.from + '-' + e.at)
    if ((e.effect === 'skill' || e.effect === 'split') && f.state.side === 'blue') {
      const actor = el('actor-' + e.from.replace(/-lid$/, ''))
      if (actor)
        this.motion(
          actor,
          [
            {
              filter: 'brightness(1.16)',
              scale: 1.08,
              boxShadow: '0 0 0 .5cqw #fff2a1, 0 0 3cqw .8cqw #ffcd32',
            },
            { filter: 'brightness(1)', scale: 1 },
          ],
          670,
        )
    }
    this.record(e, to)
    if (e.effect === 'hit' || e.effect === 'bolt' || e.effect === 'reflect') {
      if (e.effect === 'reflect') this.audio.skill('reflect', f.current.x, this.speed)
      else if (e.effect === 'hit') this.audio.impact(t.current.x, false, this.speed === 2)
      if (t.lastHit !== e.at) {
        t.lastHit = e.at
        const dir = Math.sign(to.x - from.x)
        this.motion(
          t.body,
          [
            { filter: 'brightness(1.62) saturate(.78)', scale: '1.06 .9', translate: '0 0' },
            {
              filter: 'brightness(1.27)',
              scale: '1.02 .96',
              translate: dir * 0.85 + 'cqw -.46cqw',
              offset: 0.28,
            },
            { filter: 'brightness(1)', scale: '1 1', translate: '0 0' },
          ],
          185,
        )
      }
      return
    }
    if (e.effect === 'skill' || e.effect === 'split' || e.effect === 'combo') {
      this.announce(e, f.state)
      if (e.effect === 'combo') {
        const pair = pairs.find((p) => p.name === e.label)
        if (pair) this.audio.skill(pair.sound, f.current.x, this.speed)
        if (k !== 'yi' && k !== 'ding') return
      } else {
        if (k === 'boss') this.audio.skill('boss', f.current.x, this.speed)
        else if (f.state.side === 'blue' && !paired) this.audio.skill(f.state.kind, f.current.x, this.speed)
        if (e.effect === 'split') {
          f.node.classList.add('opened')
          t.node.classList.add('lid')
          const x = from.x - to.x,
            y = from.foot - to.foot
          this.motion(
            t.body,
            [
              { translate: `${x}cqw ${y}cqw`, rotate: '0deg' },
              { translate: `${x * 0.5}cqw ${y * 0.5 - 9}cqw`, rotate: '90deg' },
              { translate: '0 0', rotate: '180deg' },
            ],
            530,
          )
        } else if (k === 'yi' || k === 'he') {
          this.motion(
            f.body,
            [
              { rotate: '0deg' },
              { rotate: '-23deg', offset: 0.24 },
              { rotate: '-23deg', offset: 0.72 },
              { rotate: '0deg' },
            ],
            690,
          )
        } else if (f.lastAttack !== e.at) {
          this.motion(
            f.avatar,
            [{ scale: 1 }, { scale: 1.09, translate: '0 -8%', offset: 0.32 }, { scale: 1 }],
            410,
          )
        }
      }
    }
    if (e.effect === 'cleanse' && e.amount) this.audio.skill('cleanse', t.current.x, this.speed)
    if (e.effect === 'burn' && !e.amount && k === 'red-gu') this.audio.action('ignite')
    if (e.effect === 'ko') {
      this.audio.action('ko')
      t.node.classList.add('fallen')
      if (t.state.side === 'blue') {
        const id = e.to.replace(/-lid$/, '')
        const alive = [id, id + '-lid'].some((key) => {
          const v = this.fighters.get(key)
          return v && !v.node.classList.contains('fallen')
        })
        if (!alive) el('actor-' + id)?.classList.add('out')
      }
    }
    if (
      e.effect === 'stun' ||
      (e.effect === 'heal' && !e.amount) ||
      (e.effect === 'cleanse' && paired && !e.amount)
    )
      return
    this.flashes.push({
      event: e,
      source: f.state,
      from,
      to,
      seed: this.cursor * 31,
      lead: 0,
      powered: paired || (e.effect === 'shield' && k === 'pan' && this.washes.has(e.at)),
    })
  }

  private place(v: UnitView) {
    if (v.node.classList.contains('fallen')) return
    if (v.dash && this.elapsed >= v.dash.end) {
      v.step = v.dash.end - 300
      v.dash = undefined
    }
    const { dash, state: u } = v
    const time = dash
      ? (this.elapsed - dash.start) / (dash.end - dash.start)
      : (this.elapsed - v.step) / 200
    const t = this.reduce ? 1 : Math.min(1, Math.max(0, time))
    const r = 1 - (1 - t) ** 2
    const start = dash?.from ?? v.last,
      end = dash?.to ?? u
    v.current.x = start.x + (end.x - start.x) * r
    v.current.y = start.y + (end.y - start.y) * r
    const heavy = [
      'ding',
      'pan',
      'jian',
      'you',
      'hu',
      'bo',
      'pushou',
      'xiang',
      'xiong',
      'niu',
      'red-ding',
      'boss',
    ].includes(u.kind)
    v.lift = dash ? 19.2 * r * (1 - r) : (heavy ? 1.12 : 2.45) * Math.sin(Math.PI * t)
    position(v.node, v.current.x, v.current.y, true)
    v.node.style.translate = '0 ' + -v.lift + 'cqw'
  }

  private render() {
    const { frames, events } = this.report
    const ctx = this.context,
      canvas = ctx.canvas
    const ratio = Math.min(2, window.devicePixelRatio)
    const w = Math.round(canvas.clientWidth * ratio),
      h = Math.round(canvas.clientHeight * ratio)
    if (w !== canvas.width || h !== canvas.height) {
      canvas.width = w
      canvas.height = h
    }
    if (!w || !h) return
    this.aspect = h / w
    while (this.frameIndex + 1 < frames.length && frames[this.frameIndex + 1].at <= this.elapsed) {
      const frame = frames[++this.frameIndex]
      this.sync(frame.at, frame.units)
    }
    for (const v of this.fighters.values()) this.place(v)
    while (this.nextStrike < this.strikes.length && this.strikes[this.nextStrike].start <= this.elapsed)
      this.launch(this.strikes[this.nextStrike++])
    const before = this.cursor
    while (this.cursor < events.length && events[this.cursor].at <= this.elapsed) {
      const e = events[this.cursor++]
      this.ranks.record(e)
      this.trigger(e)
    }
    if (this.cursor !== before) this.updateScores()
    ctx.setTransform(w / 100, 0, 0, w / 100, 0, 0)
    ctx.clearRect(0, 0, 100, 100 * this.aspect)
    ctx.lineCap = 'round'
    for (const v of this.fighters.values())
      if (!v.node.classList.contains('fallen'))
        status(ctx, v.state, this.anchor(v), this.elapsed, this.reduce)
    this.flashes = this.flashes.filter((f) => this.elapsed - f.event.at < 810)
    for (const flash of this.flashes) paintEffect(ctx, flash, this.elapsed, this.reduce)
    this.amounts = this.amounts.filter((d) => this.elapsed - d.at < 605)
    for (const d of this.amounts) paintAmount(ctx, d, this.elapsed, this.reduce)
  }
}
