import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { newGame, buy } from '../src/game.ts'

const out = '.audit/sound'
await mkdir(out, { recursive: true })
const server = await preview({ preview: { host: '127.0.0.1', port: 0, open: false }, logLevel: 'silent' })
let browser
try {
  browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome', timeout: 12000 })
  for (const [round, speed] of [
    [4, 1],
    [10, 2],
  ]) {
    const page = await browser.newPage({
      isMobile: true,
      hasTouch: true,
      viewport: { width: 390, height: 844 },
    })
    const game = newGame(222)
    for (const i of [0, 1, 2]) buy(game, i)
    if (round === 10) {
      game.pieces.push({ kind: 'ge', id: 'p' + ++game.serial, slot: 3, star: 2 })
      game.boon = 'music'
    }
    for (const p of game.pieces) game.seen[p.kind] = p.star = 2
    game.round = round
    await page.addInitScript(
      ({ game, speed }) => {
        localStorage.setItem('bronze-arena.run.v1', JSON.stringify(game))
        localStorage.setItem('bronze-arena.speed', String(speed))
        localStorage.setItem('bronze-arena.volume', '1')
        const proto = DynamicsCompressorNode.prototype
        const connect = proto.connect
        proto.connect = function (dest, ...args) {
          if (dest === this.context.destination) {
            const output = this.context.createMediaStreamDestination()
            connect.call(this, output)
            const recorder = new MediaRecorder(output.stream, {
              mimeType: 'audio/webm;codecs=opus',
              audioBitsPerSecond: 192000,
            })
            const frames = []
            recorder.ondataavailable = (e) => frames.push(e.data)
            window.renderMix = () =>
              new Promise((resolve) => {
                recorder.onstop = async () => {
                  const bytes = new Uint8Array(await new Blob(frames).arrayBuffer())
                  let s = ''
                  for (let i = 0; i < bytes.length; i += 16384)
                    s += String.fromCharCode(...bytes.subarray(i, i + 16384))
                  resolve(btoa(s))
                }
                recorder.stop()
              })
            recorder.start()
          }
          return connect.call(this, dest, ...args)
        }
      },
      { game, speed },
    )
    await page.goto('http://127.0.0.1:' + server.httpServer.address().port + '/', {
      waitUntil: 'networkidle',
      timeout: 10000,
    })
    await page.locator('[data-action=fight]').tap({ timeout: 5000 })
    assert.equal(await page.locator('[data-action=speed]').innerText(), speed + '×')
    await page.locator('dialog[open]').waitFor({ timeout: 16000 })
    assert.equal(
      await page.evaluate(() => JSON.parse(localStorage.getItem('bronze-arena.run.v1')).round),
      round,
    )
    await page.waitForTimeout(1960)
    const audio = Buffer.from(await page.evaluate(() => window.renderMix()), 'base64')
    await page.close()
    const file = out + '/round-' + round + '-' + speed + 'x.webm'
    await writeFile(file, audio)
    const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-f', 'f32le', '-'], {
      maxBuffer: 8 * 1024 * 1024,
    })
    const values = new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4)
    let sum = 0,
      peak = 0
    for (const n of values) {
      sum += n * n
      peak = Math.max(peak, Math.abs(n))
    }
    const rms = Math.sqrt(sum / values.length)
    console.log(file, { peak, rms })
    assert(peak < 1 && rms > 0.002)
  }
} finally {
  await browser?.close()
  await server.close()
}
