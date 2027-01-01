import {
  type Duel,
  type DuelBonus,
  type Exchange,
  type Order,
  playRound,
  startDuel,
  validDuelTraining,
} from "@jcendal/digital-pet-core/domain/adventure-duel.ts"
import type { Tactics } from "@jcendal/digital-pet-core/domain/adventure-tactics.ts"
import type { CombatStats } from "@jcendal/digital-pet-core/domain/combat.ts"

export type RoundState = Readonly<{
  state: Duel
  history: readonly Order[]
  auto: boolean
  last?: Exchange
  pending?: undefined | Readonly<{ exchange: Exchange; cursor: number }>
}>

// IndexedDB preserves the shape of the committed records. Rebuild them from
// the locked probabilities and orders, including any interrupted exchange.
export const checkRoundState = (
  duel: RoundState,
  player: CombatStats,
  opponent: CombatStats,
  tactics?: Tactics,
  bonus?: DuelBonus,
) => {
  const invalid = (): never => {
    throw new Error("Invalid saved round")
  }
  const { state, history, auto, pending } = duel
  if (!Array.isArray(history) || history.length >= 14 || typeof auto !== "boolean") return invalid()
  if (state.training && !validDuelTraining(state.training)) return invalid()
  const initial = startDuel(player, opponent, state.seed, tactics, bonus)
  for (const side of ["player", "opponent"] as const) {
    if (!Number.isFinite(state.chance[side]) || Math.abs(initial.chance[side] - state.chance[side]) > 1e-10)
      return invalid()
  }
  let current = { ...initial, chance: state.chance }
  let last: Exchange | undefined
  for (const order of history) {
    const step = playRound(current, order)
    if (!step || step.next.outcome || order === "auto") return invalid()
    current = step.next
    last = step
  }
  if (JSON.stringify(current) !== JSON.stringify(state) || JSON.stringify(last) !== JSON.stringify(duel.last))
    return invalid()
  if (pending !== undefined) {
    const step = playRound(current, pending.exchange.orders.player)
    if (
      !step ||
      JSON.stringify(step) !== JSON.stringify(pending.exchange) ||
      !Number.isInteger(pending.cursor) ||
      pending.cursor < 0 ||
      pending.cursor >= Math.max(1, step.strikes.length)
    )
      return invalid()
  }
}
