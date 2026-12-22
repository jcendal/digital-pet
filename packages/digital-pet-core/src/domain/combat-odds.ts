import { COMBAT_POLICY, type CombatStats, hitProbability } from "./combat.ts"

export type CombatOdds = Readonly<{ win: number; loss: number; draw: number }>
// A module instance has one immutable combat policy. Bound the cache even for custom stats.
const cache = new Map<number, CombatOdds>()

export const combatOdds = (player: CombatStats, opponent: CombatStats): CombatOdds => {
  const attack = hitProbability(player, opponent)
  const counter = hitProbability(opponent, player)
  const key = ((player.strength * 101 + player.evasion) * 101 + opponent.strength) * 101 + opponent.evasion
  const cached = cache.get(key)
  if (cached) return cached
  const { hitsToWin: size, maxShots } = COMBAT_POLICY
  let win = 0,
    loss = 0,
    draw = 0
  for (const first of [true, false]) {
    // Each position is a live pair of hit counts. Absorb the winning roll immediately.
    let live = new Float64Array(size * size)
    let next = new Float64Array(size * size)
    live[0] = 0.5
    for (let shot = 0; shot < maxShots; shot++) {
      const attacking = (shot % 2 === 0) === first
      const p = attacking ? attack : counter
      next.fill(0)
      for (let index = 0; index < live.length; index++) {
        const mass = live[index]
        if (!mass) continue
        next[index] = (next[index] ?? 0) + mass * (1 - p)
        if (attacking && index >= size * (size - 1)) win += mass * p
        else if (!attacking && index % size === size - 1) loss += mass * p
        else {
          const hit = index + (attacking ? size : 1)
          next[hit] = (next[hit] ?? 0) + mass * p
        }
      }
      const previous = live
      live = next
      next = previous
    }
    for (const mass of live) draw += mass
  }
  const result = Object.freeze({ win, loss, draw })
  if (cache.size >= 4096) cache.clear()
  cache.set(key, result)
  return result
}
