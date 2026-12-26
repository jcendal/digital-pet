import {
  type Duel,
  type Exchange,
  GUARDS,
  type Order,
  type Pair,
  resolveRound,
  startDuel,
} from "@jcendal/digital-pet-core/domain/adventure-duel.ts"
import {
  type BattlePlan,
  type BattleShot,
  COMBAT_POLICY,
  type CombatStats,
  validateCombatStats,
} from "@jcendal/digital-pet-core/domain/combat.ts"
import { IntlModule } from "../../shared/i18n.ts"

export type Round = { seed: number; orders: Pair<Order> }
export type Transcript = { stats: Pair<CombatStats>; rounds: readonly Round[] }
export const isOrder = (value: unknown): value is Order => value === "attack" || value === "heavy" || value === "guard"
export const rollSeed = (hash: string) => Number.parseInt(hash.slice(0, 8), 16)

// Freeze the agreed stats so catalogue updates cannot change an unfinished replay.
export function replayDuel(
  seed: string,
  input: unknown,
): { transcript: Transcript; plan: BattlePlan; before: Duel; final: Exchange } {
  const invalid = () => new Error(IntlModule.translate("savedBattle.invalidSavedBattle"))
  const data = input as Transcript | undefined
  if (
    !data?.stats?.player ||
    !data.stats.opponent ||
    !Array.isArray(data.rounds) ||
    data.rounds.length > COMBAT_POLICY.maxShots + GUARDS
  )
    throw invalid()
  const stats = {
    player: validateCombatStats({ ...data.stats.player }),
    opponent: validateCombatStats({ ...data.stats.opponent }),
  }
  let state = startDuel(stats.player, stats.opponent, rollSeed(seed))
  const rounds: Round[] = []
  const shots: BattleShot[] = []
  for (const round of data.rounds) {
    if (
      !Number.isInteger(round?.seed) ||
      round.seed < 0 ||
      round.seed > 0xffffffff ||
      !isOrder(round.orders?.player) ||
      !isOrder(round.orders?.opponent)
    )
      throw invalid()
    const orders = { player: round.orders.player, opponent: round.orders.opponent }
    const before = { ...state, seed: round.seed }
    const exchange = resolveRound(before, orders)
    if (!exchange) throw invalid()
    rounds.push({ seed: round.seed, orders })
    for (const { shooter, result } of exchange.strikes)
      shots.push({ shooter, hit: result === "break" || result === "hit" })
    state = exchange.next
    if (state.outcome && rounds.length === data.rounds.length)
      return { transcript: { stats, rounds }, plan: { shots, outcome: state.outcome }, before, final: exchange }
  }
  throw invalid()
}
