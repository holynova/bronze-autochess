import './game.css'
import './battle.css'
import './panels.css'
import { AudioDirector } from './audio.ts'
import { actions, duos, effects, type Cue } from './cues.ts'
import { summarize } from './summary.ts'
import { simulate } from './battle.ts'
import { ascend, arrival, dismissFx, bondScene } from './interactions.ts'
import { catalog, traits } from './catalog.ts'
import {
  answer,
  buy,
  choose,
  continueRun,
  decode,
  move,
  newGame,
  onField,
  opponents,
  reroll,
  resolveRound,
  sell,
  type Game,
} from './game.ts'
import type { Boon, Kind, Piece, Star } from './model.ts'
import { parts, type ObjectKey } from './museum.ts'
import * as panels from './panels.ts'
import { Playback } from './playback.ts'
import { practiceGame, squads, type Squad } from './practice.ts'
import { bench, board, el, grid, hud, img, inspectPiece, practiceDock, shop } from './view.ts'

const SAVE = 'bronze-arena.run.v1'
const MUTE = 'bronze-arena.mute'
const NAMES = 'bronze-arena.names'
const SPEED = 'bronze-arena.speed'
let saving = true
function load(key: string) {
  try {
    return localStorage.getItem(key)
  } catch {
    saving = false
    return null
  }
}
function save(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    saving = false
  }
}
const seed = () => Math.floor(Math.random() * 4294967296)
const pageMode = new URLSearchParams(location.search).get('demo')
const squadKeys = Object.keys(squads) as Squad[]
const practice = squadKeys.find((k) => k === pageMode)
let g: Game = practice ? practiceGame(practice) : (decode(load(SAVE)) ?? newGame(seed()))
let speed = load(SPEED) === '2' ? 2 : 1
const store = () => {
  if (!practice) save(SAVE, JSON.stringify(g))
}
const sound = new AudioDirector()
const VOLUME = 'bronze-arena.volume'
const savedLevel = Number(load(VOLUME))
if (savedLevel >= 0.1 && savedLevel <= 1) sound.setLevel(savedLevel)
sound.muted = load(MUTE) === '1'
if (!sound.muted) sound.preload()
let names = load(NAMES) !== '0'
el('arena').classList.toggle('hide-names', !names)
const dialog = el<HTMLDialogElement>('dialog')
let selected = ''
let playback: Playback | undefined
const current = () => g.pieces.find((p) => p.id === selected)
let noticeTimer = 0

function notice(message: string) {
  const box = el('notice')
  box.textContent = message
  box.className = 'show'
  clearTimeout(noticeTimer)
  noticeTimer = window.setTimeout(() => (box.className = ''), 1850)
}

function draw() {
  if (playback) return
  hud(g, sound.muted, false, practice)
  board(g, selected, practice)
  bench(g, selected)
  const piece = current()
  if (piece) inspectPiece(piece, practice)
  else if (practice) practiceDock(practice)
  else shop(g)
}
function focus(piece: Piece) {
  const node = document.querySelector<HTMLElement>('[data-id="' + piece.id + '"]')
  if (!node) return
  node.classList.add('recent')
  window.setTimeout(() => node.classList.remove('recent'), 850)
}
function recruit(i: number) {
  const { kind, sold } = g.shop[i]
  if (sold) return
  const before = traits(g.pieces).active
  const card = document.querySelector<HTMLElement>('[data-shop="' + i + '"]')!.getBoundingClientRect()
  const slots = new Map(g.pieces.filter((p) => p.kind === kind).map((p) => [p.slot, p.id]))
  const r = buy(g, i)
  if (r.error) {
    sound.action('error')
    notice(r.error)
    return
  }
  const piece = g.pieces.find((p) => p.id === r.id)!
  const origins = (r.consumed ?? []).map((n) =>
    document.querySelector<HTMLElement>('[data-id="' + slots.get(n) + '"]')!.getBoundingClientRect(),
  )
  selected = ''
  store()
  draw()
  focus(piece)
  const pair = traits(g.pieces).active.find((p) => !before.includes(p))
  if (piece.star !== 1) {
    sound.action(piece.star === 3 ? 'third' : 'second')
    el('notice').className = ''
    ascend(piece, [card, ...origins])
  } else {
    sound.action('buy')
    arrival(piece, card)
    if (pair) {
      el('notice').className = ''
      bondScene(pair)
      sound.demo(duos[pair.sound])
      return
    }
    const label = catalog[kind]
    const placement = piece.slot >= 15 ? '已入备战席' : label.use
    notice(label.name + ' ' + label.pinyin + ' · ' + placement)
  }
}

