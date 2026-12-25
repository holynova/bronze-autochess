import type { Kind } from './model.ts'

const cc0 = 'https://creativecommons.org/publicdomain/zero/1.0/'
const cc = (version: string) => 'https://creativecommons.org/licenses/by-sa/' + version + '/'
const cleveland = (no: string) => ({
  credit: '克利夫兰艺术博物馆',
  link: 'https://www.clevelandart.org/art/' + no,
  license: 'CC0',
  url: cc0,
})
const met = (no: string) => ({
  credit: '大都会艺术博物馆',
  link: 'https://www.metmuseum.org/art/collection/search/' + no,
  license: 'CC0',
  url: cc0,
})
function commons(file: string, credit: string, version?: string) {
  return {
    credit,
    link: 'https://commons.wikimedia.org/wiki/File:' + file,
    license: version ? 'CC BY-SA ' + version : 'CC0',
    url: version ? cc(version) : cc0,
  }
}
export type ObjectKey = Kind | 'fangding'

export const museum = {
  you: { title: '青铜方卣', date: '约公元前 1250 至 1046 年', ...cleveland('1963.103') },
  sword: { title: '铜剑', date: '汉代 · 公元前 206 至公元 220 年', ...cleveland('1915.232') },
  gu: { title: '青铜觚', date: '约公元前 1200 年', ...cleveland('1960.43') },
  he: { title: '青铜盉', date: '公元前 11 世纪晚期', ...met('42168') },
  dou: { title: '青铜豆', date: '公元前 6 世纪晚期至前 5 世纪早期', ...met('44784') },
  hu: { title: '青铜壶', date: '公元前 5 世纪初', ...cleveland('1929.984') },
  fangding: { title: '青铜方鼎', date: '商代 · 公元前 13 至 11 世纪', ...met('61326') },
  ding: { title: '青铜鼎', date: '公元前 1200 至 1100 年', ...cleveland('1960.288') },
  gui: { title: '方座簋', date: '公元前 600 至 500 年', ...cleveland('1974.73') },
  yi: { title: '青铜匜', date: '公元前 7 至 6 世纪', ...met('53559') },
  pan: { title: '青铜盘', date: '约公元前 8 至 7 世纪', ...met('61311') },
  jian: { title: '青铜鉴', date: '汉代或更早', ...met('61030') },
  ge: { title: '铜戈', date: '约公元前 1600 至 1050 年', ...cleveland('1937.25') },
  jue: { title: '青铜爵', date: '约公元前 1200 年', ...cleveland('1960.42') },
  zhong: { title: '菱纹组钟', date: '公元前 4 至 2 世纪', ...cleveland('1998.77') },
  fu: {
    title: '蟠虺纹铜簠',
    date: '战国 · 湖南博物院',
    ...commons(
      'Bronze_Fu_of_Pan-Hui_(Dragon_and_Poisonous_Snake)_Patterns,_Warring_States_period,_Hunan_Museum.jpg',
      'Huangdan2060',
    ),
  },
  zun: {
    title: '妇好鸮尊',
    date: '商代晚期 · 河南博物院',
    ...commons('Fuhao_Owl-shaped_bronze_Zun.jpg', 'Greg kf', '3.0'),
  },
  yan: {
    title: '青铜甗',
    date: '周代',
    ...commons('CMOC_Treasures_of_Ancient_China_exhibit_-_bronze_yan.jpg', 'Editor at Large', '2.5'),
  },
  li: {
    title: '青铜鬲',
    date: '西周',
    ...commons('CMOC_Treasures_of_Ancient_China_exhibit_-_bronze_li.jpg', 'Editor at Large', '2.5'),
  },
} satisfies Record<
  ObjectKey,
  { title: string; date: string; credit: string; link: string; license: string; url: string }
>

type Landmark = [left: number, top: number, name: string, description: string]

