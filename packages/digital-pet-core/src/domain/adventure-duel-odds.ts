import {
  accuracy,
  type DuelBonus,
  type DuelTraining,
  duelChances,
  GUARD_RATE,
  GUARDS,
  HEAVY_RATE,
} from "./adventure-duel.ts"
import { AUTO_TACTICS, orderRates, type Tactics } from "./adventure-tactics.ts"
import { COMBAT_POLICY, type CombatStats } from "./combat.ts"
import type { CombatOdds } from "./combat-odds.ts"

// The graph is acyclic. Guard counts and attempts imply the round. Only a
// smart rival needs separate successors for the player's two types of shot.
type Track = { guards: number; aim: number }
type Move = "guard" | "shot" | "attack" | "heavy"
type Branch = { left: Move; right: Move; next: number; lastSingle: boolean }
type State = { a: Track; b: Track; lastHeavy: boolean; branches: Branch[] }
const size = COMBAT_POLICY.hitsToWin
const scores = size * size
const trackId = (t: Track) => t.guards * 3 + t.aim
const step = (t: Track, move: Move) =>
  move === "guard" ? { guards: t.guards - 1, aim: t.aim + 1 } : { guards: t.guards, aim: 0 }

const compile = (remember: boolean) => {
  const graph: State[] = []
  const ids = new Map<number, number>()
  const visit = (a: Track, b: Track, attempts: number, lastHeavy: boolean): number => {
    const key = (attempts * 100 + trackId(a) * 10 + trackId(b)) * 2 + Number(lastHeavy)
    const known = ids.get(key)
    if (known !== undefined) return known
    const branches: Branch[] = []
    const moves: Move[] = remember ? ["attack", "heavy", "guard"] : ["shot", "guard"]
    for (const left of moves)
      for (const right of ["shot", "guard"] as const) {
        if ((left === "guard" && !a.guards) || (right === "guard" && !b.guards)) continue
        const used = attempts + 2 - Number(left === "guard") - Number(right === "guard")
        branches.push({
          left,
          right,
          next: used >= COMBAT_POLICY.maxShots ? -1 : visit(step(a, left), step(b, right), used, left === "heavy"),
          lastSingle: used > COMBAT_POLICY.maxShots,
        })
      }
    const index = graph.push({ a, b, lastHeavy, branches }) - 1
    ids.set(key, index)
    return index
  }
  const fresh = { guards: GUARDS, aim: 0 }
  const root = visit(fresh, fresh, 0, false)
  return { graph, root, live: new Float64Array(graph.length * scores) }
}
const basic = compile(false)
const memory = compile(true)

const rates = (
  profile: Tactics | undefined,
  self: Track,
  rival: Track,
  base: number,
  counter: number,
  lastHeavy: boolean,
  training?: DuelTraining,
) => {
  const { guard, heavy } = profile
    ? orderRates(profile, self, rival, accuracy(base, 0, false, training), counter, lastHeavy)
    : { guard: self.guards ? GUARD_RATE : 0, heavy: rival.guards ? HEAVY_RATE : 0 }
  const normal = accuracy(base, self.aim, false, training)
  const power = accuracy(base, self.aim, true, training)
  const weight = heavy / (1 - guard)
  const piercing = profile ? 1 : power
  return {
    mass: { guard, heavy, attack: 1 - guard - heavy, shot: 1 - guard },
    open: { guard: 0, attack: normal, heavy: power, shot: normal * (1 - weight) + power * weight },
    blocked: { guard: 0, attack: 0, heavy: piercing, shot: piercing * weight },
  }
}

const cache = new Map<string, CombatOdds>()
export const duelOdds = (
  player: CombatStats,
  opponent: CombatStats,
  tactics?: Tactics,
  bonus?: DuelBonus,
): CombatOdds => {
  const { player: attack, opponent: counter } = duelChances(player, opponent, bonus)
  const key = [
    attack,
    counter,
    bonus?.training?.strength,
    bonus?.training?.precision,
    tactics?.skill,
    tactics?.style,
  ].join("/")
  const cached = cache.get(key)
  if (cached) return cached
  const { graph, root, live } = tactics?.skill === "smart" ? memory : basic
  live.fill(0)
  live[root * scores] = 1
  let win = 0,
    loss = 0,
    draw = 0
  // Initiative matters only when both would win together or one attempt
  // remains. All surviving states still have the original fair coin.
  for (let i = root; i >= 0; i--) {
    const state = graph[i]
    if (!state) continue
    const { a: playerTrack, b: opponentTrack, lastHeavy, branches } = state
    const left = rates(tactics && AUTO_TACTICS, playerTrack, opponentTrack, attack, counter, false, bonus?.training)
    const right = rates(
      tactics,
      opponentTrack,
      playerTrack,
      counter,
      accuracy(attack, 0, false, bonus?.training),
      lastHeavy,
    )
    for (const branch of branches) {
      const probability = left.mass[branch.left] * right.mass[branch.right]
      if (!probability) continue
      const p = (branch.right === "guard" ? left.blocked : left.open)[branch.left]
      const q = (branch.left === "guard" ? right.blocked : right.open)[branch.right]
      const both = branch.lastSingle ? 0 : p * q
      const a = branch.lastSingle ? p / 2 : p - both
      const b = branch.lastSingle ? q / 2 : q - both
      const neither = 1 - a - b - both
      for (let j = 0; j < scores; j++) {
        const mass = (live[i * scores + j] ?? 0) * probability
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
  if (cache.size >= 32768) cache.clear()
  cache.set(key, result)
  return result
}
