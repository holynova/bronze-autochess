export const kinds = [
  'ding',
  'gui',
  'yi',
  'pan',
  'li',
  'yan',
  'fu',
  'jian',
  'jue',
  'zun',
  'zhong',
  'ge',
  'you',
  'sword',
  'gu',
  'he',
  'dou',
  'hu',
  'jia',
  'yue',
  'shao',
  'mao',
  'bo',
  'gou',
  'nu',
  'ma',
  'xiong',
  'lu',
  'lian',
  'yang',
  'pushou',
  'bixie',
  'chan',
  'jing',
  'niu',
  'xue',
  'yin',
  'xiang',
  'long',
  'ji',
  'ti',
  'kou',
] as const
export type Kind = (typeof kinds)[number]
export const foes = ['red-ding', 'red-gu', 'red-li', 'red-zun', 'red-zhong', 'boss'] as const
export type Foe = (typeof foes)[number]
export type Star = 1 | 2 | 3
export type Boon = 'feast' | 'spring' | 'music'
export type Piece<K extends Kind | Foe = Kind> = { id: string; kind: K; star: Star; slot: number }
export type Fighter = ((Piece & { side: 'blue' }) | (Piece<Foe> & { side: 'red' })) & {
  x: number
  y: number
  hp: number
  maxHp: number
  shield: number
  charge: number
  burning: boolean
  stunned: boolean
}
export type Effect =
  | 'hit'
  | 'bolt'
  | 'heal'
  | 'shield'
  | 'cleanse'
  | 'haste'
  | 'burn'
  | 'stun'
  | 'reflect'
  | 'skill'
  | 'combo'
  | 'split'
  | 'ko'
export type BattleEvent = {
  at: number
  effect: Effect
  from: string
  to: string
  amount?: number
  label?: string
}
export type Frame = { at: number; units: Fighter[] }
export type Report = { frames: Frame[]; events: BattleEvent[]; won: boolean; duration: number }
export type Match = { blue: Piece[]; red: Piece<Foe>[]; round: number; boon?: Boon }
