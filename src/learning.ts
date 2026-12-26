import type { Kind } from './model.ts'

// The full catalogue also contains archived pieces needed to read earlier saves.
export const lessons = [
  { title: '做饭', hint: '鼎煮肉，鬲煮粥，甗用蒸汽蒸食物。', pieces: ['ding', 'li', 'yan'] },
  { title: '开宴', hint: '簋盛饭，豆盛菜，编钟奏乐。', pieces: ['gui', 'dou', 'zhong'] },
  { title: '洗漱', hint: '匜往下浇水，盘在下面接水。', pieces: ['yi', 'pan', 'jing'] },
  { title: '用酒', hint: '看爵的长嘴、尊的造型和壶的小口。', pieces: ['jue', 'zun', 'hu'] },
  { title: '兵器', hint: '戈横着勾，矛向前刺，剑两侧都有刃。', pieces: ['ge', 'mao', 'sword'] },
] as const satisfies readonly { title: string; hint: string; pieces: readonly Kind[] }[]

export const coreKinds: readonly Kind[] = lessons.flatMap((l) => l.pieces)
export function collected(seen: Partial<Record<Kind, number>>) {
  return coreKinds.filter((k) => seen[k]).length
}
export function classmates(k: Kind) {
  return (
    lessons.find((l) => l.pieces.some((piece) => piece === k))?.pieces.filter((other) => other !== k) ?? []
  )
}