export const parts: Record<ObjectKey, Landmark[]> = {
  you: [
    [47, 10, '提梁', '从一侧肩部跨到另一侧，可以提起器物。'],
    [49, 27, '方盖', '盖顶有小钮，盖沿与器口相合。'],
    [48, 67, '器腹', '方形器腹鼓起，四面都有凸起的纹饰。'],
  ],
  sword: [
    [50, 19, '剑柄', '手握的位置，末端有环。'],
    [45, 33, '剑格', '剑身与握柄之间的横挡能护手。'],
    [50, 85, '剑锋', '两侧的刃在前端汇成尖锋。'],
  ],
  gu: [
    [47, 23, '侈口', '口沿向外张开，像一朵喇叭花。'],
    [46, 68, '腹部', '细腰下方稍稍鼓起，装饰着花纹。'],
    [48, 89, '圈足', '足底向外张开，支撑细长的器身。'],
  ],
  he: [
    [22, 36, '流', '这根斜伸的细管是出水的地方。'],
    [74, 50, '鋬', '与流相对的弯把手叫鋬（pàn）。'],
    [38, 79, '足', '三个足把圆鼓鼓的器腹支起来。'],
  ],
  dou: [
    [49, 25, '盖钮', '盖顶有一个扁而宽的钮。'],
    [50, 52, '盛盘', '揭开盖子，上面的盘可以盛放菜肴。'],
    [50, 72, '高柄', '细长的柄把盘托高，底座向外展开。'],
  ],
  hu: [
    [50, 23, '壶口', '壶口窄，下面接着短颈。'],
    [69, 36, '小耳', '仔细看，肩部两旁各有一只小耳。'],
    [51, 65, '鼓腹', '圆鼓鼓的器腹是容纳酒液的地方。'],
  ],
  ding: [
    [29, 32, '立耳', '口沿两侧各有一只耳。仔细看，两耳向上立起。'],
    [50, 54, '器腹', '鼓起的腹部用来容纳食物，上面的花纹也很清楚。'],
    [50, 78, '三足', '三只足把圆鼎支起来，器腹下方可以生火。'],
  ],
  gui: [
    [49, 32, '器盖', '盛放熟食后，可以把上面的盖子合上。'],
    [78, 43, '双耳', '左右各有一只耳，这对耳还被做成了动物的模样。'],
    [50, 74, '方座', '这件簋下面是一座方台，所以称它为方座簋。'],
  ],
  yi: [
    [23, 46, '流 liú', '向前伸出的槽叫流。举起匜，水便沿着它流到手上。'],
    [52, 59, '器腹', '器腹可以装水，口部敞开，便于注水。'],
    [77, 47, '鋬 pàn', '流的另一头有弯曲的把手，握住它就能倾斜器身。'],
  ],
  pan: [
    [49, 28, '宽口', '盘口开阔，便于接住洗手时流下的水。'],
    [49, 55, '盘底', '往里面看，盘底还有纹饰。盛水后，水面就在它上方。'],
    [80, 46, '附耳', '这件盘两侧各有一个耳，方便端起。'],
  ],
  li: [
    [22, 18, '立耳', '鬲也可以有向上立起的耳。认鬲还得看看下面的足。'],
    [27, 61, '袋足', '腿和器腹连成一体，里面是空的，火能从下方加热。'],
    [69, 44, '纹饰', '凸起的纹样分布在鼓起的袋足上。'],
  ],
  yan: [
    [48, 35, '甑 zèng', '上面放食物的这一层叫甑，水蒸气从下方穿上来。'],
    [48, 59, '分层处', '这里是上下两层的交界，里面有能通蒸汽的孔。'],
    [36, 71, '鬲 lì', '下面这一层盛水，受热后把水蒸气送到上面。'],
  ],
  fu: [
    [48, 47, '器盖', '盖子与器身的形状相近，翻过来同样能盛食物。'],
    [42, 66, '器身', '下半部是长方形容器。想一想，它和圆腹的簋有何不同？'],
  ],
  jian: [
    [20, 52, '口沿', '敞开的口沿向外展开。看器口的宽度和器身的高度。'],
    [51, 57, '器腹', '装入清水，等水面平静后就可以映出人影。'],
  ],
  jue: [
    [28, 36, '流 liú', '前方伸出的槽叫流。另一端有尖尾，形状不对称。'],
    [48, 26, '柱', '器口有两根立柱，是辨认这件爵的重要线索。'],
    [69, 32, '尾', '尖尖的一端叫尾，它和流朝向相反的方向。'],
    [57, 78, '三足', '长而细的三只足支撑着器身。'],
  ],
  zun: [
    [43, 25, '鸮首', '圆眼睛和弯嘴，像不像一只猫头鹰？鸮读 xiāo。'],
    [52, 59, '器腹', '虽然外形是鸟，内部却是中空的，可以盛酒。'],
    [18, 78, '尾部', '尾巴和两足一起支撑器身，让尊能够站稳。'],
  ],
  zhong: [
    [18, 25, '悬挂处', '把钟悬挂起来，就能留出振动的空间。'],
    [60, 55, '钟身', '这组铜钟共同组成编钟，敲响不同的钟能听到不同的音高。'],
    [81, 83, '钟口', '下方敞开的这一端叫钟口。'],
  ],
  ge: [
    [19, 54, '内 nèi', '靠近后端的部分用来与长柄结合，照片中还留着孔。'],
    [57, 54, '援 yuán', '向前伸出的刃部称为援，用来勾击。长柄已经不在照片中了。'],
  ],
  fangding: [
    [31, 19, '立耳', '两只竖耳高出口沿，和演武场里的烈焰方鼎一样。'],
    [48, 47, '方腹', '器腹四面平直，表面有成排凸起的圆点和纹饰。'],
    [61, 77, '四足', '找一找藏在后面的两只足。这件方鼎有四足，图鉴里的圆鼎有三足。'],
  ],
}
