import { accuracy, GUARD_RATE, GUARDS, HEAVY_RATE } from "./adventure-duel.ts"
import { COMBAT_POLICY, type CombatStats, hitProbability } from "./combat.ts"
import type { CombatOdds } from "./combat-odds.ts"

// Compile the acyclic guard/aim graph once. Counts of attempts and guards spent
// imply the round. Normal and heavy share the same next state after firing.
type Track = { guards: number; aim: number }
type Branch = { mass: number; player: number; opponent: number; next: number; lastSingle: boolean }
const size = COMBAT_POLICY.hitsToWin
const scores = size * size
const graph: Branch[][] = []
const nodeIds = new Map<number, number>()
const trackId = (t: Track) => t.guards * 3 + t.aim
const guardRate = (t: Track) => (t.guards ? GUARD_RATE : 0)
const shotIndex = (a: Track, b: Track, guarded: boolean) => 1 + trackId(a) * 3 + (guarded ? 2 : b.guards ? 1 : 0)
const step = (t: Track, guard: boolean) =>
  guard ? { guards: t.guards - 1, aim: t.aim + 1 } : { guards: t.guards, aim: 0 }
const compile = (a: Track, b: Track, attempts: number): number => {
  const key = attempts * 100 + trackId(a) * 10 + trackId(b)
  const known = nodeIds.get(key)
  if (known !== undefined) return known
  const branches: Branch[] = []
  for (const left of [false, true])
    for (const right of [false, true]) {
      const mass = (left ? guardRate(a) : 1 - guardRate(a)) * (right ? guardRate(b) : 1 - guardRate(b))
      if (!mass) continue
      const used = attempts + 2 - Number(left) - Number(right)
      branches.push({
        mass,
        player: left ? 0 : shotIndex(a, b, right),
        opponent: right ? 0 : shotIndex(b, a, left),
        next: used >= COMBAT_POLICY.maxShots ? -1 : compile(step(a, left), step(b, right), used),
        lastSingle: used > COMBAT_POLICY.maxShots,
      })
    }
  const index = graph.push(branches) - 1
  nodeIds.set(key, index)
  return index
}
const fresh = { guards: GUARDS, aim: 0 }
const root = compile(fresh, fresh, 0)
const probabilities = (base: number) => {
  const p = new Float64Array(28)
  for (let guards = 0; guards <= GUARDS; guards++)
    for (let aim = 0; aim <= GUARDS - guards; aim++) {
      const normal = accuracy(base, aim, false),
        heavy = accuracy(base, aim, true)
      const offset = 1 + trackId({ guards, aim }) * 3
      const weight = HEAVY_RATE / (1 - (guards ? GUARD_RATE : 0))
      p[offset] = normal
      p[offset + 1] = normal * (1 - weight) + heavy * weight
      p[offset + 2] = heavy * weight
    }
  return p
}
const cache = new Map<number, CombatOdds>()
const live = new Float64Array(graph.length * scores)
export const duelOdds = (player: CombatStats, opponent: CombatStats): CombatOdds => {
  const attack = hitProbability(player, opponent),
    counter = hitProbability(opponent, player)
  const key = (player.strength - opponent.evasion) * 201 + opponent.strength - player.evasion
  const cached = cache.get(key)
  if (cached) return cached
  const left = probabilities(attack),
    right = probabilities(counter)
  live.fill(0)
  live[root * scores] = 1
  let win = 0,
    loss = 0,
    draw = 0
  // Initiative matters only when both would win together or one attempt
  // remains. All surviving states still have the original fair coin.
  for (let i = root; i >= 0; i--) {
    for (const branch of graph[i] ?? []) {
      const p = left[branch.player] ?? 0,
        q = right[branch.opponent] ?? 0
      const both = branch.lastSingle ? 0 : p * q
      const a = branch.lastSingle ? p / 2 : p - both
      const b = branch.lastSingle ? q / 2 : q - both
      const neither = 1 - a - b - both
      for (let j = 0; j < scores; j++) {
        const mass = (live[i * scores + j] ?? 0) * branch.mass
        if (!mass) continue
        const x = j >= scores - size,
          y = j % size === size - 1
        if (x) win += mass * (a + (y ? both / 2 : both))
        if (y) loss += mass * (b + (x ? both / 2 : both))
        if (branch.next < 0) {
          draw += mass * (neither + (x ? 0 : a) + (y ? 0 : b) + (x || y ? 0 : both))
          continue
        }
        const n = branch.next * scores + j
        live[n] = (live[n] ?? 0) + mass * neither
        if (!x) live[n + size] = (live[n + size] ?? 0) + mass * a
        if (!y) live[n + 1] = (live[n + 1] ?? 0) + mass * b
        if (!x && !y) live[n + size + 1] = (live[n + size + 1] ?? 0) + mass * both
      }
    }
  }
  const result = Object.freeze({ win, loss, draw })
  cache.set(key, result)
  return result
}
