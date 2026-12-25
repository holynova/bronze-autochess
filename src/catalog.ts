import type { Boon, Foe, Kind, Piece, Star } from './model.ts'

export const classes = {
  tank: '肉盾',
  fighter: '战士',
  assassin: '刺客',
  healer: '治疗',
  mage: '法师',
  support: '辅助',
} as const

type Relic = {
  job: keyof typeof classes
  name: string
  pinyin: string
  use: string
  family: '食器' | '水器' | '酒器' | '乐器' | '兵器'
  role: string
  cost: number
  skill: string
  info: string
  fact: string
}
export const catalog = {
  ding: {
    name: '鼎',
    pinyin: 'dǐng',
    use: '烹煮肉食',
    family: '食器',
    job: 'tank',
    role: '重甲肉盾',
    cost: 2,
    skill: '肉熟啦',
    info: '挨打加快火候。煮好的肉为伤势最重的队友回血，升星后能分给三人、全队。',
    fact: '鼎能烹煮或盛放肉食。看这对竖起来的耳，还有支起器腹的足。圆鼎常有三足，方鼎常有四足。',
  },
  gui: {
    name: '簋',
    pinyin: 'guǐ',
    use: '盛放饭食',
    family: '食器',
    job: 'support',
    role: '后排增益',
    cost: 2,
    skill: '五谷丰登',
    info: '把饭分给伙伴，提升全队攻速。和鼎一起上阵，还能多恢复一次生命。',
    fact: '簋用来盛煮熟的黍、稷等饭食。许多簋有一对耳，下面的圈足像个小底座。',
  },
  yi: {
    name: '匜',
    pinyin: 'yí',
    use: '浇水净手',
    family: '水器',
    job: 'healer',
    role: '净化治疗',
    cost: 2,
    skill: '清水洗洗',
    info: '向灼烧中的伙伴浇水灭火，再为受伤的伙伴回血。盘能接住水，给全队加盾。',
    fact: '前面伸出去的槽叫流，后面弯曲的把手叫鋬（pàn）。握住鋬，把清水从流中倾出，给人洗手。',
  },
  pan: {
    name: '盘',
    pinyin: 'pán',
    use: '承接流水',
    family: '水器',
    job: 'tank',
    role: '前排护盾',
    cost: 2,
    skill: '滴水不漏',
    info: '用盘里的水为最危险的伙伴撑起护盾。与匜一起上阵，还能护住全队。',
    fact: '盘的口很宽，器腹通常较浅。行沃盥（wò guàn）之礼时，一个人持匜浇水，另一个人用盘接住洗手流下的水。',
  },
  li: {
    name: '鬲',
    pinyin: 'lì',
    use: '炊煮粥食',
    family: '食器',
    job: 'healer',
    role: '持续治疗',
    cost: 2,
    skill: '慢火熬粥',
    info: '把粥分给全队，连续三次恢复生命。',
    fact: '看看它鼓鼓的三条腿。鬲的袋足内部中空，能扩大受热面积，可以用来炊煮粥食。',
  },
  yan: {
    name: '甗',
    pinyin: 'yǎn',
    use: '蒸制食物',
    family: '食器',
    job: 'mage',
    role: '控场法师',
    cost: 3,
    skill: '蒸汽爆发',
    info: '下层烧水，蒸汽穿过上层，喷向目标和附近敌人，造成伤害和短暂眩晕。',
    fact: '甗分上下两层，上层甑（zèng）放食物，下层鬲盛水。中间的箅有小孔，让水蒸气穿过去把食物蒸熟。',
  },
  fu: {
    name: '簠',
    pinyin: 'fǔ',
    use: '分盛饭食',
    family: '食器',
    job: 'support',
    role: '分身辅助',
    cost: 3,
    skill: '一分为二',
    info: '开战后器盖落地成为分身，分担火力。两半各自为受伤的伙伴供餐。',
    fact: '簠常呈长方形。盖和器身大小相仿，打开再把盖翻过来，就能分作两件器皿盛饭。',
  },
  jian: {
    name: '鉴',
    pinyin: 'jiàn',
    use: '盛水映照',
    family: '水器',
    job: 'tank',
    role: '反击肉盾',
    cost: 3,
    skill: '以水为镜',
    info: '蓄满水后反射下一次远程普攻，同时获得水盾。',
    fact: '把清水装进宽大的铜鉴，等水面平静，就能看见自己的倒影。有的鉴还可以放冰。',
  },
  jue: {
    name: '爵',
    pinyin: 'jué',
    use: '古代酒器',
    family: '酒器',
    job: 'assassin',
    role: '突袭刺客',
    cost: 1,
    skill: '流光突袭',
    info: '借长流引导冲刺，突袭敌方后排。生命较少，适合放在守卫后面。',
    fact: '爵是古代酒器。前方伸出长流，后方有尖尾，下面是三条细长的足。许多爵的口沿还立着两根柱。',
  },
  zun: {
    name: '鸮尊',
    pinyin: 'xiāo zūn',
    use: '盛放酒液',
    family: '酒器',
    job: 'mage',
    role: '远程法师',
    cost: 3,
    skill: '尊中乾坤',
    info: '器腹蓄满后发射紫焰光球，打击目标和附近的敌人。',
    fact: '鸮就是猫头鹰。鸮尊肚子中空，能盛酒。真实的妇好鸮尊靠两足和尾巴稳稳站立，头后还有盖。',
  },
  zhong: {
    name: '编钟',
    pinyin: 'biān zhōng',
    use: '敲击奏乐',
    family: '乐器',
    job: 'support',
    role: '全队增益',
    cost: 3,
    skill: '金石齐鸣',
    info: '依次敲响铜钟，提升全队攻击速度，为伙伴的技能充能。',
    fact: '把音高不同的钟按次序编排在架上，敲击演奏。钟的大小、形状和厚薄都会影响发出的声音。',
  },
  ge: {
    name: '戈',
    pinyin: 'gē',
    use: '勾击敌人',
    family: '兵器',
    job: 'fighter',
    role: '近战战士',
    cost: 2,
    skill: '横戈一击',
    info: '横扫前方，勾击目标和它身边的敌人。站在前排能更快出手。',
    fact: '戈是装在长柄上的兵器。横向伸出的刃便于勾击。今天看到的许多铜戈只留下了金属部分。',
  },
  you: {
    name: '方卣',
    pinyin: 'fāng yǒu',
    use: '提梁盛酒',
    family: '酒器',
    job: 'tank',
    role: '重甲肉盾',
    cost: 3,
    skill: '合盖固守',
    info: '扣上器盖，为自己和另一名伤势最重的伙伴加盾。',
    fact: '卣是盛酒器。这件方卣有盖，跨过器盖的弓形提梁连着两肩，方便提起器身。',
  },
  sword: {
    name: '剑',
    pinyin: 'jiàn',
    use: '劈砍刺击',
    family: '兵器',
    job: 'assassin',
    role: '追击刺客',
    cost: 2,
    skill: '一剑追击',
    info: '闪到生命比例最低的敌人身边刺击。对生命不足一半的目标造成双倍技能伤害。',
    fact: '剑的两侧都有刃，前端有尖锋。靠近握柄的横挡叫剑格，能保护握剑的手。',
  },
  gu: {
    name: '觚',
    pinyin: 'gū',
    use: '礼仪用酒',
    family: '酒器',
    job: 'mage',
    role: '连击法师',
    cost: 2,
    skill: '流霞连珠',
    info: '从喇叭形的口沿射出三道紫光，依次打击最近的三名敌人。',
    fact: '觚是古代酒器。上端像张开的喇叭，中段收细，下端的圈足向外撇。',
  },
  he: {
    name: '盉',
    pinyin: 'hé',
    use: '盛水注水',
    family: '水器',
    job: 'healer',
    role: '单体治疗',
    cost: 2,
    skill: '细流回春',
    info: '从管状的流中注水，为伤势最重的伙伴恢复生命，并为其充能 20%。',
    fact: '这件青铜盉是盛水、注水的器物。握住侧面的把手倾斜器身，水就能从细长的管状流中倒出。',
  },
  dou: {
    name: '豆',
    pinyin: 'dòu',
    use: '盛放菜肴',
    family: '食器',
    job: 'support',
    role: '供餐辅助',
    cost: 1,
    skill: '高足布菜',
    info: '端起菜肴，给攻击力最高的两名伙伴加速并恢复少量生命。',
    fact: '古代的豆也是一种食器。上面是盛菜的盘，下面有高柄和底座。这件铜豆还配有盖子。',
  },
  hu: {
    name: '壶',
    pinyin: 'hú',
    use: '盛装酒液',
    family: '酒器',
    job: 'fighter',
    role: '冲撞战士',
    cost: 2,
    skill: '满壶冲撞',
    info: '用盛满酒液的圆腹撞击最近的敌人，造成伤害和短暂眩晕。',
    fact: '这件铜壶用来盛酒。壶口比器腹小得多，鼓起的腹部可以容纳酒液。',
  },
} as const satisfies Record<Kind, Relic>

