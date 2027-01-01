import { AUTO_TACTICS, orderRates, type Tactics } from "./adventure-tactics.ts"
import { type BattleOutcome, type BattleSide, COMBAT_POLICY, type CombatStats, hitProbability } from "./combat.ts"

export type Order = "attack" | "guard" | "heavy"
export type Pair<T> = Readonly<Record<BattleSide, T>>
export type Fighter = Readonly<{ hits: number; guards: number; aim: number }>
export type DuelTraining = Readonly<{ version: 1; strength: number; evasion: number; precision: number }>
export type DuelBonus = Pair<number> & { training?: DuelTraining }
export const validDuelTraining = (t: DuelTraining) =>
  !!t &&
  t.version === 1 &&
  Object.keys(t).length === 4 &&
  [t.strength, t.evasion, t.precision].every((n) => Number.isInteger(n) && n >= 0 && n <= 4)
export type Duel = Readonly<
  {
    training?: DuelTraining
    seed: number
    first: BattleSide
    chance: Pair<number>
    fighters: Pair<Fighter>
    round: number
    attempts: number
    outcome?: BattleOutcome
  } & ({ policy: 1; tactics?: never; lastHeavy?: never } | { policy: 2; tactics: Tactics; lastHeavy?: boolean })
>
export type Strike = Readonly<{ shooter: BattleSide; result: "blocked" | "hit" | "miss" | "break" }>
export type Exchange = Readonly<{ orders: Pair<Order>; strikes: readonly Strike[]; next: Duel }>
export const AIM_POINTS = 8
export const GUARDS = 2
export const GUARD_RATE = 0.25
export const HEAVY_RATE = 0.19
export const other = (side: BattleSide): BattleSide => (side === "player" ? "opponent" : "player")

export const accuracy = (base: number, aim: number, heavy: boolean, training?: DuelTraining) => {
  const normal = Math.min(COMBAT_POLICY.maximum, base + aim * (AIM_POINTS / 100))
  const value = heavy ? Math.max(COMBAT_POLICY.minimum, normal * 0.8) : normal
  return training
    ? Math.min(COMBAT_POLICY.maximum, value + (heavy ? training.strength : training.precision) / 100)
    : value
}

// A separate address for initiative and each order/shot prevents a skipped roll
// from changing any later choice. Mix the 32-bit counter before sampling.
const draw = (seed: number, index: number) => {
  let x = (seed + Math.imul(index + 1, 0x9e3779b9)) >>> 0
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b)
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35)
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296
}
export const duelChances = (player: CombatStats, opponent: CombatStats, bonus?: DuelBonus): Pair<number> => ({
  player: Math.min(COMBAT_POLICY.maximum, hitProbability(player, opponent) + (bonus?.player ?? 0) / 100),
  opponent: Math.min(
    COMBAT_POLICY.maximum,
    hitProbability(
      opponent,
      bonus?.training ? { ...player, evasion: Math.min(100, player.evasion + bonus.training.evasion) } : player,
    ) +
      (bonus?.opponent ?? 0) / 100,
  ),
})

export const startDuel = (
  player: CombatStats,
  opponent: CombatStats,
  seed: number,
  tactics?: Tactics,
  bonus?: DuelBonus,
): Duel => {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) throw new Error("Invalid encounter seed")
  const fresh = () => ({ hits: 0, guards: GUARDS, aim: 0 })
  return {
    ...(tactics ? { policy: 2 as const, tactics } : { policy: 1 as const }),
    ...(bonus?.training ? { training: bonus.training } : {}),
    seed,
    first: draw(seed, 0) < 0.5 ? "player" : "opponent",
    round: 1,
    attempts: 0,
    chance: duelChances(player, opponent, bonus),
    fighters: { player: fresh(), opponent: fresh() },
  }
}
export const canOrder = (duel: Duel, side: BattleSide, order: Order) =>
  !duel.outcome && (order === "attack" || order === "heavy" || (order === "guard" && duel.fighters[side].guards > 0))
export const autoOrder = (duel: Duel, side: BattleSide): Order => {
  const roll = draw(duel.seed, duel.round * 4 + Number(side === "opponent"))
  if (duel.tactics) {
    const rival = other(side)
    const rates = orderRates(
      side === "player" ? AUTO_TACTICS : duel.tactics,
      duel.fighters[side],
      duel.fighters[rival],
      accuracy(duel.chance[side], 0, false, side === "player" ? duel.training : undefined),
      accuracy(duel.chance[rival], 0, false, rival === "player" ? duel.training : undefined),
      duel.lastHeavy === true,
    )
    return roll < rates.guard ? "guard" : roll < rates.guard + rates.heavy ? "heavy" : "attack"
  }
  if (roll < GUARD_RATE) return duel.fighters[side].guards ? "guard" : "attack"
  return roll < GUARD_RATE + HEAVY_RATE && duel.fighters[other(side)].guards ? "heavy" : "attack"
}

const strikeResult = (order: Order, guarded: boolean, policy: Duel["policy"], landed: boolean): Strike["result"] => {
  if (!guarded) return landed ? "hit" : "miss"
  if (order === "attack") return "blocked"
  return policy === 2 || landed ? "break" : "miss"
}

export const resolveRound = (duel: Duel, orders: Pair<Order>): Exchange | null => {
  if (!canOrder(duel, "player", orders.player) || !canOrder(duel, "opponent", orders.opponent)) return null
  const fighters = { player: { ...duel.fighters.player }, opponent: { ...duel.fighters.opponent } }
  const sides = [duel.first, other(duel.first)]
  for (const side of sides)
    if (orders[side] === "guard") {
      fighters[side].guards--
      fighters[side].aim++
    }
  const strikes: Strike[] = []
  let { attempts, outcome } = duel
  for (const shooter of sides) {
    const order = orders[shooter]
    if (order === "guard") continue
    const attacker = fighters[shooter]
    const guarded = orders[other(shooter)] === "guard"
    const p = accuracy(
      duel.chance[shooter],
      attacker.aim,
      order === "heavy",
      shooter === "player" ? duel.training : undefined,
    )
    attacker.aim = 0
    attempts++
    const roll = draw(duel.seed, duel.round * 4 + 2 + Number(shooter === "opponent"))
    const result = strikeResult(order, guarded, duel.policy, roll < p)
    strikes.push({ shooter, result })
    if (result === "hit" || result === "break") attacker.hits++
    if (attacker.hits === COMBAT_POLICY.hitsToWin) outcome = shooter
    else if (attempts === COMBAT_POLICY.maxShots) outcome = "draw"
    if (outcome) break
  }
  return {
    orders,
    strikes,
    next: {
      ...(duel.policy === 2 && duel.tactics.skill === "smart"
        ? { ...duel, lastHeavy: orders.player === "heavy" }
        : duel),
      round: duel.round + 1,
      fighters,
      attempts,
      ...(outcome ? { outcome } : {}),
    },
  }
}

export const playRound = (duel: Duel, order: Order | "auto") =>
  resolveRound(duel, {
    opponent: autoOrder(duel, "opponent"),
    player: order === "auto" ? autoOrder(duel, "player") : order,
  })
export const finishDuel = (duel: Duel): BattleOutcome => {
  let state = duel
  while (!state.outcome) {
    const exchange = playRound(state, "auto")
    if (!exchange) throw new Error("Invalid automatic order")
    state = exchange.next
  }
  return state.outcome
}
