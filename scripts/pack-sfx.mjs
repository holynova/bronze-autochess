import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'

const regions = {
  knock: ['market', 0.045, 0.23],
  tap: ['market', 1.525, 1.72],
  shuffle: ['market', 3.13, 3.64],
  coins: ['market', 4.714, 5.45],
  jade: ['market', 6.599, 7.34],
  snap: ['market', 8.297, 8.58],
  error: ['market', 10.354, 10.97],
  glitter: ['market', 12.34, 14.49],
  place: ['bronze', 0.1, 0.69],
  rim: ['bronze', 1.893, 2.68],
  bowl: ['bronze', 3.826, 4.91],
  chink: ['bronze', 6.152, 6.82],
  rattle: ['bronze', 8.415, 9.59],
  gong: ['bronze', 11.326, 12.95],
  boil: ['ritual', 0.008, 1.28],
  pop: ['ritual', 2.14, 2.54],
  splash: ['ritual', 4.937, 6.1],
  drop: ['ritual', 7.473, 8.19],
  lid: ['ritual', 9.94, 10.54],
  whoosh: ['battle', 0.139, 0.79],
  cut: ['battle', 1.992, 2.4],
  hit: ['battle', 3.876, 4.57],
  bubble: ['battle', 5.57, 6.43],
  burst: ['battle', 7.654, 8.37],
  drum: ['battle', 9.862, 10.63],
  fall: ['battle', 12.47, 13.47],
  grain: ['grain', 0.024, 1.22],
  pour: ['pour', 0.014, 1.65],
  steam: ['steam', 0.033, 1.12],
  forge: ['forge', 0.075, 1.14],
  fire: ['flame', 0.065, 1.15],
  bell: ['bell', 0.239, 2.25],
}

const rate = 32000
const tracks = new Map()
const bank = []
const offsets = {}
let position = 0
for (const [key, [track, start, end]] of Object.entries(regions)) {
  if (!tracks.has(track))
    tracks.set(
      track,
      execFileSync(
        'ffmpeg',
        [
          '-v',
          'error',
          '-i',
          'art/sound/' + track + '.wav',
          '-af',
          'highpass=f=75',
          '-ac',
          '1',
          '-ar',
          String(rate),
          '-f',
          'f32le',
          '-',
        ],
        { maxBuffer: 8 * 1024 * 1024 },
      ),
    )
  const buf = tracks.get(track)
  const count = Math.round((end - start) * rate)
  const samples = new Float32Array(buf.buffer, buf.byteOffset + 4 * Math.round(start * rate), count)
  const pcm = Buffer.alloc(2 * count)
  const frame = Math.round(rate * 0.035)
  let peak = 0,
    power = 0,
    window = 0
  for (let i = 0; i < count; i++) {
    const sample = samples[i]
    peak = Math.max(peak, Math.abs(sample))
    window += sample * sample - (i < frame ? 0 : samples[i - frame] ** 2)
    power = Math.max(power, window / frame)
  }
  if (peak < 0.003) throw Error('No sound in ' + key)
  const gain = Math.min(0.88 / peak, 0.185 / Math.sqrt(power))
  const fadeOut = Math.min(0.095 * rate, count * 0.18)
  for (let i = 0; i < count; i++) {
    const fade = Math.min(1, i / (0.003 * rate), (count - 1 - i) / fadeOut)
    pcm.writeInt16LE(Math.round(samples[i] * gain * fade * 32767), i * 2)
  }
  offsets[key] = [position / rate, count / rate]
  const gap = Math.round(rate * 0.025)
  bank.push(pcm, Buffer.alloc(2 * gap))
  position += count + gap
}
const pcm = Buffer.concat(bank)
const header = Buffer.alloc(44)
header.write('RIFF')
header.writeUInt32LE(36 + pcm.length, 4)
header.write('WAVEfmt ', 8)
header.writeUInt32LE(16, 16)
header.writeUInt16LE(1, 20)
header.writeUInt16LE(1, 22)
header.writeUInt32LE(rate, 24)
header.writeUInt32LE(rate * 2, 28)
header.writeUInt16LE(2, 32)
header.writeUInt16LE(16, 34)
header.write('data', 36)
header.writeUInt32LE(pcm.length, 40)
writeFileSync('src/bronze.wav', Buffer.concat([header, pcm]))
const rows = Object.entries(offsets).map(
  ([name, [from, duration]]) => '  ' + name + ': [' + from + ', ' + duration + '],',
)
writeFileSync('src/soundbank.ts', 'export const clips = {\n' + rows.join('\n') + '\n} as const\n')
console.log(Object.keys(offsets).length + ' effects, ' + pcm.length + ' bytes, ' + position / rate + 's')
