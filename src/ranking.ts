import type { BattleEvent, Fighter } from './model.ts'

export const metrics = { damage: '伤害', taken: '承伤', heal: '治疗', shield: '护盾' }
export type Metric = keyof typeof metrics

export function battleRanks(team: Fighter[]) {
  const entries = team
    .filter((p) => p.side === 'blue')
    .map(({ id, slot }) => ({
      id,
      slot,
      damage: 0,
      taken: 0,
      heal: 0,
      shield: 0,
    }))
  const byId = new Map(entries.map((row) => [row.id, row]))
  const owner = (id: string) => byId.get(id.replace(/-lid$/, ''))
  return {
    record({ effect, from, to, amount }: BattleEvent) {
      if (!amount) return
      const source = owner(from)
      switch (effect) {
        case 'heal':
        case 'shield':
          if (source) source[effect] += amount
          break
        case 'hit':
        case 'bolt':
        case 'reflect':
        case 'burn': {
          if (source) source.damage += amount
          const target = owner(to)
          if (target) target.taken += amount
          break
        }
      }
    },
    sorted(metric: Metric) {
      return entries.slice().sort((a, b) => b[metric] - a[metric] || a.slot - b.slot)
    },
  }
}
