import { DIGIMON_CATALOG } from "@jcendal/digital-pet-core/data/catalog.ts"
import { type BattlePlan, planCombat } from "@jcendal/digital-pet-core/domain/combat.ts"
import { pickRandomSameStageOpponent } from "@jcendal/digital-pet-core/domain/evolution-battle.ts"
import { type FormChange, retryTrial } from "@jcendal/digital-pet-core/domain/experience.ts"
import { fusionFor } from "@jcendal/digital-pet-core/domain/fusion.ts"
import type { BattleRewardTarget } from "../../domain/battle/reward.ts"
import { readCombatPlan } from "../../domain/battle/saved-battle.ts"
import type { JourneyOwner } from "../../domain/pet/experience-upgrade.ts"
import { type FusionIntent, fuse, registeredPartner } from "../../domain/pet/fusion.ts"
import { regionalBadges } from "../../domain/pet/regional-badges.ts"
import {
  applyPartnerAction,
  formOf,
  quoteSocialWin,
  type RouteAction,
  routeDecision,
} from "../../domain/pet/web-experience.ts"
import { needsTrial, type Reveal, teamView } from "../../domain/pet/web-team.ts"
import { localMutationLocked, resultOf } from "./database.ts"
import { readJourneySave, usesJourneyRules, writeJourneySave } from "./journey-store.ts"
import { EFFECT_LOCK_KEY, ONLINE_CONTEXT_KEY, type OnlineContext, onlineTransaction } from "./online-store.ts"
import { readOwner } from "./saved-owner.ts"

const REVEAL = "web-reveal",
  TRIAL = "web-trial"
export const readReveal = (store: IDBObjectStore) => resultOf<Reveal | undefined>(store.get(REVEAL))
export const browserView = async (store: IDBObjectStore, owner: JourneyOwner) => {
  const save = await readJourneySave(store, owner)
  return teamView(save, await readReveal(store))
}
const queueReveal = (store: IDBObjectStore, partnerId: string, changes: readonly FormChange[], resumeTrip?: string) => {
  if (changes.length)
    store.put({ partnerId, changes, index: 0, tick: 0, ...(resumeTrip ? { resumeTrip } : {}) }, REVEAL)
}
export const commitFusion = (expected: FusionIntent & { saveId: string }, active: () => boolean) =>
  onlineTransaction(async (store) => {
    const owner = await readOwner(store)
    const context = await resultOf<OnlineContext | undefined>(store.get(ONLINE_CONTEXT_KEY))
    if (
      !owner ||
      !usesJourneyRules(owner) ||
      context?.saveId !== expected.saveId ||
      (await localMutationLocked(store)) ||
      (await blockedProgress(store)) ||
      (await resultOf(store.get("pending-battle")))
    )
      return false
    const save = await readJourneySave(store, owner)
    if (!active()) return false
    const result = fuse(save, expected, Date.now())
    if (!result) return false
    store.put(result.owner, "current")
    store.put(result.reveal, REVEAL)
    return true
  })

export const changeEvolutionRoute = (
  expected: { partnerId: string; currentNodeId: string; revision: number; teamRevision: number; saveId: string },
  action: RouteAction,
  active: () => boolean,
) =>
  onlineTransaction(async (store) => {
    const owner = await readOwner(store)
    const context = await resultOf<OnlineContext | undefined>(store.get(ONLINE_CONTEXT_KEY))
    if (
      !owner ||
      !usesJourneyRules(owner) ||
      owner.partnerId !== expected.partnerId ||
      owner.currentNodeId !== expected.currentNodeId ||
      owner.revision !== expected.revision ||
      owner.teamRevision !== expected.teamRevision ||
      context?.saveId !== expected.saveId ||
      (await localMutationLocked(store)) ||
      (await blockedProgress(store))
    )
      return false
    if (action.kind === "reserveFusion") {
      const recipe = fusionFor(owner.currentNodeId)
      if (!recipe || !registeredPartner(owner, recipe.other)) return false
    }
    return care(store, owner, action, active)
  })

