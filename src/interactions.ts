import { catalog, numberName, pairs } from './catalog.ts'
import type { Kind, Piece } from './model.ts'
import { el, img, pronunciation, starRow } from './view.ts'

const decoration: Record<Kind, string> = {
  jia: 'fire',
  yue: 'blades',
  shao: 'rice',
  mao: 'blades',
  bo: 'guard',
  gou: 'guard',
  nu: 'blades',
  ma: 'blades',
  xiong: 'guard',
  lu: 'steam',
  lian: 'heart',
  yang: 'plus',
  pushou: 'guard',
  bixie: 'fx-slash',
  chan: 'heart',
  jing: 'fx-arcane',
  niu: 'fire',
  xue: 'plus',
  yin: 'fire',
  xiang: 'guard',
  long: 'fx-arcane',
  ji: 'plus',
  ti: 'water',
  kou: 'fx-slash',
  ding: 'meat',
  gui: 'rice',
  yi: 'water',
  pan: 'guard',
  li: 'rice',
  yan: 'steam',
  fu: 'rice',
  jian: 'water',
  jue: 'role-assassin',
  zun: 'fx-arcane',
  zhong: 'role-support',
  you: 'guard',
  sword: 'fx-slash',
  gu: 'fx-arcane',
  he: 'water',
  dou: 'rice',
  hu: 'fire',
  ge: 'fx-slash',
}
const reduce = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
let vanish = 0

export function example(k: Kind) {
  const cooking = ['ding', 'li', 'yan', 'jia', 'lu'].includes(k)
  const liquid = ['yi', 'he', 'pan', 'jian', 'ti'].includes(k)
  return `<span class="example ${k}">${img(k, 'subject')}
    ${cooking ? img('fire', 'hearth') + img('steam', 'vapor') : ''}
    ${liquid ? '<span class="ripple"></span>' : ''}
    ${img(decoration[k], 'ingredient')}
    ${k === 'yi' || k === 'he' || k === 'ti' ? img('water', 'pour') : ''}</span>`
}
export function duet(a: Kind, b: Kind) {
  const key = a === 'yi' ? 'washing' : a === 'ding' && b === 'gui' ? 'meal' : 'companions'
  return `<span class="duet ${key}">${img(a, 'first')}${img(b, 'second')}
    ${key === 'washing' ? `<i></i>${img('water', 'stream')}<em></em>` : ''}
    ${key === 'meal' ? img('meat', 'meal-meat') + img('rice', 'meal-rice') : ''}
  </span>`
}

export function dismissFx() {
  clearTimeout(vanish)
  el('celebration').className = ''
  el('celebration').replaceChildren()
}

export function bondScene(pair: (typeof pairs)[number]) {
  dismissFx()
  const box = el('celebration')
  box.className = 'bond-scene'
  box.innerHTML = `<div class="bond-stage">${duet(pair.a, pair.b)}<strong>${pair.name}</strong></div>
    <div class="bond-text">${pair.desc.split('。')[0]}</div>`
  vanish = window.setTimeout(dismissFx, 2450)
}

export function ascend(p: Piece, origins: DOMRect[]) {
  dismissFx()
  const box = el('celebration')
  box.innerHTML = `<div class="reveal">${p.star === 3 ? img('mask', 'crest') : ''}
    <div class="emerging">${img(p.kind)}</div>
    <div class="medal">${starRow(p.star)}</div>
    <div class="callout">${numberName[p.star]}星 · ${pronunciation(p.kind)}
    <span>${catalog[p.kind].use}${p.star === 3 ? ' · 金框已解锁' : ''}</span></div>
    </div>`
  box.className = 'show tier-' + p.star
  if (!reduce()) {
    const center = box.getBoundingClientRect()
    const meetX = center.left + center.width / 2,
      meetY = center.top + center.height * 0.35
    for (const rect of origins.slice(-3)) {
      const x = rect.left + rect.width / 2 - meetX,
        y = rect.top + rect.height / 2 - meetY
      const copy = document.createElement('div')
      copy.className = 'flying'
      copy.innerHTML = img(p.kind)
      box.append(copy)
      copy.animate(
        [
          { transform: `translate3d(${x}px,${y}px,0) scale(.78)`, opacity: 1 },
          {
            transform: `translate3d(${x * 0.6}px,${y * 0.35 - 40}px,0) rotate(11deg)`,
            opacity: 1,
            offset: 0.62,
          },
          { transform: 'translate3d(0,0,0) scale(1.16)', opacity: 0 },
        ],
        { duration: 410, fill: 'both', easing: 'cubic-bezier(.28,.42,.86,.34)' },
      )
    }
    const count = p.star === 3 ? 16 : 9
    for (let n = 0; n < count; n++) {
      const fleck = document.createElement('span')
      fleck.className = 'fleck'
      fleck.innerHTML = img(n % 2 ? 'star' : decoration[p.kind])
      box.append(fleck)
      const a = (n / count) * Math.PI * 2,
        r = 29 + 7 * (n % 2)
      fleck.animate(
        [
          { opacity: 0, transform: 'scale(.3)' },
          { opacity: 1, offset: 0.14 },
          { opacity: 0, transform: `translate(${Math.cos(a) * r}cqw,${Math.sin(a) * r}cqw) rotate(68deg)` },
        ],
        { duration: 950, delay: 320, easing: 'ease-out', fill: 'both' },
      )
    }
  }
  vanish = window.setTimeout(dismissFx, p.star === 3 ? 2400 : 1910)
}

export function arrival(p: Piece, origin: DOMRect) {
  if (reduce()) return
  const node = document.querySelector<HTMLElement>('[data-id="' + p.id + '"]')
  if (!node) return
  const image = node.querySelector('img')
  if (!image) return
  const dest = node.getBoundingClientRect()
  const x = origin.left + origin.width * 0.5 - dest.left - dest.width * 0.5
  const y = origin.top + origin.height * 0.5 - dest.top - dest.height * 0.5
  image.animate(
    [
      { translate: `${x}px ${y}px`, scale: 0.8, rotate: '-10deg' },
      { translate: `${x * 0.45}px ${y * 0.26 - 25}px`, scale: 1.25, rotate: '10deg', offset: 0.58 },
      { translate: '0 0', scale: 1, rotate: '0deg' },
    ],
    { duration: 370, easing: 'ease-out' },
  )
}
