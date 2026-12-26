import sharp from 'sharp'
import { mkdir } from 'node:fs/promises'

const sheets = {
  ritual: ['jia', 'yue', 'shao', 'mao', 'bo', 'gou'],
  han: ['nu', 'ma', 'xiong', 'lu', 'lian', 'yang'],
  silk: ['pushou', 'bixie', 'chan', 'jing', 'niu', 'xue'],
  legacy: ['yin', 'xiang', 'long', 'ji', 'ti', 'kou'],
  expanded: ['you', 'sword', 'gu', 'he', 'dou', 'hu'],
  allies: ['ding', 'gui', 'yi', 'pan', 'zun', 'jue'],
  others: ['li', 'yan', 'fu', 'jian', 'zhong', 'ge'],
  rivals: ['red-ding', 'red-gu', 'red-li', 'red-zun', 'red-zhong', 'boss'],
  badges: ['role-tank', 'role-fighter', 'role-assassin', 'role-healer', 'role-mage', 'role-support'],
  fx: ['fx-flame', 'fx-arcane', 'fx-wave', 'fx-slash', 'fx-splash', 'fx-cloud'],
  icons: [
    'mask',
    'coin',
    'star',
    'book',
    'meat',
    'rice',
    'water',
    'fire',
    'guard',
    'blades',
    'heart',
    'plus',
    'trophy',
    'scroll',
    'steam',
    'gem',
  ],
}

const bounds = {
  ritual: { columns: [0, 512, 1024, 1536] },
  han: { columns: [0, 512, 1024, 1536] },
  silk: { columns: [0, 512, 1024, 1536] },
  legacy: { columns: [0, 512, 1024, 1536] },
  expanded: { columns: [0, 512, 1024, 1536] },
  allies: { columns: [0, 520, 988, 1536], bottom: [0, 516, 1004, 1536], alphaFloor: 205 },
  others: { columns: [0, 506, 1026, 1536] },
  rivals: { columns: [0, 520, 982, 1536], alphaFloor: 209, middle: 498 },
  badges: { columns: [0, 500, 992, 1536] },
  fx: { columns: [0, 496, 1014, 1536], middle: 460 },
}

await mkdir('public/art', { recursive: true })
for (const [sheet, names] of Object.entries(sheets)) {
  const input = sharp('art/' + (sheet === 'icons' ? 'game' : 'roles') + '/' + sheet + '.png')
  const { width, height, hasAlpha } = await input.metadata()
  if (!hasAlpha) throw Error('Missing alpha on ' + sheet)
  const layout = bounds[sheet]
  const { alphaFloor = 0, middle = 512 } = layout ?? {}
  const xs = layout?.columns ?? Array.from({ length: 5 }, (_, i) => Math.round((width * i) / 4))
  const ys = sheet === 'icons' ? [0, 318, 630, 931, height] : [0, middle, height]
  const cols = xs.length - 1
  const pixels = await input.raw().toBuffer()
  if (alphaFloor) {
    for (let a = 3; a < pixels.length; a += 4) {
      pixels[a] = Math.min(255, Math.max(0, ((pixels[a] - alphaFloor) * 255) / (247 - alphaFloor)))
    }
  }
  const source = sharp(pixels, { raw: { width, height, channels: 4 } })
  for (const [i, name] of names.entries()) {
    const col = i % cols,
      row = Math.floor(i / cols)
    const edges = row === 1 && layout?.bottom ? layout.bottom : xs
    const left = edges[col],
      top = ys[row],
      w = edges[col + 1] - left,
      h = ys[row + 1] - top
    const cell = source.clone().extract({ left, top, width: w, height: h })
    const mask = await cell.clone().extractChannel('alpha').raw().toBuffer()
    let x0 = w,
      y0 = h,
      x1 = 0,
      y1 = 0
    for (let j = 0; j < mask.length; j++) {
      if (mask[j] < 90) continue
      const x = j % w,
        y = Math.floor(j / w)
      x0 = Math.min(x0, x)
      x1 = Math.max(x1, x)
      y0 = Math.min(y0, y)
      y1 = Math.max(y1, y)
    }
    if (x1 - x0 < 80 || y1 - y0 < 80) throw Error(name + ' is empty')
    if (layout && (x0 === 0 || x1 === w - 1 || y0 === 0 || y1 === h - 1))
      throw Error(name + ' touches a crop boundary')
    // Leave room around the diagonal sword tip at the corner of its alpha bounds.
    if (['expanded', 'ritual', 'han', 'silk', 'legacy'].includes(sheet)) {
      x0 -= 5
      y0 -= 5
      x1 += 5
      y1 += 5
    }
    const size = sheet === 'fx' ? 192 : cols === 4 || sheet === 'badges' ? 160 : 320
    await source
      .clone()
      .extract({ left: left + x0, top: top + y0, width: x1 + 1 - x0, height: y1 + 1 - y0 })
      .resize(size, size, { fit: 'inside' })
      .webp({ quality: 94, alphaQuality: 96 })
      .toFile('public/art/' + name + '.webp')
  }
}
for (const name of ['court', 'panorama']) {
  await sharp('art/game/' + name + '.png')
    .webp({ quality: name === 'court' ? 93 : 86 })
    .toFile('public/art/' + name + '.webp')
}
