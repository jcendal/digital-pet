import {
  type BattlePlan,
  type BattleShot,
  type BattleSide,
  COMBAT_POLICY,
} from "@jcendal/digital-pet-core/domain/combat.ts"
import { IntlModule } from "../../shared/i18n.ts"
import { isExperienceLevel } from "../pet/progress.ts"
import { sameData } from "../transfer/same-data.ts"
import { replayDuel, type Transcript } from "./peer-duel.ts"
import { type Fighter, parseFighter } from "./protocol.ts"
import type { BattleRewardTarget } from "./reward.ts"

export type AgreedBattle = ({ readonly version: 1 } | { readonly version: 2; readonly transcript: Transcript }) & {
  readonly battleId: string
  readonly seed: string
  readonly challenger: Fighter
  readonly receiver: Fighter
  readonly localSide: BattleSide
  readonly plan: BattlePlan
}

export type PendingBattle = AgreedBattle & {
  readonly completedShots: number
  readonly rewarded: boolean
  readonly agreedAt: number
  readonly rewardTarget?: BattleRewardTarget
}

const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value)
const side = (value: unknown): value is BattleSide => value === "player" || value === "opponent"

/** Restore the recorded plan, including across catalogue changes; never roll it again. */
export const parsePendingBattle = (value: unknown): PendingBattle => {
  if (
    !record(value) ||
    (value.version !== 1 && value.version !== 2) ||
    typeof value.battleId !== "string" ||
    !/^[a-f0-9-]{36}$/.test(value.battleId) ||
    typeof value.seed !== "string" ||
    !/^[a-f0-9]{64}$/.test(value.seed) ||
    !side(value.localSide) ||
    typeof value.rewarded !== "boolean" ||
    typeof value.agreedAt !== "number" ||
    !Number.isSafeInteger(value.agreedAt) ||
    value.agreedAt < 0 ||
    !record(value.plan) ||
    !Array.isArray(value.plan.shots) ||
    value.plan.shots.length < 1 ||
    value.plan.shots.length > COMBAT_POLICY.maxShots ||
    typeof value.completedShots !== "number" ||
    !Number.isInteger(value.completedShots) ||
    value.completedShots < 0 ||
    value.completedShots > value.plan.shots.length
  )
    throw new Error(IntlModule.translate("savedBattle.invalidSavedBattle"))
  const duel = value.version === 2 ? replayDuel(value.seed, value.transcript) : undefined
  if (duel && !sameData(value.plan, duel.plan))
    throw new Error(IntlModule.translate("savedBattle.invalidSavedBattleResult"))
  const { shots, outcome } = duel?.plan ?? readCombatPlan(value.plan)
  const challenger = parseFighter(value.challenger)
  const receiver = parseFighter(value.receiver)
  const local = value.localSide === "player" ? challenger : receiver
  const target = value.rewardTarget
  let rewardTarget: BattleRewardTarget | undefined
  if (target !== undefined) {
    if (
      !record(target) ||
      target.partnerId !== local.partnerId ||
      target.currentNodeId !== local.nodeId ||
      !isExperienceLevel(target.experienceLevel)
    )
      throw new Error(IntlModule.translate("savedBattle.invalidSavedBattle"))
    rewardTarget = { partnerId: local.partnerId, currentNodeId: local.nodeId, experienceLevel: target.experienceLevel }
  }
  return {
    ...(duel ? { version: 2 as const, transcript: duel.transcript } : { version: 1 as const }),
    battleId: value.battleId,
    seed: value.seed,
    challenger,
    receiver,
    localSide: value.localSide,
    plan: { shots, outcome },
    completedShots: value.completedShots,
    rewarded: value.rewarded,
    agreedAt: value.agreedAt,
    ...(rewardTarget ? { rewardTarget } : {}),
  }
}

export const readCombatPlan = (plan: unknown): BattlePlan => {
  if (!record(plan) || !Array.isArray(plan.shots) || !plan.shots.length || plan.shots.length > COMBAT_POLICY.maxShots)
    throw new Error(IntlModule.translate("savedBattle.invalidSavedBattle"))
  const hits = { player: 0, opponent: 0 }
  let previous: BattleSide | undefined
  const plannedShots = plan.shots
  const shots: BattleShot[] = plannedShots.map((shot: unknown, index: number) => {
    if (!record(shot) || !side(shot.shooter) || typeof shot.hit !== "boolean" || shot.shooter === previous)
      throw new Error(IntlModule.translate("savedBattle.invalidSavedBattleAttacks"))
    previous = shot.shooter
    if (shot.hit) hits[shot.shooter]++
    if (hits[shot.shooter] === COMBAT_POLICY.hitsToWin && index !== plannedShots.length - 1)
      throw new Error(IntlModule.translate("savedBattle.savedBattleContinuesAfterItsWinner"))
    return { shooter: shot.shooter, hit: shot.hit }
  })
  const outcome =
    hits.player === COMBAT_POLICY.hitsToWin ? "player" : hits.opponent === COMBAT_POLICY.hitsToWin ? "opponent" : "draw"
  if (plan.outcome !== outcome || (outcome === "draw" && shots.length !== COMBAT_POLICY.maxShots))
    throw new Error(IntlModule.translate("savedBattle.invalidSavedBattleResult"))
  return { shots, outcome }
}