export const care = async (
  store: IDBObjectStore,
  owner: JourneyOwner,
  action: RouteAction | { kind: "stroke" | "food" } | { kind: "clean"; pile: number },
  active: () => boolean,
) => {
  if (
    (await readReveal(store)) ||
    (await resultOf(store.get("pending-battle"))) ||
    (await resultOf(store.get(EFFECT_LOCK_KEY)))
  )
    return false
  const save = await readJourneySave(store, owner)
  const { trip } = save
  if (trip && (!trip.paused || trip.phase.kind !== "choice")) return false
  if (!active()) return false
  const badges = regionalBadges(owner)
  if ((action.kind === "food" || action.kind === "clean") && routeDecision(owner, owner.bossVictories, badges))
    return false
  const result = applyPartnerAction(owner, owner, action, Date.now(), Math.random, owner.bossVictories, badges)
  if (!result) return false
  const { partner, receipt } = result
  const next = { ...owner, ...partner }
  if (trip) {
    const log = trip.care ?? []
    const entry = {
      beforeStep: trip.step,
      ...(action.kind === "retryRoute" ? { retryTarget: action.target } : {}),
      ...(trip.effects.lives !== undefined ? { beforeReceipt: trip.history.length } : {}),
      spentGoals: receipt.spentGoals,
      changes: receipt.changes,
    }
    const rest = receipt.spentGoals ? [...log, entry] : log
    writeJourneySave(store, {
      owner: next,
      trip: {
        ...trip,
        nodeId: partner.currentNodeId,
        revision: trip.revision + 1,
        spentGoals: trip.spentGoals + receipt.spentGoals,
        ...(rest.length ? { care: rest } : {}),
      },
    })
  } else store.put(next, "current")
  queueReveal(store, owner.partnerId, receipt.changes, action.kind === "drawRoute" ? trip?.id : undefined)
  return true
}

export const awardSocial = async (
  store: IDBObjectStore,
  owner: JourneyOwner,
  target: BattleRewardTarget,
  opponent: string,
  now: number,
) => {
  const reserve = owner.reserve?.partner.partnerId === target.partnerId ? owner.reserve : undefined
  const fighter = reserve?.partner ?? owner
  if (
    fighter.partnerId !== target.partnerId ||
    fighter.currentNodeId !== target.currentNodeId ||
    needsTrial(fighter) ||
    reserve?.trip ||
    (!reserve && (await resultOf(store.get("adventure"))))
  )
    return 0
  const { amount, credits } = quoteSocialWin(fighter, opponent, owner.socialCredits, now)
  if (!amount) return 0
  const result = applyPartnerAction(
    fighter,
    fighter,
    { kind: "social", amount },
    reserve?.pausedAt ?? now,
    Math.random,
    owner.bossVictories,
    regionalBadges(owner),
  )
  if (!result) return 0
  const update = reserve ? { reserve: { ...reserve, partner: result.partner } } : result.partner
  store.put({ ...owner, ...update, socialCredits: credits }, "current")
  if (!reserve) queueReveal(store, owner.partnerId, result.receipt.changes)
  return amount
}

type Trial = { partnerId: string; revision: number; opponent: string; plan: BattlePlan; shots: number }
export const requestTrialRetry = (partnerId: string, revision: number) =>
  onlineTransaction(async (store) => {
    const owner = await readOwner(store)
    if (
      !owner ||
      !usesJourneyRules(owner) ||
      owner.partnerId !== partnerId ||
      owner.revision !== revision ||
      owner.xp.completion?.trial !== "retry" ||
      (await localMutationLocked(store)) ||
      (await blockedProgress(store)) ||
      (await resultOf(store.get("pending-battle")))
    )
      return false
    store.put({ ...owner, revision: owner.revision + 1, xp: retryTrial(owner.xp) }, "current")
    return true
  })
