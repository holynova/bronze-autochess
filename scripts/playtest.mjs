import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium, webkit } from 'playwright'
import { preview } from 'vite'
import { kinds } from '../src/model.ts'
import { clips } from '../src/soundbank.ts'
import { effects } from '../src/cues.ts'
import { purchase, benchMove } from './strategy.mjs'

const safari = process.argv.includes('--webkit')
const smoke = process.argv.includes('--smoke')
const quietQuiz = process.argv.includes('--quiet-quiz')
const dir = '.audit/qa/' + (safari ? 'webkit' : 'chrome') + (quietQuiz ? '-quiet' : smoke ? '-smoke' : '')
await mkdir(dir, { recursive: true })
let server, browser
const errors = [],
  heard = new Set()
try {
  if (!process.env.QA_URL) {
    assert(existsSync('dist/index.html'), 'Run pnpm build first')
    server = await preview({ preview: { host: '127.0.0.1', port: 0, open: false }, logLevel: 'silent' })
  }
  const url = process.env.QA_URL ?? 'http://127.0.0.1:' + server.httpServer.address().port + '/'
  browser = await (safari ? webkit : chromium).launch({
    timeout: 12000,
    ...(safari ? {} : { channel: process.env.CHROME_CHANNEL || 'chrome' }),
  })
  const page = await browser.newPage({
    viewport: safari ? { width: 375, height: 667 } : { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  })
  page.setDefaultTimeout(5000)
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url() + ' ' + r.status())
    if (r.url().includes('/voice/')) errors.push('Unexpected voice request')
  })
  page.on('requestfailed', (r) => {
    if (!r.failure().errorText.includes('CANCELLED') && !r.failure().errorText.includes('ABORTED'))
      errors.push(r.url() + ' ' + r.failure().errorText)
  })
  await page.addInitScript(() => {
    Math.random = () => 0.141592653
    window.played = []
    if (window.speechSynthesis)
      window.speechSynthesis.speak = () => {
        throw Error('Unexpected narration')
      }
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      const event = { offset: args[1], duration: args[2], rate: this.playbackRate.value, start: args[0] }
      window.played.push(event)
      this.addEventListener('ended', () => (event.end = this.context.currentTime))
      return start.apply(this, args)
    }
  })
  const listen = async () => {
    const list = await page.evaluate(() => window.played)
    for (const event of list) {
      const key = Object.keys(clips).find((k) => clips[k][0] === event.offset)
      assert(key, 'Sound is outside the effect bank')
      event.key = key
      heard.add(key)
    }
    return list
  }
  const data = () => page.evaluate(() => JSON.parse(localStorage.getItem('bronze-arena.run.v1')))
  const tap = (sel) => page.locator(sel).tap()
  const act = (key) =>
    page
      .locator('[data-action="' + key + '"]:visible')
      .last()
      .tap()
  async function shot(name) {
    await page.evaluate(async () => {
      await document.fonts.ready
      await Promise.all([...document.images].map((i) => i.decode().catch(() => {})))
    })
    await page.screenshot({ path: dir + '/' + name + '.png', scale: 'css' })
  }
  const buy = (i) => tap('[data-shop="' + i + '"]')
  const next = async () => {
    await act('continue')
    if ((await data()).phase === 'quiz') {
      const q = (await data()).question
      await page.waitForTimeout(260)
      await shot(q.mode)
      if (q.mode === 'hear') {
        const n = (await listen()).length
        await act('listen')
        await page.waitForTimeout(180)
        assert.equal((await listen())[n].key, effects[q.target][0][0])
        if (quietQuiz) {
          assert.equal(await page.evaluate(() => localStorage.getItem('bronze-arena.mute')), '1')
          assert.equal(await page.locator('[data-action=listen]').textContent(), '仅试听一次')
        } else await tap('.listen-hint summary')
        assert(await page.locator('.listen-hint p').isVisible())
        await shot('clue')
      }
      const before = await data()
      await tap('[data-answer="' + q.target + '"]')
      assert.equal((await data()).gold, before.gold + 1)
      assert.equal(await page.locator('.option.right').count(), 1)
      if (before.round === 1) {
        await page.reload({ waitUntil: 'networkidle' })
        assert.equal((await data()).gold, before.gold + 1)
        assert.equal(await page.locator('.option.right').count(), 1)
        await shot('correct')
      }
      await act('continue')
    }
    if ((await data()).phase === 'choice') {
      await page.waitForTimeout(260)
      await shot('boons')
      await tap('[data-boon=music]')
      assert.equal((await data()).boon, 'music')
    }
  }
  async function move(id, slot) {
    const from = await page.locator('[data-id="' + id + '"]').boundingBox()
    const to = await page
      .locator((slot < 15 ? '.tile' : '.reserve') + '[data-slot="' + slot + '"]')
      .boundingBox()
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2)
    await page.mouse.down()
    await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 6 })
    await page.mouse.up()
    assert.equal((await data()).pieces.find((p) => p.id === id).slot, slot)
  }
  await page.goto(url, { waitUntil: 'networkidle', timeout: 10000 })
  assert.equal((await data()).round, 1)
  await shot('start')
  await act('menu')
  await page.locator('#volume').press('End')
  assert.equal(await page.locator('output').textContent(), '100%')
  await shot('settings')
  await act('names')
  assert.equal(await page.locator('.ally .badges b:visible').count(), 0)
  await act('names')
  await act('close')
  await act('book')
  await page.waitForTimeout(250)
  await shot('book')
  await tap('[data-era="0"]')
  assert.equal(await page.locator('[data-relic=jia]').count(), 1)
  await tap('[data-era="1"]')
  assert.equal(await page.locator('#era').inputValue(), '1')
  await page.locator('#era').selectOption('7')
  await tap('[data-relic=jing]')
  await act('photo')
  await tap('[data-compare=long]')
  assert.match(await page.locator('figcaption').innerText(), /1338/)
  await act('back')
  assert.equal(await page.locator('#era').inputValue(), '7')
  await page.locator('#era').selectOption('-1')
  assert.equal(await page.locator('.epoch').count(), 12)
  assert.equal(await page.locator('[data-relic]').count(), kinds.length)
  for (const k of kinds) {
    await tap('[data-relic="' + k + '"]')
    await act('photo')
    const photo = page.locator('figure img')
    await photo.evaluate((i) => i.decode())
    assert(await photo.evaluate((i) => i.naturalWidth > 100))
    assert.equal(await page.locator('figcaption a').count(), 2)
    await tap('.point[data-part="0"]')
    assert(await page.locator('#object-part b').count())
    if (k === 'yi') await shot('museum')
    await act('back')
  }
  await page.keyboard.press('Escape')
  await page.locator('#dialog[open]').waitFor({ state: 'hidden' })
  const original = (await data()).pieces
  await tap('[data-id=p1]')
  await tap('[data-id=p2]')
  assert.equal(await page.locator('.picked').getAttribute('data-id'), 'p2')
  await tap('.tile[data-slot="11"]')
  await tap('[data-id=p4]')
  await tap('[data-id=p1]')
  await tap('[data-id=p1]')
  assert.equal(await page.locator('.picked').count(), 0)
  assert.deepEqual((await data()).pieces, original)
  await move('p4', 2)
  assert.equal((await data()).pieces.find((p) => p.id === 'p1').slot, 15)
  await move('p1', 2)
  await move('p4', 11)
  await move('p4', 15)
  assert.equal((await data()).pieces.find((p) => p.id === 'p4').slot, 15)
  if (safari) {
    const card = await page.locator('[data-shop="1"]').boundingBox()
    await page.mouse.move(card.x + card.width * 0.5, card.y + card.height * 0.5)
    await page.mouse.down()
    await page.waitForTimeout(1210)
    await page.mouse.up()
    await page.waitForTimeout(100)
    assert.match(await page.locator('#dialog-title').textContent(), /匜/)
    assert.equal((await data()).gold, 8)
    await shot('longpress')
    await act('close')
  } else {
    const from = await page.locator('[data-id=p4]').boundingBox()
    const to = await page.locator('.tile[data-slot="10"]').boundingBox()
    const cdp = await page.context().newCDPSession(page)
    for (const [type, box] of [
      ['touchStart', from],
      ['touchMove', to],
      ['touchEnd', null],
    ]) {
      const touchPoints = box
        ? [{ x: Math.round(box.x + box.width / 2), y: Math.round(box.y + box.height / 2) }]
        : []
      await cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
    }
    await page.waitForTimeout(270)
    const card = await page.locator('[data-shop="1"]').boundingBox()
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: card.x + card.width * 0.5, y: card.y + card.height * 0.5 }],
    })
    await page.waitForTimeout(1210)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await cdp.detach()
    await page.waitForTimeout(100)
    assert.match(await page.locator('#dialog-title').textContent(), /匜/)
    assert.equal((await data()).gold, 8)
    await page.waitForTimeout(470)
    await shot('longpress')
    await act('close')
    assert.equal((await data()).pieces.find((p) => p.id === 'p4').slot, 10)
    await page.waitForTimeout(250)
    await move('p4', 15)
  }
  await listen()
  for (const cue of Object.values(effects)) assert(heard.has(cue[0][0]), cue[0][0])
  await act('mute')
  await page.reload({ waitUntil: 'networkidle' })
  assert.equal(await page.locator('[aria-label="开启声音"]').count(), 1)
  await act('menu')
  assert.equal(await page.locator('output').textContent(), '100%')
  await act('close')
  await act('book')
  await tap('[data-relic=zhong]')
  assert.deepEqual(await listen(), [])
  await page.route(
    '**/*.wav',
    (route) => route.fulfill({ status: 200, contentType: 'audio/wav', body: 'damaged' }),
    { times: 1 },
  )
  await tap('[data-effect=zhong]')
  await page.locator('#sound-status').waitFor()
  assert.deepEqual(await listen(), [])
  await tap('[data-effect=zhong]')
  await page.waitForFunction(() => window.played.length > 0)
  assert.equal(await page.locator('#sound-status').count(), 0)
  await act('back')
  await act('close')
  assert.deepEqual(
    (await listen()).map((event) => event.key),
    ['bell'],
  )
  assert.equal(await page.evaluate(() => localStorage.getItem('bronze-arena.mute')), '1')
  assert.equal(await page.locator('[aria-label="开启声音"]').count(), 1)
  await act('mute')
  await buy(0)
  await page.waitForTimeout(810)
  await shot('merge')
  assert.equal((await data()).pieces.find((u) => u.kind === 'ding').star, 2)
  assert((await listen()).some((s) => s.key === 'forge'))
  assert((await page.evaluate(() => window.played)).some((s) => s.duration > 0.3))
  await buy(1)
  await buy(2)
  await page.waitForTimeout(1050)
  await shot('duet')
  assert.equal((await data()).gold, 2)
  const mergeAudio = (await listen()).find((s) => s.key === 'forge')
  assert(
    mergeAudio.end - mergeAudio.start >= mergeAudio.duration / mergeAudio.rate - 0.08,
    'Merge clang cut off',
  )
  await act('traits')
  assert.equal(await page.locator('.pair.active').count(), 2)
  await page.waitForTimeout(250)
  await shot('traits')
  await tap('.pair-sound[data-pair="wash"]')
  await page.waitForTimeout(250)
  const washing = (await listen()).slice(-4)
  assert.deepEqual(
    washing.map((s) => s.key),
    ['pour', 'splash', 'drop', 'bowl'],
  )
  await act('close')
  await page.waitForTimeout(1740)
  await shot('team')
  const history = []
  let tripleRound
  for (let r = 1; r <= 10; r++) {
    if (r > 1) {
      let rerolls = 0
      for (let i = 0; i < 16; i++) {
        const plan = benchMove(await data())
        if (plan) await move(plan.id, plan.slot)
        const g = await data()
        const k = purchase(g)
        if (k !== undefined) await buy(k)
        else if (g.gold >= 4 && rerolls++ < 2) await act('reroll')
        else break
      }
    }
    const g = await data()
    assert.equal(g.round, r)
    if (r === 10 || r === 6) await shot('round-' + r)
    if (quietQuiz && (r === 5 || r === 6)) await act('mute')
    const beforeBattle = await page.evaluate(() => window.played.length)
    await act('fight')
    if (r === 1) {
      await page.waitForTimeout(360)
      await act('pause')
      await act('book')
      await act('close')
      assert.equal(await page.locator('[data-action=pause]').textContent(), '继续')
      await act('pause')
      await page.waitForTimeout(1790)
      await shot('combat')
      await page.waitForTimeout(750)
      await shot('water')
      await act('speed')
    }
    await page.locator('dialog[open]').waitFor({ timeout: 21000 })
    await page.waitForTimeout(270)
    const result = await data()
    const battleAudio = (await listen()).slice(beforeBattle)
    const sounds = battleAudio.map((s) => s.key)
    if (quietQuiz && r === 5) assert.deepEqual(sounds, [])
    else assert(sounds.includes('drum'))
    if (r === 4 || r === 10) {
      const ignition = sounds.indexOf('fire')
      const pour = sounds.indexOf('pour', ignition + 1)
      const splash = sounds.indexOf('splash', pour + 1)
      assert(
        ignition >= 0 && pour > ignition && splash > pour,
        'Missing fire → pour → splash in round ' + r + ' ' + sounds.join(' '),
      )
      assert(sounds.includes('steam'), 'No extinguishing sound in wave ' + r)
      await writeFile(dir + '/wave-' + r + '.json', JSON.stringify(battleAudio, null, 2))
    }
    history.push({
      sounds: [...new Set(sounds)],
      round: r,
      hp: result.hp,
      wins: result.wins,
      roster: g.pieces.filter((p) => p.slot < 15).map((u) => u.kind + u.star),
    })
    console.log('Round', r, result.phase, result.lastWin ? 'won' : 'lost', result.hp, 'HP')
    if (r === 1 || result.phase === 'end') await shot(result.phase)
    if (result.phase === 'end') break
    await next()
    if (r === 5) {
      const events = (await listen()).slice(beforeBattle)
      assert.equal(
        events.some((event) => event.key === 'snap'),
        !quietQuiz,
      )
    }
    if (smoke) break
  }
  if (!smoke) {
    const end = await data()
    assert.equal(end.round, 10)
    assert.equal(end.phase, 'end')
    assert.equal(end.victories, 1)
    await listen()
    assert(heard.has('fire') && heard.has('drop') && heard.has('forge'))
    await act('prize')
    await tap('.point[data-part="2"]')
    await shot('prize')
    await act('back')
    await act('restart')
    assert.deepEqual((await data()).seen, end.seen)
    assert.equal((await data()).round, 1)
    await act('book')
    await act('prize')
    await act('back')
    await page.keyboard.press('Escape')
    await page.locator('#dialog[open]').waitFor({ state: 'hidden' })
    await tap('[data-id=p4]')
    await act('sell')
    assert.equal((await data()).pieces.length, 3)
    for (const id of ['p1', 'p2', 'p3']) {
      await tap('[data-id="' + id + '"]')
      await act('sell')
    }
    assert.equal((await data()).pieces.length, 1)
    await act('close-unit')
    await move('p3', 15)
    await act('fight')
    assert.match(await page.locator('#notice').textContent(), /备战席/)
    await act('menu')
    await act('reset')
    await act('back')
    await act('close')
    assert.equal((await data()).pieces.length, 1)
    await act('menu')
    await act('reset')
    await act('restart')
    assert.equal((await data()).pieces.length, 4)
    await act('fight')
    await act('menu')
    await act('reset')
    await act('restart')
    await page.waitForTimeout(520)
    assert.equal((await data()).phase, 'prepare')
    assert.equal(await page.locator('.playing').count(), 0)
    assert.deepEqual((await data()).seen, end.seen)
    for (const id of ['p2', 'p3']) {
      await tap('[data-id="' + id + '"]')
      await act('sell')
    }
    for (let step = 0; step < 36; step++) {
      const g = await data()
      if (g.seen.ding === 3) {
        tripleRound = g.round
        break
      }
      const card = g.shop.findIndex((o) => !o.sold && o.kind === 'ding')
      if (card >= 0 && g.gold >= 2) await buy(card)
      else if (g.gold > 2) await act('reroll')
      else {
        await act('fight')
        await page.locator('dialog[open]').waitFor({ timeout: 21000 })
        assert.equal((await data()).phase, 'result')
        await act('continue')
        const after = await data()
        if (after.phase === 'quiz') {
          await tap('[data-answer="' + after.question.target + '"]')
          await act('continue')
        }
      }
    }
    assert.equal(tripleRound, 3)
    await page.waitForTimeout(850)
    assert((await listen()).slice(-4).some((s) => s.key === 'forge'))
    await shot('triple')
    await page.reload({ waitUntil: 'networkidle' })
    await act('book')
    const mastered = page.locator('.mastered[data-relic=ding]')
    assert.equal(await mastered.locator('.badges img').count(), 3)
    await mastered.tap()
    assert.match(await page.locator('#dialog-title').textContent(), /三星收藏/)
    await page.waitForTimeout(280)
    await shot('mastered')
    await act('back')
    await act('close')
    const gold = (await data()).gold
    for (let i = 0; i < gold; i++) await act('reroll')
    assert.equal((await data()).gold, 0)
    await act('reroll')
    assert.match(await page.locator('#notice').textContent(), /刷新需要/)
    assert.equal((await listen()).at(-1).key, 'error')
    const missing = Object.keys(clips).filter((key) => !heard.has(key))
    assert.deepEqual(missing, quietQuiz ? ['snap'] : [])
    console.log(
      'Triple ding earned in round',
      tripleRound,
      'and',
      heard.size,
      'audio slices triggered. Skipped:',
      missing,
    )
  }
  assert.deepEqual(errors, [])
  await writeFile(
    dir + '/report.json',
    JSON.stringify({ history, heard: [...heard], mergeAudio, tripleRound, errors }, null, 2),
  )
  console.log('OK', dir)
} finally {
  await browser?.close()
  await server?.close()
}