type Page = 'menu' | 'reset' | 'book' | 'traits' | 'detail' | 'rival' | 'prize'
let page: Page | undefined
let parent: Page | undefined
let chapterIndex = -1
let bookScroll = 0
function openBook(index = -1, scroll = 0) {
  chapterIndex = index
  open('book', panels.book(g, !!practice, index))
  dialog.scrollTop = scroll
}
dialog.addEventListener('change', (e) => {
  if (e.target instanceof HTMLSelectElement && e.target.id === 'era') openBook(Number(e.target.value))
})
let resume = false
let inspected: Kind = 'ding',
  stars: Star = 1
function show(html: string) {
  dialog.innerHTML = html
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
}
function open(name: Page, html: string, from?: Page) {
  if (page === 'book') bookScroll = dialog.scrollTop
  parent = from
  if (!page && playback) {
    resume = !playback.paused
    playback.pause(true)
  }
  page = name
  show(html)
}
function menu() {
  open('menu', panels.menu(g, !!playback, sound.muted, saving, names, sound.volume))
}
function detail(k: Kind, star: Star, back?: Page) {
  inspected = k
  stars = star
  open('detail', panels.detail(k, star, !!back, !practice && back === 'book' && star === 3), back)
  sound.demo(effects[k])
}
function close() {
  page = undefined
  parent = undefined
  if (g.phase === 'end') {
    show(panels.result(g))
    return
  }
  dialog.close()
  if (resume && playback && !document.hidden) playback.pause(false)
  resume = false
}
function back() {
  if (page === 'reset') menu()
  else if (parent === 'book') openBook(chapterIndex, bookScroll)
  else if (parent === 'traits') open('traits', panels.synergies(g))
  else close()
}
function phase() {
  page = undefined
  store()
  if (g.phase === 'prepare') {
    close()
    draw()
  } else if (g.phase === 'quiz') {
    show(panels.quiz(g, sound.muted))
    if (g.question?.mode === 'hear' && !g.question.picked) sound.demo(effects[g.question.target])
  } else if (g.phase === 'choice') show(panels.choice())
  else show(panels.result(g))
}
function restart() {
  playback?.destroy()
  playback = undefined
  sound.stop()
  selected = ''
  g = newGame(seed(), g)
  phase()
}
function start() {
  if (!onField(g).length) {
    notice('把备战席的器灵移到草地上，再开战')
    return
  }
  dismissFx()
  el('notice').className = ''
  selected = ''
  sound.stop()
  hud(g, sound.muted, true, practice)
  const report = simulate({ blue: g.pieces, red: opponents(g.round), round: g.round, boon: g.boon })
  playback = new Playback(report, sound, speed, (won) => {
    playback = undefined
    sound.stop()
    sound.action(won ? 'win' : 'lose')
    if (practice) {
      draw()
      notice(won ? '试招获胜 · 可换阵再试' : '试招结束 · 换个站位再试')
      return
    }
    bench(g)
    resolveRound(g, won, summarize(g.pieces, report.events, g.round))
    hud(g, sound.muted, false, practice)
    phase()
  })
}
function changeMute() {
  sound.muted = !sound.muted
  save(MUTE, sound.muted ? '1' : '0')
  if (sound.muted) sound.stop()
  else {
    sound.unlock()
    sound.action('tap')
  }
  hud(g, sound.muted, !!playback, practice)
  if (page === 'menu') menu()
}

