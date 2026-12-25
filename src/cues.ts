import type { Kind } from './model.ts'
import type { clips } from './soundbank.ts'

export type Hit = [clip: keyof typeof clips, delay: number, level: number, rate?: number]
export type Cue = readonly Hit[]

export const effects = {
  ding: [
    ['boil', 0, 0.72, 1.32],
    ['bubble', 0.29, 0.47, 1.26],
    ['pop', 0.83, 0.32, 1.15],
  ],
  gui: [
    ['grain', 0, 0.58, 1.1],
    ['bowl', 0.53, 0.33, 1.18],
  ],
  yi: [['pour', 0, 0.66, 1.1]],
  pan: [
    ['splash', 0, 0.52, 1.45],
    ['drop', 0.18, 0.58],
    ['bowl', 0.23, 0.27, 0.89],
  ],
  li: [
    ['bubble', 0, 0.62, 0.89],
    ['pop', 0.78, 0.38, 0.87],
  ],
  yan: [
    ['rim', 0, 0.26, 1.23],
    ['steam', 0.055, 0.65, 0.87],
  ],
  fu: [
    ['lid', 0, 0.52],
    ['lid', 0.21, 0.41, 0.85],
    ['grain', 0.33, 0.34, 1.25],
  ],
  jian: [
    ['drop', 0, 0.53, 0.71],
    ['jade', 0.21, 0.34, 0.76],
  ],
  jue: [
    ['whoosh', 0, 0.46, 1.33],
    ['chink', 0.16, 0.32, 1.28],
  ],
  zun: [
    ['bubble', 0, 0.53, 1.27],
    ['burst', 0.38, 0.44, 0.79],
  ],
  zhong: [['bell', 0, 0.57]],
  ge: [
    ['whoosh', 0, 0.48, 1.18],
    ['cut', 0.18, 0.52, 0.91],
  ],
  you: [
    ['lid', 0, 0.56, 0.76],
    ['knock', 0.22, 0.48, 0.78],
  ],
  sword: [
    ['chink', 0, 0.42, 1.45],
    ['cut', 0.1, 0.47, 1.32],
  ],
  gu: [
    ['rim', 0, 0.37, 1.35],
    ['burst', 0.14, 0.4, 1.38],
    ['burst', 0.29, 0.25, 1.5],
  ],
  he: [
    ['drop', 0, 0.48, 1.3],
    ['pour', 0.15, 0.45, 1.38],
  ],
  dou: [
    ['bowl', 0, 0.5, 1.38],
    ['grain', 0.18, 0.34, 0.92],
  ],
  hu: [
    ['bubble', 0, 0.48, 0.76],
    ['knock', 0.3, 0.52, 0.86],
  ],
} as const satisfies Record<Kind, Cue>

export const actions = {
  tap: [['tap', 0, 0.33]],
  lift: [['knock', 0, 0.38, 1.35]],
  move: [['place', 0, 0.52, 1.19]],
  swap: [
    ['knock', 0, 0.28],
    ['place', 0.085, 0.42, 1.38],
  ],
  part: [['bowl', 0, 0.25, 1.4]],
  reroll: [
    ['shuffle', 0, 0.49, 1.22],
    ['knock', 0.23, 0.34, 1.35],
  ],
  buy: [
    ['coins', 0, 0.36, 1.35],
    ['place', 0.28, 0.45, 1.28],
  ],
  sell: [['coins', 0, 0.53, 1.09]],
  error: [['error', 0, 0.37, 0.85]],
  second: [
    ['whoosh', 0, 0.29, 1.12],
    ['forge', 0.34, 0.36, 1.13],
    ['rattle', 0.42, 0.31, 1.18],
    ['gong', 0.35, 0.36, 1.26],
  ],
  third: [
    ['fire', 0, 0.29, 1.21],
    ['gong', 0.36, 0.72, 0.88],
    ['forge', 0.38, 0.43, 0.92],
    ['glitter', 0.58, 0.45, 1.16],
  ],
  start: [
    ['drum', 0, 0.62, 0.88],
    ['whoosh', 0.09, 0.36, 0.92],
    ['rim', 0.29, 0.23, 0.93],
  ],
  win: [
    ['gong', 0, 0.42, 1.11],
    ['jade', 0.055, 0.47],
    ['glitter', 0.085, 0.41, 1.29],
  ],
  lose: [
    ['place', 0, 0.38, 0.9],
    ['fall', 0.06, 0.43, 0.84],
    ['error', 0.49, 0.29, 0.79],
  ],
  right: [
    ['jade', 0, 0.44, 1.12],
    ['coins', 0.23, 0.25, 1.24],
  ],
  boon: [
    ['snap', 0, 0.34, 1.04],
    ['glitter', 0.03, 0.39, 1.34],
  ],
  prize: [
    ['gong', 0, 0.56, 0.82],
    ['bell', 0.12, 0.4, 0.8],
    ['glitter', 0.16, 0.34, 0.9],
  ],
  boss: [
    ['gong', 0, 0.38, 0.85],
    ['fire', 0.065, 0.55, 0.85],
    ['burst', 0.37, 0.24, 0.7],
  ],
  cleanse: [
    ['steam', 0, 0.29, 1.33],
    ['drop', 0.16, 0.22, 1.25],
  ],
  reflect: [
    ['chink', 0, 0.21, 0.93],
    ['drop', 0.035, 0.24, 0.8],
  ],
  ignite: [['fire', 0, 0.24, 1.49]],
  ko: [['fall', 0, 0.18, 1.48]],
} as const satisfies Record<string, Cue>
export type Action = keyof typeof actions

export const duos = {
  meal: [
    ['boil', 0, 0.49, 1.48],
    ['grain', 0.55, 0.47, 1.1],
    ['bowl', 0.91, 0.29, 1.25],
  ],
  wash: [
    ['pour', 0, 0.61, 1.14],
    ['splash', 0.36, 0.28, 1.41],
    ['drop', 0.53, 0.44],
    ['bowl', 0.54, 0.23, 0.96],
  ],
  cook: [
    ['boil', 0, 0.52, 1.36],
    ['steam', 0.37, 0.54, 0.88],
  ],
  servings: [
    ['lid', 0, 0.42, 0.83],
    ['lid', 0.19, 0.41, 1.12],
    ['grain', 0.34, 0.44],
  ],
  banquet: [
    ['bell', 0, 0.49, 0.95],
    ['bowl', 0.38, 0.25, 0.79],
    ['boil', 0.45, 0.37, 1.26],
  ],
  wine: [
    ['bubble', 0, 0.52, 1.09],
    ['rim', 0.53, 0.34, 0.97],
  ],
} as const satisfies Record<string, Cue>

export const strikes: Cue[] = [
  [
    ['hit', 0, 0.22, 1.29],
    ['rim', 0.02, 0.075, 0.8],
  ],
  [
    ['knock', 0, 0.18, 0.9],
    ['chink', 0, 0.11, 1.19],
  ],
  [
    ['cut', 0, 0.095, 0.84],
    ['place', 0.021, 0.145, 1.2],
  ],
  [
    ['drum', 0, 0.19, 1.65],
    ['knock', 0, 0.1, 1.33],
  ],
]
export const projectile: Cue = [
  ['whoosh', 0, 0.14, 1.65],
  ['chink', 0.135, 0.055, 1.37],
]
