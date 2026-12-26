import type { BattleEvent, Fighter, Report } from './model.ts'

export type Point = { x: number; y: number }
export type Strike = {
  event: BattleEvent
  powered: boolean
  start: number
  landing?: Point
}

export function choreography(report: Report) {
  const roster = new Map<string, Fighter>()
  const byTime = new Map(report.frames.map((frame) => [frame.at, frame.units]))
  for (const { units } of report.frames) {
    for (const unit of units) if (!roster.has(unit.id)) roster.set(unit.id, unit)
  }
  const combos = new Set<string>(),
    spells = new Set<string>()
  for (const e of report.events) {
    if (e.effect === 'skill') spells.add(e.from + '-' + e.at)
    if (e.effect === 'combo') combos.add(e.from + '-' + e.at)
  }
  const strikes: Strike[] = []
  for (const event of report.events) {
    if (event.effect !== 'hit' && event.effect !== 'bolt' && event.effect !== 'reflect') continue
    const powered = spells.has(event.from + '-' + event.at)
    const kind = roster.get(event.from)!.kind
    const leap = (kind === 'jue' || kind === 'sword' || kind === 'bixie') && powered
    const flight = event.effect !== 'hit'
    const lead = leap ? 240 : flight ? (powered ? 260 : 210) : kind === 'ge' ? 160 : 130
    const landing = leap ? byTime.get(event.at)?.find((u) => u.id === event.from) : undefined
    strikes.push({ event, powered, start: event.at - lead, landing })
  }
  strikes.sort((a, b) => a.start - b.start)
  return { combos, strikes }
}