function runAction(key: string) {
  switch (key) {
    case 'close':
      close()
      return
    case 'back':
      back()
      return
    case 'practice':
      location.assign('?demo=1')
      return
    case 'leave-practice':
      location.replace(location.pathname)
      return
    case 'switch-practice':
      location.replace('?demo=' + squadKeys[(squadKeys.indexOf(practice!) + 1) % squadKeys.length])
      return
    case 'menu':
      menu()
      return
    case 'names':
      names = !names
      el('arena').classList.toggle('hide-names', !names)
      save(NAMES, names ? '1' : '0')
      menu()
      return
    case 'reset':
      open('reset', panels.confirmation())
      return
    case 'restart':
      restart()
      return
    case 'prize':
      if (!g.victories) return
      open('prize', panels.prize(page === 'book'), page)
      sound.action('prize')
      return
    case 'prize-effect':
      void audition(actions.prize)
      return
    case 'book':
      openBook()
      return
    case 'traits':
      open('traits', panels.synergies(g))
      return
    case 'photo':
    case 'game-art':
      show(panels.detail(inspected, stars, !!parent, key === 'photo'))
      return
    case 'mute':
      changeMute()
      return
    case 'listen':
      void audition(effects[g.question!.target])
      return
    case 'continue':
      sound.stop()
      continueRun(g)
      phase()
      return
    case 'pause':
      playback?.pause(!playback.paused)
      return
    case 'speed':
      if (playback) {
        playback.toggleSpeed()
        speed = playback.speed
        save(SPEED, String(speed))
      }
      return
  }
  if (playback || g.phase !== 'prepare') return
  const p = current()
  switch (key) {
    case 'fight':
      start()
      break
    case 'close-unit':
      selected = ''
      draw()
      break
    case 'detail':
      if (p) detail(p.kind, p.star)
      break
    case 'replay':
      if (p) void audition(effects[p.kind])
      break
    case 'sell': {
      const price = sell(g, selected)
      if (!price) {
        notice('至少保留一件器灵')
        return
      }
      selected = ''
      store()
      draw()
      notice('售出' + catalog[p!.kind].name + ' · 金币 +' + price)
      sound.action('sell')
      break
    }
    case 'reroll': {
      const error = reroll(g)
      if (error) {
        notice(error)
        sound.action('error')
      } else {
        sound.action('reroll')
        store()
        draw()
      }
      break
    }
  }
}
function relocate(id: string, slot: number) {
  const before = traits(g.pieces).active
  const swapped = g.pieces.some((u) => u.slot === slot)
  const error = move(g, id, slot)
  if (error) {
    sound.action('error')
    notice(error)
    return
  }
  selected = ''
  store()
  draw()
  focus(g.pieces.find((p) => p.id === id)!)
  const pair = traits(g.pieces).active.find((pair) => !before.includes(pair))
  if (pair) {
    bondScene(pair)
    sound.demo(duos[pair.sound])
  }
  sound.action(swapped ? 'swap' : 'move')
}
function select(button: HTMLElement) {
  const { id } = button.dataset
  selected = id && selected !== id ? id : ''
  if (selected) sound.action('lift')
  draw()
}
async function audition(cue: Cue) {
  const panel = dialog.querySelector('.inside')
  const bank = await sound.demo(cue, true)
  if (panel && !panel.isConnected) return
  document.getElementById('sound-status')?.remove()
  if (bank) return
  const message = '音效暂时无法播放，请稍后再试'
  if (!dialog.open || !panel) notice(message)
  else {
    const status = document.createElement('p')
    status.id = 'sound-status'
    status.role = 'status'
    status.textContent = message
    panel.prepend(status)
    panel.querySelector('details')?.setAttribute('open', '')
  }
}

let suppressClick = false
document.addEventListener('click', (event) => {
  if (suppressClick && event.detail > 0) {
    suppressClick = false
    return
  }
  const target = event.target as HTMLElement
  sound.unlock()
  if (target === dialog) {
    const r = dialog.getBoundingClientRect()
    if (
      page &&
      (event.clientX < r.left ||
        event.clientX > r.right ||
        event.clientY < r.top ||
        event.clientY > r.bottom)
    )
      close()
    return
  }
  const button = target.closest('button')
  if (!button) {
    if (!dialog.open && selected) {
      selected = ''
      draw()
    }
    return
  }
  if (dialog.open && !dialog.contains(button)) return
  const d = button.dataset
  if (
    d.action &&
    [
      'menu',
      'back',
      'close',
      'book',
      'traits',
      'game-art',
      'photo',
      'names',
      'speed',
      'close-unit',
      'reset',
    ].includes(d.action)
  )
    sound.action('tap')
  if (d.action) runAction(d.action)
  else if (d.era !== undefined) openBook(Number(d.era))
  else if (d.compare) {
    inspected = d.compare as Kind
    stars = g.seen[inspected] ?? 1
    show(panels.detail(inspected, stars, !!parent, true))
  } else if (d.metric && playback) playback.setMetric(d.metric)
  else if (d.actor && playback) detail(d.actor as Kind, Number(d.star) as Star)
  else if (d.effect) void audition(effects[d.effect as Kind])
  else if (d.pair) void audition(duos[d.pair as keyof typeof duos])
  else if (d.part !== undefined && d.object) {
    sound.action('part')
    const [, , label, description] = parts[d.object as ObjectKey][Number(d.part)]
    dialog
      .querySelectorAll('.point')
      .forEach((point) => point.setAttribute('aria-pressed', String(point === button)))
    el('object-part').innerHTML = `<b>${label}</b> ${description}`
  } else if (d.relic) detail(d.relic as Kind, g.seen[d.relic as Kind] ?? 1, page)
  else if (d.answer && g.phase === 'quiz' && !g.question?.picked) {
    answer(g, d.answer as Kind)
    const q = g.question!
    sound.stop()
    sound.action(q.picked === q.target ? 'right' : 'error')
    phase()
  } else if (d.boon && g.phase === 'choice') {
    choose(g, d.boon as Boon)
    sound.action('boon')
    phase()
    notice('第六回合 · 可上阵 6 件器灵')
  } else if (g.phase === 'prepare' && !playback) {
    if (d.shop !== undefined) recruit(Number(d.shop))
    else if (d.foe) {
      const p = opponents(g.round).find((p) => p.id === d.id)!
      open('rival', panels.rival(p.kind, p.star))
    } else if (d.slot !== undefined) select(button)
  }
})

