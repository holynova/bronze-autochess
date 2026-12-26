import { strict as assert } from 'node:assert'
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium, webkit } from 'playwright'
import { preview } from 'vite'
import { catalog } from '../src/catalog.ts'
import { coreKinds as kinds } from '../src/learning.ts'
import { squads } from '../src/practice.ts'
import sharp from 'sharp'

const small = process.argv.includes('--webkit')
const reduce = process.argv.includes('--reduce')
const out = '.audit/art-v51/' + (small ? 'webkit' : 'chrome') + (reduce ? '-reduce' : '')
await mkdir(out, { recursive: true })
const errors = []
const sprites = {}
for (const name of [...kinds, 'boss', 'red-ding', 'red-li', 'red-zun', 'red-gu', 'red-zhong']) {
  const {
    data,
    info: { width, height },
  } = await sharp('dist/art/' + name + '.webp')
    .extractChannel('alpha')
    .raw()
    .toBuffer({ resolveWithObject: true })
  assert.ok(
    [0, width - 1, data.length - width, data.length - 1].every((i) => data[i] < 8),
    name + ' has opaque corners',
  )
  const pixels = data.filter((v) => v > 127).length
  sprites[name] = { width, height, fill: pixels / (width * height) }
}
assert.ok(sprites.ding.fill > sprites.jue.fill * 1.6)
assert.ok(sprites.pan.width / sprites.pan.height > 1.65)
assert.ok(sprites.yan.height > sprites.yan.width)

