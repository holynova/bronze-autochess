import { catalog, classes, enemy, salePrice, traits } from './catalog.ts'
import { cap, onField, opponents, willMerge, type Game } from './game.ts'
import type { Kind, Foe, Piece, Fighter } from './model.ts'
import { squads, type Squad } from './practice.ts'
import { metrics } from './ranking.ts'
import { stats } from './battle.ts'
import { chapterOf } from './history.ts'

export function el<T extends HTMLElement = HTMLElement>(id: string) {
  return document.getElementById(id) as T
}
export const img = (key: string, cls = '') =>
  `<img draggable="false" class="${cls}" alt="" src="/art/${key}.webp">`
export const starRow = (n: number) => img('star').repeat(n)
const paths = {
  refresh: 'M19 9a7.6 7.6 0 0 0-13-2l-2 3m0-6v6h6m-5 5a7.6 7.6 0 0 0 13 2l2-3m0 6v-6h-6',
  close: 'M5 5l14 14M5 19 19 5',
  back: 'm15 5-7 7 7 7',
  sound: 'M3 9h4l5-5v16l-5-5H3z M16 9q3 3 0 6m3-10q6 7 0 14',
  mute: 'M3 9h4l5-5v16l-5-5H3z M16 9l6 6m0-6-6 6',
  menu: 'M4 5h16M4 12h16M4 19h16',
}
export const icon = (key: keyof typeof paths) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" fill="none" stroke-width="2.9" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[key]}"/></svg>`
export function pronunciation(k: Kind) {
  return `<b class="length-${catalog[k].name.length}">${catalog[k].name}</b><small>${catalog[k].pinyin}</small>`
}
export function portrait(k: Kind) {
  return `<span class="portrait ${k} ${catalog[k].job}">${img(k)}</span>`
}
export function jobBadge(k: Kind) {
  const { job } = catalog[k]
  return `<span class="role-badge ${job}" aria-label="${classes[job]}">${img('role-' + job)}<span>${classes[job]}</span></span>`
}
export function hud(g: Game, muted: boolean, battle: boolean, practice?: Squad) {
  el('hud').innerHTML = `<button class="player" aria-label="菜单与玩法" data-action="menu">
    <span class="hp" style="--life:${g.hp}%">${g.hp}</span>${img('mask')}</button>
    <div class="round"><div>第 <strong>${g.round}</strong> 回合</div><span>${battle ? '交战' : g.round === 10 ? '首领战' : '布阵'}</span></div>
    <div class="coins">${img('coin')}<b>${g.gold}</b></div>`
  if (practice)
    el('hud').innerHTML =
      `<button class="practice-exit" data-action="leave-practice">${icon('back')}回到游戏</button>
     <div class="round">演武试招<span>${battle ? '交战' : '布阵'}</span></div><b class="practice-index">阵容 ${practice}/${Object.keys(squads).length}</b>`
  el('tools').innerHTML = `<div>
    ${practice ? '' : `<button class="orb" aria-label="玩法和设置" data-action="menu">${icon('menu')}</button>`}
    <button class="orb" aria-label="${muted ? '开启声音' : '静音'}" data-action="mute">${icon(muted ? 'mute' : 'sound')}</button>
  </div><div>
    <button class="book" aria-label="器灵图鉴" data-action="book">${img('book')}<span>图鉴</span></button>
    <button class="book" aria-label="查看羁绊" data-action="traits">${img('blades')}<span>羁绊 ${traits(onField(g)).active.length}</span></button>
  </div>`
}

export const fieldPoint = (x: number, y: number, fighting = false) => ({
  left: fighting
    ? 50 + (x - 2) * (17.45 - 1.65 * Math.max(0, 1 - y))
    : 16 + x * 17 + (2 - x) * 2 * Math.max(0, 1 - y),
  top: fighting ? 21.8 + 13.35 * y : y <= 2 ? 23.35 + y * 9.5 : 62.5 + (y - 3) * 13.1,
})
export function position(node: HTMLElement, x: number, y: number, fighting = false) {
  const { left, top } = fieldPoint(x, y, fighting)
  node.style.left = left + '%'
  node.style.top = top + '%'
  node.style.zIndex = String(10 + Math.round(y * 10))
}
export function grid() {
  el('cells').innerHTML = Array.from({ length: 15 }, (_, i) => {
    const { left, top } = fieldPoint(i % 5, 3 + Math.floor(i / 5))
    return `<button class="tile" data-slot="${i}" aria-label="我方第${1 + Math.floor(i / 5)}排第${(i % 5) + 1}格" style="left:${left}%;top:${top}%"></button>`
  }).join('')
}
const widths: Record<Kind | Foe, number> = {
  jia: 16,
  yue: 17,
  shao: 14.5,
  mao: 14.7,
  bo: 18.8,
  gou: 14,
  nu: 15,
  ma: 16.8,
  xiong: 19,
  lu: 15.5,
  lian: 15,
  yang: 15.5,
  pushou: 19,
  bixie: 15,
  chan: 14.6,
  jing: 15.6,
  niu: 17,
  xue: 14.6,
  yin: 16,
  xiang: 19,
  long: 15.8,
  ji: 15,
  ti: 15.5,
  kou: 14,
  ding: 18.6,
  pan: 18.5,
  jian: 18.5,
  you: 18.6,
  sword: 15.7,
  gu: 13,
  he: 15,
  dou: 15,
  hu: 17,
  ge: 16.5,
  jue: 15.5,
  gui: 14.5,
  li: 13.4,
  yi: 15.8,
  fu: 14.8,
  yan: 12.8,
  zun: 15.9,
  zhong: 16.2,
  'red-ding': 16.05,
  'red-gu': 10.2,
  'red-li': 12.2,
  'red-zun': 13.7,
  'red-zhong': 11.2,
  boss: 20.3,
}

export function figureSize(p: Piece | Piece<Foe>) {
  return {
    width: widths[p.kind] + (p.star - 1) * 0.52,
    limit: p.kind === 'boss' ? 13.7 : p.kind.startsWith('red-') ? 10 : 11.4,
  }
}

export function makeUnit(p: Piece | Piece<Foe> | Fighter, blue: boolean) {
  const node = document.createElement('button')
  node.className = 'unit ' + (blue ? 'ally' : 'enemy') + ' ' + p.kind
  node.dataset.id = p.id
  node.ariaLabel =
    (blue ? catalog[p.kind as Kind].name : '敌方' + enemy[p.kind as Foe][0]) + ' ' + p.star + '星'
  node.innerHTML = `<span class="base"></span>
    <span class="figure">
    <span class="avatar">${img(p.kind, 'body')}</span>
    <span class="meter"><i></i><em></em></span></span>
    <span class="badges">${p.star > 1 ? starRow(p.star) : ''}</span>`
  const { width, limit } = figureSize(p)
  node.style.setProperty('--width', width + 'cqw')
  node.style.setProperty('--limit', limit + 'cqh')
  if (!blue) node.dataset.foe = p.kind
  return node
}
export function board(g: Game, selected = '', practice?: Squad) {
  const group = el('units')
  group.replaceChildren()
  for (const p of opponents(g.round)) {
    const node = makeUnit(p, false)
    position(node, p.slot % 5, 2 - Math.floor(p.slot / 5))
    group.append(node)
  }
  for (const p of onField(g)) {
    const node = makeUnit(p, true)
    position(node, p.slot % 5, 3 + Math.floor(p.slot / 5))
    node.dataset.slot = String(p.slot)
    const badge = node.querySelector('.badges')!
    const tag = document.createElement('b')
    tag.textContent = catalog[p.kind].name
    tag.className = 'length-' + tag.textContent.length
    badge.prepend(tag)
    if (p.id === selected) node.classList.add('picked')
    group.append(node)
  }
  el('field').classList.remove('planning')
  const cue = el('cue')
  const available = g.shop.filter((offer) => !offer.sold).map((o) => o.kind)
  const tip = (key: string, label: string) => `<span>${img(key)}${label}</span>`
  let advice = ''
  if (practice) advice = tip('blades', '试招不影响闯关存档')
  else if (g.round === 1) {
    if (available.includes('ding') && willMerge(g, 'ding')) advice = tip('star', '买入鼎，三件合成二星')
    else if (available.includes('yi') && available.includes('pan'))
      advice = tip('water', '招募匜和盘，试试接水护盾')
    else if (available.includes('pan') && onField(g).some((p) => p.kind === 'yi'))
      advice = tip('guard', '用盘接住匜倒下的水')
    else if (available.includes('yi') && onField(g).some((p) => p.kind === 'pan'))
      advice = tip('water', '用匜向盘中浇水')
    else if (!available.length && onField(g).length) advice = tip('blades', '阵容就绪，点击开战')
  } else if (g.round === 4) advice = tip('fire', '敌方会放火，试试让匜和盘上阵')
  else if (g.round === 10) advice = tip('fire', '烈焰方鼎来袭，注意灭火')
  cue.innerHTML = selected ? '拖到空格移动，拖到队友身上交换' : advice
}
export function lineup(team: Fighter[]) {
  const bench = el('bench')
  bench.setAttribute('aria-label', '我方实时排行，点头像查看技能')
  const tabs = Object.entries(metrics)
    .map(
      ([key, label]) => `<button data-metric="${key}" aria-pressed="${key === 'damage'}">${label}</button>`,
    )
    .join('')
  const cards = team
    .map((p) => {
      if (p.side !== 'blue') return ''
      const item = catalog[p.kind]
      return `<button class="actor" id="actor-${p.id}" data-actor="${p.kind}" data-star="${p.star}" aria-label="${item.name}，${item.role}，暂停查看技能">
    ${portrait(p.kind)}<b>${item.name}</b><i></i><span class="score">0</span></button>`
    })
    .join('')
  bench.innerHTML = `<div class="rank-tabs"><strong>实时排行</strong>${tabs}</div><div id="rankings">${cards}</div>`
}

export function bench(g: Game, selected = '') {
  el('bench').setAttribute('aria-label', '备战席')
  let html = `<button data-action="traits" aria-label="上阵 ${onField(g).length}，上限 ${cap(g.round)}" class="population"><span>上阵</span>${onField(g).length}/${cap(g.round)}</button>`
  for (let i = 15; i < 20; i++) {
    const p = g.pieces.find((p) => p.slot === i)
    html += `<button data-slot="${i}" class="reserve${p?.id === selected ? ' picked' : ''}" ${p ? 'data-id="' + p.id + '"' : ''} aria-label="备战席${p ? catalog[p.kind].name + p.star + '星' : i - 14 + '空位'}">
      ${p ? img(p.kind) + (p.star > 1 ? '<span class="badges">' + starRow(p.star) + '</span>' : '') : ''}</button>`
  }
  el('bench').innerHTML = html
}
// Short dates for the limited space beside a shop card's purpose.
const shopDates: Partial<Record<Kind, string>> = {
  pushou: '6世纪',
  bixie: '5世纪',
  chan: '北魏',
  jing: '唐',
  niu: '唐',
  xue: '辽',
  yin: '宋',
  xiang: '11世纪',
  ji: '明？',
  ti: '清',
}
export function shop(g: Game) {
  const cards = g.shop
    .map(({ kind: k, sold }, i) => {
      if (sold)
        return `<button class="card bought" data-effect="${k}" aria-label="${catalog[k].name}已招募，听音效">
      ${portrait(k)}${jobBadge(k)}<span class="taken">已招募</span>
      <span class="legend"><span class="name">${pronunciation(k)}</span><span class="use">${catalog[k].use}</span></span>
    </button>`
      const item = catalog[k]
      const merge = willMerge(g, k)
      const chapter = chapterOf(k)
      const featured = chapter.round === g.round
      const era = shopDates[k] ?? chapter.era
      return `<button class="card ${merge ? 'merge' : ''} ${item.cost > g.gold ? 'poor' : ''}" data-shop="${i}" aria-label="购买${item.name}，${classes[item.job]}，${item.cost}金币">
      ${portrait(k)}
      <span class="price">${img('coin')}${item.cost}</span>
      ${merge ? '<span class="up">升星</span>' : jobBadge(k)}
      <span class="legend"><span class="name">${pronunciation(k)}</span><span class="use${featured ? ' featured' : ''}">${featured ? era + '·' : ''}${item.use}</span></span>
    </button>`
    })
    .join('')
  el('dock').innerHTML = `<div class="shop">${cards}</div><div class="actions">
    <button data-action="reroll" class="btn blue reroll" aria-label="刷新商店，1金币">
    <span>${icon('refresh')}刷新</span><small>${img('coin')}1</small></button>
    <button data-action="fight" class="btn gold fight">开战</button></div>`
}
export function practiceDock(key: Squad) {
  const squad = squads[key]
  el('dock').innerHTML =
    `<div class="practice-info"><strong>${squad.title}</strong><p>${squad.guide}</p></div><div class="actions">
  <button class="btn blue" data-action="switch-practice">换阵容</button>
  <button class="btn gold fight" data-action="fight">开战</button></div>`
}

export function inspectPiece(p: Piece, practice?: Squad) {
  const a = catalog[p.kind],
    s = stats(p.kind, p.star)
  el('dock').innerHTML = `<div class="inspect">
      <button class="thumb" data-action="detail" aria-label="查看${a.name}详情">${portrait(p.kind)}<span>详情</span></button>
      <div><button class="listen-effect" data-action="replay">${pronunciation(p.kind)}${icon('sound')}</button>
      <div class="desc">${a.use} · ${a.role}</div>
      <div class="numbers">${img('heart')}${s.hp} ${img('blades')}${s.attack}</div></div>
      <div class="actions"><button class="btn blue" data-action="close-unit">收起</button>
      ${practice ? '<button class="btn gold" data-action="fight">开战</button>' : `<button class="btn sell" data-action="sell">出售 ${img('coin')}${salePrice(p.kind, p.star)}</button>`}</div>
      </div>`
}