dialog.addEventListener('input', (event) => {
  const input = event.target
  if (!(input instanceof HTMLInputElement) || input.id !== 'volume') return
  sound.setLevel(input.valueAsNumber / 100)
  save(VOLUME, String(sound.volume))
  dialog.querySelector('output')!.textContent = input.value + '%'
})
dialog.addEventListener('change', (event) => {
  if ((event.target as HTMLElement).id === 'volume') sound.action('part')
})
dialog.addEventListener('cancel', (event) => {
  event.preventDefault()
  if (page) back()
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !dialog.open) {
    if (playback) playback.pause(!playback.paused)
    else if (selected) {
      selected = ''
      draw()
    }
  }
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    playback?.pause(true)
    sound.stop()
    resume = false
  }
})
grid()
draw()
phase()
if (g.phase === 'prepare' && new URLSearchParams(location.search).has('history')) openBook()

type Touch = {
  pointer: number
  button: HTMLButtonElement
  id?: string
  slot?: string
  x: number
  y: number
  holding?: number
  dragging?: boolean
}
let touch: Touch | undefined
let highlighted: HTMLElement | undefined
const ghost = el('pickup')
function dropTarget(x: number, y: number) {
  const candidates = document.elementsFromPoint(x, y)
  return candidates.find(
    (node): node is HTMLElement => node instanceof HTMLElement && node.hasAttribute('data-slot'),
  )
}
function release() {
  if (!touch) return
  clearTimeout(touch.holding)
  if (touch.button.hasPointerCapture(touch.pointer)) touch.button.releasePointerCapture(touch.pointer)
  touch.button.classList.remove('drag-origin')
  el('field').classList.remove('planning')
  ghost.classList.remove('active')
  highlighted?.classList.remove('hover')
  highlighted = undefined
  touch = undefined
}
document.addEventListener('pointerdown', (e) => {
  if (!e.isPrimary || e.button !== 0) return
  suppressClick = false
  sound.unlock()
  if (dialog.open || playback || g.phase !== 'prepare') return
  const button = (e.target as Element).closest<HTMLButtonElement>(
    'button[data-slot][data-id],button[data-shop]',
  )
  if (!button) return
  release()
  const { id, slot, shop } = button.dataset
  touch = { pointer: e.pointerId, x: e.clientX, y: e.clientY, button, id, slot }
  button.setPointerCapture(e.pointerId)
  if (shop !== undefined) {
    const kind = g.shop[Number(shop)].kind
    if (kind)
      touch.holding = window.setTimeout(() => {
        release()
        suppressClick = true
        detail(kind, 1)
      }, 470)
  }
})
document.addEventListener('pointermove', (e) => {
  if (touch?.pointer !== e.pointerId) return
  const { clientX: x, clientY: y } = e
  if (!touch.dragging) {
    if (Math.hypot(touch.x - x, touch.y - y) < 7) return
    clearTimeout(touch.holding)
    if (!touch.id) {
      suppressClick = true
      return
    }
    const piece = g.pieces.find((u) => u.id === touch!.id)
    if (!piece) return
    touch.dragging = true
    ghost.innerHTML = img(piece.kind)
    ghost.classList.add('active')
    touch.button.classList.add('drag-origin')
    el('field').classList.add('planning')
  }
  ghost.style.left = x + 'px'
  ghost.style.top = y + 'px'
  highlighted?.classList.remove('hover')
  const dest = dropTarget(x, y)
  highlighted = dest?.classList.contains('unit')
    ? (el('cells').querySelector<HTMLElement>('[data-slot="' + dest.dataset.slot + '"]') ?? dest)
    : dest
  highlighted?.classList.add('hover')
})
document.addEventListener('pointerup', (e) => {
  if (touch?.pointer !== e.pointerId) return
  const { id, slot, dragging, button } = touch
  release()
  if (!dragging) {
    if (!button.contains(document.elementFromPoint(e.clientX, e.clientY))) suppressClick = true
    return
  }
  suppressClick = true
  const dest = dropTarget(e.clientX, e.clientY)?.dataset.slot

  if (id && dest !== undefined && dest !== slot) relocate(id, Number(dest))
})
document.addEventListener('pointercancel', (e) => {
  if (touch?.pointer === e.pointerId) {
    release()
  }
})
el('arena').addEventListener('contextmenu', (e) => {
  if (!dialog.open) e.preventDefault()
})