const server = await preview({ preview: { host: '127.0.0.1', port: 0, open: false }, logLevel: 'silent' })
const url = 'http://127.0.0.1:' + server.httpServer.address().port + '/'
let b
try {
  b = await (small ? webkit : chromium).launch({
    timeout: 12000,
    ...(small ? {} : { channel: process.env.CHROME_CHANNEL || 'chrome' }),
  })
  const viewport = small
    ? { width: 375, height: 667 }
    : reduce
      ? { width: 320, height: 568 }
      : { width: 390, height: 844 }
  const p = await b.newPage({
    viewport,
    deviceScaleFactor: 2,
    hasTouch: true,
    isMobile: true,
    reducedMotion: reduce ? 'reduce' : 'no-preference',
  })
  p.setDefaultTimeout(5500)
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url() + ' ' + r.status())
  })
  await p.addInitScript(() => {
    window.paintCounts = {}
    const draw = CanvasRenderingContext2D.prototype.drawImage
    CanvasRenderingContext2D.prototype.drawImage = function (image, ...args) {
      if (this.canvas.id === 'fx' && image.src) {
        const name = image.src.split('/').pop()
        window.paintCounts[name] = (window.paintCounts[name] || 0) + 1
      }
      return draw.call(this, image, ...args)
    }
  })
  const shot = async (name) => {
    await p.evaluate(async () => {
      await document.fonts.ready
      await Promise.all(Array.from(document.images, (img) => img.decode()))
    })
    await p.screenshot({ path: out + '/' + name + '.png', scale: 'css' })
  }
  const tap = (sel) => p.locator(sel).last().tap()
  const act = (key) => tap('[data-action="' + key + '"]:visible')
  const saved = () => p.evaluate(() => localStorage.getItem('bronze-arena.run.v1'))
  await p.goto(url, { waitUntil: 'networkidle', timeout: 10000 })
  await tap('[data-shop="0"]')
  const before = await saved()
  assert.equal(JSON.parse(before).seen.ding, 2)
  await act('menu')
  await act('practice')
  await p.waitForURL('**/?demo=1')
  const counts = {}
  for (const key of Object.keys(squads)) {
    await p.waitForLoadState('networkidle')
    const squad = squads[key]
    assert.equal(await p.locator('.unit.ally').count(), 6)
    assert.equal(await p.locator('.practice-info strong').innerText(), squad.title)
    await shot('formation-' + key)
    await act('book')
    await p.waitForTimeout(260)
    await shot('book-' + key)
    for (const kind of kinds) {
      assert.equal(
        await p.locator('[data-relic="' + kind + '"] .specimen').getAttribute('src'),
        '/museum/' + kind + '.webp',
      )
      assert.equal(await p.locator('[data-relic="' + kind + '"] .purpose').textContent(), catalog[kind].use)
    }
    await act('close')
    await act('fight')
    await p.locator('.playing').waitFor()
    await p.waitForTimeout(375)
    assert.equal(await p.locator('.actor').count(), 6)
    assert.equal(await p.locator('.playing .unit .badges img:visible').count(), 0)
    const pick = key === '1' ? 'jue' : key === '2' ? 'zhong' : squad.kinds[2]
    await tap('[data-actor="' + pick + '"]')
    await p.locator('.paused').waitFor()
    assert.match(await p.locator('.subtitle').innerText(), new RegExp(catalog[pick].role))
    await p.waitForTimeout(260)
    await shot('inspect-' + key)
    await act('close')
    await p.locator('.playing:not(.paused)').waitFor()
    await p.waitForTimeout(615)
    await act('pause')
    const scores = () =>
      p
        .locator('.actor')
        .evaluateAll((nodes) =>
          nodes
            .sort((a, b) => +a.style.order - +b.style.order)
            .map((n) => Number(n.querySelector('.score').textContent)),
        )
    const first = await scores()
    assert.ok(first[0] > 0)
    assert.deepEqual(
      first,
      [...first].sort((a, b) => b - a),
    )
    for (const m of ['taken', 'heal', 'shield', 'damage']) {
      await tap('[data-metric="' + m + '"][aria-pressed]')
      assert.equal(await p.locator('#rankings').getAttribute('data-metric'), m)
    }
    assert.deepEqual(await scores(), first)
    const freeze = await p.evaluate(() => document.querySelector('#fx').toDataURL())
    await tap('.actor[data-actor="' + pick + '"]')
    await act('close')
    assert.equal(await p.locator('.paused').count(), 1)
    assert.ok((await p.evaluate(() => document.querySelector('#fx').toDataURL())) === freeze)
    await act('pause')
    await p.waitForTimeout(905)
    await shot('cast-' + key)
    await p.waitForTimeout(515)
    assert.ok((await scores()).reduce((a, b) => a + b) > first.reduce((a, b) => a + b))
    await shot('attack-' + key)
    await p.waitForTimeout(380)
    await shot('impact-' + key)
    if ((await p.locator('[data-action=speed]').textContent()) === '1×') await act('speed')
    await p.locator('.practice-info').waitFor({ timeout: 22000 })
    assert.equal(await saved(), before)
    const counts1 = await p.evaluate(() => window.paintCounts)
    assert.equal(counts1['star.webp'], undefined)
    if (!reduce && key === '1')
      for (const name of ['jue', 'fx-flame', 'fx-arcane', 'fx-wave', 'fx-cloud', 'fx-slash', 'fx-splash'])
        assert(counts1[name + '.webp'] > 0, 'Missing ' + name)
    if (reduce)
      for (const key of ['jue', 'fx-wave', 'fx-arcane', 'fx-splash', 'fx-slash'])
        assert.equal(counts1[key + '.webp'], undefined)
    counts[key] = counts1
    console.log('Squad', key, counts1)
    if (key !== Object.keys(squads).at(-1)) {
      await act('switch-practice')
      await p.waitForURL('**/?demo=' + (Number(key) + 1))
    }
  }
  await act('leave-practice')
  await p.waitForURL(url)
  await p.locator('.card.bought').waitFor()
  assert.equal(await saved(), before)
  assert.deepEqual(errors, [])
  await writeFile(
    out + '/report.json',
    JSON.stringify({ viewport, reduce, sprites, counts, errors, savePreserved: true }, null, 2),
  )
  console.log(out, 'PASS')
} finally {
  await b?.close()
  await server.close()
}
