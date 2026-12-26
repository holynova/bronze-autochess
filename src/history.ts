import type { Kind } from './model.ts'

type Chapter = {
  era: string
  span: string
  title: string
  story: string
  reference: string
  source: string
  pieces: Kind[]
  round?: number
}

const palace = 'https://www.dpm.org.cn/collection/bronzes.html'
const shanghai = 'https://www.shanghaimuseum.cn/mu/frontend/pg/article/id/RI00004029'
const cma = (id: string) => 'https://www.clevelandart.org/art/' + id

// Chapters are thematic. Dates of individual examples, including uncertain dates, live in museum.ts.
export const chapters: Chapter[] = [
  {
    era: '史前至二里头',
    span: '新石器时代晚期至早期王朝',
    title: '从一把刀到一杯酒',
    story:
      '甘肃马家窑文化遗址出土过青铜小刀。到了二里头时期，工匠已能铸出薄壁容器。看这件早期铜斝，能找到三条腿、一个弯把和两根短柱吗？',
    reference: '国博 · 青铜刀',
    source: 'https://www.chnmuseum.cn/zp/zpml/kgfjp/202107/t20210722_250778.shtml',
    pieces: ['jia'],
  },
  {
    era: '商',
    span: '约前 1600—前 1046 年',
    title: '泥范铸出兽面',
    story:
      '工匠把陶范拼成外模，再把铜液浇进外模与内芯的缝隙。祭祀时，鼎盛肉、尊盛酒。再看爵和斝，同有三足，谁的口沿伸得更长？',
    reference: '大都会 · 商周铸铜',
    source: 'https://www.metmuseum.org/essays/shang-and-zhou-dynasties-the-bronze-age-of-china',
    pieces: ['ding', 'jue', 'zun', 'gu', 'you', 'ge', 'yue'],
  },
  {
    era: '西周',
    span: '约前 1046—前 771 年',
    title: '礼器也能记事',
    story:
      '鼎与簋成组出现，吃什么、用多少件器物都和礼制相连。工匠还把册命、赏赐等大事铸成铭文。看看鬲的袋足，再找找甗里让蒸汽通过的小孔。',
    reference: '故宫 · 青铜器',
    source: palace,
    pieces: ['li', 'yan', 'he', 'shao', 'mao'],
  },
  {
    era: '春秋',
    span: '前 770—前 476 年',
    title: '宴席先从洗手开始',
    story:
      '各地诸侯都有自己的礼器。宴前一人拿匜浇水，一人端盘接水。洗过手，簋用来盛饭，豆用来盛菜。把匜和盘一起上阵试试。',
    reference: '上博 · 青铜艺术',
    source: shanghai,
    pieces: ['yi', 'pan', 'gui', 'dou'],
  },
  {
    era: '战国',
    span: '前 475—前 221 年',
    title: '错银入铜，钟声成列',
    story:
      '中原、楚地、吴越、巴蜀各有铸铜风格。工匠把金银嵌进器表的凹槽，深色青铜上就有了亮线。找找带钩和弩托上的银纹，再听听镈和编钟的游戏拟音。',
    reference: '上博 · 青铜艺术',
    source: shanghai,
    pieces: ['hu', 'fu', 'bo', 'zhong', 'gou', 'nu'],
    round: 5,
  },
  {
    era: '秦汉',
    span: '前 221—公元 220 年',
    title: '从诏版到家中一席',
    story:
      '秦统一度量衡，诏书也留在了铜版上。汉代铁器渐普及，西南的滇文化青铜器却迎来盛期。铜器也记录了日常起居。熊镇压住席角，奁收起妆具，博山炉的香烟穿过山峰。',
    reference: '国博 · 秦双诏版',
    source: 'https://www.chnmuseum.cn/zp/zpml/csp/202008/t20200826_247416.shtml',
    pieces: ['xiong', 'lu', 'lian', 'ma', 'yang', 'sword', 'jian'],
    round: 6,
  },
  {
    era: '魏晋南北朝',
    span: '220—589 年',
    title: '瑞兽走上门扉',
    story:
      '魏晋以来，铜被用来表现现实与想象中的动物，鎏金给器物添上一层金色。看看南北朝的三件作品，哪一件不只是雕塑，还曾经衔着门环？',
    reference: '克利夫兰 · 铺首',
    source: cma('1930.731'),
    pieces: ['pushou', 'bixie', 'chan'],
    round: 7,
  },
  {
    era: '隋唐五代',
    span: '581—960 年',
    title: '翻到铜镜背面',
    story:
      '隋唐时期，镜背成了展示花鸟、走兽和藤蔓的地方。这面唐镜用失蜡法铸成，蜡模受热后留下空腔，铜液填进去，连小小的葡萄也能留下来。',
    reference: '克利夫兰 · 唐镜',
    source: cma('1995.354'),
    pieces: ['jing', 'niu'],
    round: 8,
  },
  {
    era: '宋辽金',
    span: '907—1279 年间',
    title: '收藏古器，也铸新物',
    story:
      '北宋宫廷把收藏的古器画进《宣和博古图》。同一时期，不同地区也有各自的铜器传统。辽墓中的金属靴仿照日常穿戴，宋代的狮钮印把小兽变成了握柄。',
    reference: '故宫 · 历代收藏',
    source: palace,
    pieces: ['xue', 'yin', 'xiang'],
    round: 9,
  },
  {
    era: '元',
    span: '1271—1368 年',
    title: '镜背藏着年份',
    story:
      '同样是圆镜，唐镜背上结着葡萄，这面元镜却有两条龙。仔细观察中央的方框，能不能认出“至元四年”？铭文让这件器物有了确切的年份。',
    reference: '克利夫兰 · 纪年镜',
    source: cma('1995.388'),
    pieces: ['long'],
    round: 9,
  },
  {
    era: '明清',
    span: '1368—1912 年',
    title: '古礼与茶水',
    story:
      '元明清的祭祀用器延续了前代仿古的传统。另一方面，壶也有了不同的样貌。对照战国壶和这件清代提梁壶，哪一件能从壶嘴里倒水？',
    reference: '上博 · 仿古礼器',
    source: shanghai,
    pieces: ['ji', 'ti'],
    round: 10,
  },
  {
    era: '近现代',
    span: '20 世纪至今',
    title: '从衣带到公共纪念',
    story:
      '从战国带钩到这枚铜扣，扣合衣带的小物件一直在变。1995 年，中国赠给联合国一座世纪宝鼎。回到商代看看鼎，三足仍在，如今又寄托着和平的愿望。',
    reference: '联合国 · 世纪宝鼎',
    source: 'https://www.un.org/ungifts/zh/node/1353',
    pieces: ['kou'],
    round: 10,
  },
]
export function chapterOf(kind: Kind) {
  return chapters.find((c) => c.pieces.includes(kind))!
}

// Compare the same task or shape across periods without changing the player's collection.
export const comparisons: [Kind, Kind][] = [
  ['jia', 'jue'],
  ['zun', 'yang'],
  ['gou', 'kou'],
  ['jing', 'long'],
  ['hu', 'ti'],
  ['jian', 'jing'],
  ['ge', 'mao'],
  ['shao', 'ding'],
  ['bo', 'zhong'],
  ['you', 'ti'],
]
