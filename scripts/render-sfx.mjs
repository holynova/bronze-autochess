import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { copyFile, mkdir, mkdtemp } from 'node:fs/promises'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const server = await createServer({
  server: { host: '127.0.0.1', port: 0, open: false },
  logLevel: 'silent',
})
let browser
try {
  await server.listen()
  browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome', timeout: 12000 })
  const page = await browser.newPage()
  await page.goto('http://127.0.0.1:' + server.httpServer.address().port + '/', { timeout: 10000 })
  const { raw, peak, seconds } = await page.evaluate(async () => {
    const { channel, schedule } = await import('/src/audio.ts')
    const { actions, effects, duos } = await import('/src/cues.ts')
    const rate = 48000
    const seconds = 11.6
    const context = new OfflineAudioContext(2, Math.round(seconds * rate), rate)
    const bus = channel(context, 0.8)
    const bank = await context.decodeAudioData(await (await fetch('/src/bronze.wav')).arrayBuffer())
    for (const [time, cue, x = 0] of [
      [0.08, actions.buy],
      [0.84, actions.second],
      [2.47, effects.ding, -0.13],
      [3.73, effects.gui, 0.13],
      [5.17, duos.wash],
      [6.87, effects.ge, -0.16],
      [7.73, effects.zhong, 0.16],
      [9.11, actions.win],
    ])
      schedule(bus, bank, cue, time, 1, x)
    const out = await context.startRendering()
    const pcm = new Int16Array(out.length * 2)
    let peak = 0
    for (let ch = 0; ch < 2; ch++) {
      const samples = out.getChannelData(ch)
      for (let i = 0; i < out.length; i++) {
        peak = Math.max(peak, Math.abs(samples[i]))
        pcm[2 * i + ch] = Math.round(samples[i] * 32767)
      }
    }
    const bytes = new Uint8Array(pcm.buffer)
    const chunks = []
    for (let i = 0; i < bytes.length; i += 16384)
      chunks.push(String.fromCharCode(...bytes.subarray(i, i + 16384)))
    return { raw: btoa(chunks.join('')), peak, seconds }
  })
  assert(peak > 0.1 && peak < 1, 'Check mix peak ' + peak)
  await mkdir('.audit/sound', { recursive: true })
  const temp = await mkdtemp('.audit/sound/demo-')
  const base = temp + '/bronze-arena-sfx'
  const wav = base + '.wav'
  const mp3 = base + '.mp3'
  const gain = Math.min(1.6, 0.85 / peak)
  execFileSync(
    'ffmpeg',
    [
      '-v',
      'error',
      '-n',
      '-f',
      's16le',
      '-ar',
      '48000',
      '-ac',
      '2',
      '-i',
      '-',
      '-af',
      'volume=' + gain,
      wav,
    ],
    { input: Buffer.from(raw, 'base64') },
  )
  execFileSync('ffmpeg', ['-v', 'error', '-n', '-i', wav, '-codec:a', 'libmp3lame', '-q:a', '2', mp3])
  for (const name of [wav, mp3]) {
    const duration = Number(
      execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', name]),
    )
    assert(Math.abs(duration - seconds) < 0.06)
    execFileSync('ffmpeg', ['-v', 'error', '-xerror', '-i', name, '-f', 'null', '-'])
  }
  await mkdir('release', { recursive: true })
  for (const ext of ['.wav', '.mp3']) await copyFile(base + ext, 'release/bronze-arena-sfx' + ext)
  console.log('Game audio preview', { seconds, peak, gain })
} finally {
  await browser?.close()
  await server.close()
}