export const readProgressScene = () =>
  onlineTransaction(async (store) => {
    const owner = await readOwner(store)
    if (
      !owner ||
      !usesJourneyRules(owner) ||
      (await localMutationLocked(store)) ||
      (await resultOf(store.get("pending-battle")))
    )
      return
    const reveal = await readReveal(store)
    if (reveal && reveal.partnerId === owner.partnerId) return { kind: "reveal" as const, reveal }
    if (owner.xp.completion?.trial !== "queued") return
    const saved = await resultOf<Trial | undefined>(store.get(TRIAL))
    if (saved) {
      if (
        saved.partnerId !== owner.partnerId ||
        saved.revision !== owner.revision ||
        !Number.isInteger(saved.shots) ||
        saved.shots < 0 ||
        saved.shots > readCombatPlan(saved.plan).shots.length
      )
        throw new Error("Invalid saved trial")
      return { kind: "trial" as const, trial: saved }
    }
    const player = formOf(owner)
    const opponent = pickRandomSameStageOpponent(player, DIGIMON_CATALOG.nodes, Math.random)
    const rival = DIGIMON_CATALOG.byId.get(opponent)
    if (!rival) throw new Error("Invalid opponent")
    const trial: Trial = {
      partnerId: owner.partnerId,
      revision: owner.revision,
      opponent,
      plan: planCombat(player.combatStats, rival.combatStats, Math.random),
      shots: 0,
    }
    store.put(trial, TRIAL)
    return { kind: "trial" as const, trial }
  })
export const checkpointTrial = (trial: Trial, shots: number | null) =>
  onlineTransaction(async (store) => {
    const saved = await resultOf<Trial | undefined>(store.get(TRIAL))
    const owner = await readOwner(store)
    if (
      !saved ||
      !owner ||
      !usesJourneyRules(owner) ||
      owner.partnerId !== trial.partnerId ||
      saved.partnerId !== trial.partnerId ||
      owner.revision !== trial.revision ||
      saved.revision !== trial.revision ||
      saved.opponent !== trial.opponent
    )
      return false
    if (shots !== null) {
      if (saved.shots + 1 !== shots || shots > saved.plan.shots.length) return false
      store.put({ ...saved, shots }, TRIAL)
      return true
    }
    if (saved.shots !== saved.plan.shots.length) return false
    if (owner.xp.completion?.trial !== "queued") return false
    const result = applyPartnerAction(
      owner,
      owner,
      { kind: "trial", outcome: saved.plan.outcome },
      Date.now(),
      Math.random,
      owner.bossVictories,
      regionalBadges(owner),
    )
    if (!result) return false
    store.delete(TRIAL)
    store.put(result.partner, "current")
    queueReveal(store, owner.partnerId, result.receipt.changes)
    return true
  })
export const checkpointReveal = (reveal: Reveal, tick: number | null) =>
  onlineTransaction(async (store) => {
    const saved = await readReveal(store)
    if (
      !saved ||
      saved.partnerId !== reveal.partnerId ||
      saved.index !== reveal.index ||
      saved.fusion?.revision !== reveal.fusion?.revision ||
      (tick !== null && tick < saved.tick) ||
      saved.changes[saved.index]?.from !== reveal.changes[reveal.index]?.from
    )
      return false
    if (tick !== null) store.put({ ...saved, tick }, REVEAL)
    else if (saved.changes[saved.index + 1]) store.put({ ...saved, index: saved.index + 1, tick: 0 }, REVEAL)
    else store.delete(REVEAL)
    return true
  })
export const blockedProgress = async (store: IDBObjectStore) =>
  Boolean(
    (await resultOf(store.get(EFFECT_LOCK_KEY))) || (await readReveal(store)) || (await resultOf(store.get(TRIAL))),
  )
export const storedView = async (store: IDBObjectStore) => {
  const state = await readOwner(store)
  return state && usesJourneyRules(state) ? browserView(store, state) : state
}
