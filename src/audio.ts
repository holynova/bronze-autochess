import { actions, duos, effects, projectile, strikes, type Action, type Cue } from './cues.ts'
import type { Kind } from './model.ts'
import { clips } from './soundbank.ts'

const url = new URL('./bronze.wav', import.meta.url)
type Group = 'ui' | 'featured' | 'demo' | 'ability' | 'hit'
type Playing = { source: AudioBufferSourceNode; gain: GainNode; group: Group }

export function channel(context: BaseAudioContext, volume: number) {
  const master = context.createGain()
  const compressor = context.createDynamicsCompressor()
  compressor.threshold.value = -13
  compressor.knee.value = 10
  compressor.ratio.value = 4.5
  compressor.attack.value = 0.003
  compressor.release.value = 0.18
  master.gain.value = volume
  master.connect(compressor).connect(context.destination)
  return master
}

export function schedule(
  master: GainNode,
  bank: AudioBuffer,
  cue: Cue,
  time: number,
  level = 1,
  pan = 0,
  speed = 1,
  rate = 1,
) {
  const ctx = master.context
  let output: AudioNode = master
  if (pan && ctx.createStereoPanner) {
    const stereo = ctx.createStereoPanner()
    stereo.pan.value = Math.max(-0.48, Math.min(0.48, pan))
    stereo.connect(master)
    output = stereo
  }
  return cue.map(([key, delay, gain, pitch = 1]) => {
    const [start, duration] = clips[key]
    const source = ctx.createBufferSource()
    const volume = ctx.createGain()
    source.buffer = bank
    source.playbackRate.value = pitch * rate
    volume.gain.value = gain * level
    source.connect(volume).connect(output)
    source.start(time + delay / speed, start, duration)
    return { source, gain: volume }
  })
}

export class AudioDirector {
  muted = false
  volume = 0.8
  private master?: GainNode
  private context?: AudioContext
  private raw?: Promise<ArrayBuffer | undefined>
  private bank?: Promise<AudioBuffer | undefined>
  private active = new Set<Playing>()
  private generation = 0
  private demoId = 0
  private quietUntil = 0
  private nextHit = 0
  private strike = 0
  private until = new Map<string, number>()

  preload() {
    if (!window.AudioContext || this.bank) return
    this.raw ??= fetch(url)
      .then((response) => (response.ok ? response.arrayBuffer() : undefined))
      .catch(() => undefined)
      .then((bytes) => {
        if (!bytes) this.raw = undefined
        return bytes
      })
  }

  unlock(audition = false) {
    if ((this.muted && !audition) || !window.AudioContext) return
    if (!this.context) {
      try {
        this.context = new AudioContext()
      } catch {
        return
      }
      this.master = channel(this.context, this.volume)
    }
    const ctx = this.context
    if (ctx.state !== 'running') void ctx.resume().catch(() => {})
    if (!this.bank) {
      this.preload()
      this.bank = this.raw
        ?.then((bytes) => (bytes ? ctx.decodeAudioData(bytes) : undefined))
        .catch(() => undefined)
        .then((bank) => {
          this.raw = undefined
          if (!bank) this.bank = undefined
          return bank
        })
    }
  }

  setLevel(volume: number) {
    this.volume = Math.min(1, Math.max(0, volume))
    if (this.master) this.master.gain.setTargetAtTime(this.volume, this.master.context.currentTime, 0.015)
  }

  private silence(group?: Group) {
    const now = this.context?.currentTime ?? 0
    for (const a of this.active) {
      if (group && a.group !== group) continue
      a.gain.gain.setTargetAtTime(0, now, 0.006)
      a.source.stop(now + 0.025)
      this.active.delete(a)
    }
  }

  stop() {
    this.generation++
    this.silence()
    this.until.clear()
    this.quietUntil = 0
    this.nextHit = 0
  }

  private play(cue: Cue, group: Group, level = 1, pan = 0, speed = 1, rate = 1) {
    if ((this.muted && group !== 'demo') || !this.bank || !this.master || document.hidden) return
    if (group === 'demo') {
      this.demoId++
      this.silence('demo')
    }
    const { generation, demoId, master } = this
    const askedAt = performance.now()
    void this.bank.then((bank) => {
      if (!bank || generation !== this.generation || document.hidden) return
      if (group === 'demo' && demoId !== this.demoId) return
      if ((group === 'hit' || group === 'ui') && performance.now() - askedAt > 320) return
      if ((group === 'hit' || group === 'ability') && this.active.size >= 10) return
      const start = master.context.currentTime
      for (const node of schedule(master, bank, cue, start, level, pan, speed, rate)) {
        const instance = { ...node, group }
        this.active.add(instance)
        node.source.onended = () => this.active.delete(instance)
      }
    })
  }

  private ready(key: string, gap: number) {
    const now = this.context?.currentTime ?? 0
    if (this.muted || !this.context || now < (this.until.get(key) ?? 0)) return false
    this.until.set(key, now + gap)
    return true
  }

  action(key: Action) {
    if (!this.ready(key, key === 'ko' ? 0.28 : 0.055)) return
    const featured =
      key === 'second' ||
      key === 'third' ||
      key === 'prize' ||
      key === 'win' ||
      key === 'lose' ||
      key === 'start'
    if (featured) {
      this.silence('ui')
      this.silence('demo')
      this.quietUntil = this.context!.currentTime + 0.85
    }
    const subdued = !featured && this.context!.currentTime < this.quietUntil
    this.play(actions[key], featured ? 'featured' : 'ui', subdued ? 0.48 : 1)
  }

  demo(cue: Cue, audition = false) {
    if (audition) this.unlock(true)
    else if (this.muted) return
    this.play(cue, 'demo')
    return this.bank
  }

  impact(x: number, ranged: boolean, fast: boolean) {
    const now = this.context?.currentTime ?? 0
    if (now < this.nextHit || this.muted) return
    this.nextHit = now + (fast ? 0.172 : 0.122)
    const i = this.strike++
    const cue = ranged ? projectile : strikes[i % strikes.length]
    this.play(
      cue,
      'hit',
      (fast ? 0.76 : 1) * (now < this.quietUntil ? 0.34 : 1),
      (x - 2) * 0.2,
      1,
      1 + ((i % 5) - 2) * 0.033,
    )
  }

  skill(key: Kind | keyof typeof duos | 'boss' | 'cleanse' | 'reflect', x: number, speed: number) {
    const combo = Object.hasOwn(duos, key)
    const now = this.context?.currentTime ?? 0
    const special = combo || key === 'boss' || key === 'cleanse'
    if (!this.ready(key, special ? 0.65 : 0.88)) return
    if (!special && now < this.quietUntil) return
    if (special) this.silence('hit')
    this.quietUntil = now + (special ? 0.52 : 0.27)
    const cue =
      key === 'boss' || key === 'cleanse' || key === 'reflect'
        ? actions[key]
        : combo
          ? duos[key as keyof typeof duos]
          : effects[key as Kind]
    this.play(
      cue,
      special ? 'featured' : 'ability',
      special ? 0.9 : 0.73,
      (x - 2) * 0.15,
      speed === 2 ? 1.48 : 1,
      speed === 2 ? 1.12 : 1,
    )
  }
}