export const enemy = {
  'red-ding': ['方鼎', '结实的前排，会给自己加盾。'],
  'red-gu': ['觚', 'gū，喇叭口酒器。远程攻击，第 4 回合起能点燃目标。'],
  'red-li': ['盖鼎', '能给受伤的伙伴分肉回血。'],
  'red-zun': ['赤鸮尊', '远程攻击，蓄满后击中一片区域。'],
  'red-zhong': ['铜钟', '钟声使附近的敌人短暂眩晕。'],
  boss: ['烈焰方鼎', '每次开盖都会点燃整支队伍。用匜浇水，搭配盘撑住护盾。'],
} satisfies Record<Foe, [string, string]>

export const boons = {
  feast: ['丰盛宴席', '食器的治疗量提高 50%', 'meat'],
  spring: ['清泉不竭', '水器的技能充能速度提高 30%', 'water'],
  music: ['金石之声', '全队普攻速度提高 20%', 'blades'],
} as const satisfies Record<Boon, readonly [string, string, string]>

export const pairs = [
  {
    a: 'ding',
    b: 'gui',
    sound: 'meal',
    name: '有饭有肉',
    desc: '鼎煮肉，簋盛饭。分肉时全队额外回血，攻击加快。',
  },
  {
    a: 'yi',
    b: 'pan',
    sound: 'wash',
    name: '沃盥之礼',
    desc: '匜浇水，盘接水。浇水时全队解除灼烧，获得水盾。',
  },
  {
    a: 'ding',
    b: 'yan',
    sound: 'cook',
    name: '蒸煮双全',
    desc: '鼎烹煮，甗蒸食。蒸汽还会点燃敌人。',
  },
  {
    a: 'gui',
    b: 'fu',
    sound: 'servings',
    name: '盛食成双',
    desc: '簋和簠都盛饭。簠分出的每份饭能多治疗一人。',
  },
  {
    a: 'ding',
    b: 'zhong',
    sound: 'banquet',
    name: '钟鸣鼎食',
    desc: '敲钟开宴。编钟奏乐时全队获得护盾。',
  },
  {
    a: 'zun',
    b: 'jue',
    sound: 'wine',
    name: '酒器满堂',
    desc: '尊与爵同为酒器。鸮尊和爵的技能伤害提高 30%。',
  },
] as const

export function traits(team: Piece[]) {
  const unique = new Set(team.filter((p) => p.slot < 15).map((p) => p.kind))
  const counts = { 食器: 0, 水器: 0, 酒器: 0, 乐器: 0, 兵器: 0 }
  for (const k of unique) counts[catalog[k].family]++
  return { counts, active: pairs.filter((pair) => unique.has(pair.a) && unique.has(pair.b)) }
}

export const numberName = ['', '一', '二', '三'] as const
export const salePrice = (kind: Kind, star: Star) => catalog[kind].cost * [0, 1, 3, 9][star]
