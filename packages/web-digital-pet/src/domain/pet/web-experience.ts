import { DIGIMON_CATALOG } from "@jcendal/digital-pet-core/data/catalog.ts"
import { eggNodeForOrigin } from "@jcendal/digital-pet-core/data/egg-families.ts"
import { battlePrice } from "@jcendal/digital-pet-core/domain/adventure-rewards.ts"
import type { BossVictory } from "@jcendal/digital-pet-core/domain/boss-victory.ts"
import type { BattleOutcome } from "@jcendal/digital-pet-core/domain/combat.ts"
import { combatOdds } from "@jcendal/digital-pet-core/domain/combat-odds.ts"
import type { DigimonNode } from "@jcendal/digital-pet-core/domain/digimon-node.ts"
import {
  creditXP,
  debitXP,
  type ExperienceLedger,
  type ExperiencePolicy,
  type ProgressResult,
  resolveCompletedXP,
  resolveTrial,
  settleClock,
} from "@jcendal/digital-pet-core/domain/experience.ts"
import { advanceFood, scheduleFood } from "@jcendal/digital-pet-core/domain/feeding.ts"
import { advanceHygiene, cleanHygiene, createHygiene } from "@jcendal/digital-pet-core/domain/hygiene.ts"
import { evolutionRoutes, freshRoutes, type RouteProgress, recordVictory, routeTargets } from "./evolution-routes.ts"
import { BROWSER_FEEDING_POLICY, EXPERIENCE_INTERVAL_MS, type LocalPartnerState } from "./progress.ts"

export const WEB_EXPERIENCE = Object.freeze({
  goals: [100, 140, 220, 360, 480, 600, 720, 840] as const,
  ticks: [2, 2, 3, 5, 7, 9, 11, 13] as const,
  intervalMs: EXPERIENCE_INTERVAL_MS,
}) satisfies ExperiencePolicy

// Deliberately incompatible with token-based progress. Never hand a small XP gauge to a legacy reader.
export type WebPartner = Omit<
  LocalPartnerState,
  "gauge" | "lastTickAt" | "isTerminal" | "combatVictories" | "pendingEvolution"
> &
  Readonly<{
    rules: 2
    routes?: RouteProgress
    xp: ExperienceLedger
    revision: number
  }>

export const formOf = (partner: WebPartner) => {
  const node = DIGIMON_CATALOG.byId.get(partner.currentNodeId)
  if (!node) throw new Error("Unknown partner")
  return eggNodeForOrigin(node, partner.originEggId)
}

export const tickPartner = (partner: WebPartner, now: number): WebPartner => {
  const node = formOf(partner)
  const xp = settleClock(partner.xp, node.stage, WEB_EXPERIENCE, now)
  const hygiene = advanceHygiene(partner.hygiene, node.stage === 0, now)
  const food = advanceFood(partner.food, node.stage === 0, now, BROWSER_FEEDING_POLICY)
  if (xp === partner.xp && hygiene === partner.hygiene && food === partner.food) return partner
  const { food: _food, hygiene: _hygiene, ...rest } = partner
  return { ...rest, xp, ...(food ? { food } : {}), ...(hygiene ? { hygiene } : {}) }
}

type Care = { kind: "stroke" | "food" } | { kind: "clean"; pile: number }
type Award = { kind: "adventure" | "data" | "social"; amount: number; victory?: { region: string; final: boolean } }
export type RouteAction = { kind: "follow" | "evolve"; target: string } | { kind: "stop" }
type Action =
  | RouteAction
  | Care
  | Award
  | { kind: "trial"; outcome: BattleOutcome }
  | { kind: "penalty"; amount: number }
type Expected = Pick<WebPartner, "partnerId" | "revision">
const contextFor = (partner: WebPartner, now: number, random: () => number, stars: readonly BossVictory[]) => ({
  eligibleTargets: (node: DigimonNode, first: boolean) => {
    if (node.stage === 0 || (first && !partner.routes)) return undefined
    return routeTargets(node, first && partner.routes ? partner.routes : freshRoutes(), stars)
  },
  now,
  random,
  policy: WEB_EXPERIENCE,
  catalog: DIGIMON_CATALOG,
  poops: partner.hygiene?.poops.length ?? 0,
})

const project = (partner: WebPartner, result: ProgressResult, now: number): WebPartner => {
  const next = { ...partner, xp: result.ledger, revision: partner.revision + 1 }
  const last = result.changes.at(-1)
  if (!last) return next
  const createdAt = new Date(
    Math.max(now, Date.parse(partner.events.at(-1)?.createdAt ?? partner.createdAt)),
  ).toISOString()
  return {
    ...next,
    currentNodeId: last.to,
    routes: freshRoutes(),
    food: scheduleFood(now, BROWSER_FEEDING_POLICY),
    ...(formOf(partner).stage === 0 ? { hygiene: createHygiene(now) } : {}),
    events: [...partner.events, ...result.changes.map((change) => ({ createdAt, currentNodeId: change.to }))],
  }
}

/** The owner supplies a versioned intent. A reserve uses its paused clock for a peer award. */
export const applyPartnerAction = (
  initial: WebPartner,
  expected: Expected,
  action: Action,
  now: number,
  random: () => number,
  stars: readonly BossVictory[] = [],
) => {
  if (expected.partnerId !== initial.partnerId || expected.revision !== initial.revision) return null
  const trial = initial.xp.completion?.trial
  if (action.kind === "trial" ? trial !== "queued" : trial === "queued" || trial === "retry") return null
  const node = formOf(initial)
  if ((node.stage === 0) !== (action.kind === "stroke")) return null
  let partner = tickPartner(initial, now)
  const passive = partner.xp.gauge - initial.xp.gauge
  let amount: number
  let result: ProgressResult
  if (action.kind === "follow" || action.kind === "stop" || action.kind === "evolve") {
    const { target: oldTarget, ...progress } = partner.routes ?? freshRoutes()
    const routes = evolutionRoutes(node, progress, stars)
    const full = Boolean(partner.xp.completion)
    if (action.kind === "stop") {
      if (!oldTarget || full) return null
      partner = { ...partner, routes: progress }
    } else {
      const route = routes.find((item) => item.id === action.target)
      if (!route || (!full && oldTarget === action.target) || (action.kind === "evolve" ? !full || !route.ready : full))
        return null
      partner = { ...partner, routes: { ...progress, target: route.id } }
    }
    result = full
      ? resolveCompletedXP(partner.xp, node, contextFor(partner, now, random, stars))
      : { ledger: partner.xp, changes: [], spentGoals: 0 }
    amount = 0
  } else if (action.kind === "trial") {
    result = resolveTrial(partner.xp, node, action.outcome, contextFor(partner, now, random, stars))
    amount = action.outcome === "opponent" ? result.ledger.gauge - partner.xp.gauge : 0
  } else if (action.kind === "penalty") {
    amount = action.amount ? -action.amount : 0
    result = { ledger: debitXP(partner.xp, action.amount), changes: [], spentGoals: 0 }
  } else {
    if (action.kind === "food") {
      if (partner.food?.kind !== "available") return null
      partner = { ...partner, food: scheduleFood(now, BROWSER_FEEDING_POLICY) }
    } else if (action.kind === "clean") {
      if (!partner.hygiene) return null
      const hygiene = cleanHygiene(partner.hygiene, action.pile, now)
      if (hygiene === partner.hygiene) return null
      partner = { ...partner, hygiene }
    }
    if (partner.routes) {
      const progress = partner.routes
      if (action.kind === "food" || action.kind === "clean") {
        partner = { ...partner, routes: { ...progress, care: Math.min(8, progress.care + 1) } }
      } else if (action.kind === "adventure" && action.victory && action.amount > 0) {
        partner = { ...partner, routes: recordVictory(progress, action.victory.region, action.victory.final) }
      }
    }
    amount = "amount" in action ? action.amount : action.kind === "stroke" ? 1 : 3
    result = creditXP(partner.xp, node, action.kind, amount, contextFor(partner, now, random, stars))
  }
  const updated = project(partner, result, now)
  return {
    partner: updated,
    receipt: {
      passive,
      source: action.kind,
      applied: amount,
      before: partner.xp.gauge,
      after: updated.xp.gauge,
      changes: result.changes,
      spentGoals: result.spentGoals,
    },
  }
}

export type SocialCredit = Readonly<{ at: number; amount: number }>
export const quoteSocialWin = (
  participant: WebPartner,
  opponentId: string,
  credits: readonly SocialCredit[],
  now: number,
) => {
  const opponent = DIGIMON_CATALOG.byId.get(opponentId)
  const node = formOf(participant)
  if (!node.stage || !opponent?.stage) throw new Error("Invalid peer match")
  const recent = credits.filter((item) => item.at > now - 86400000)
  const available = Math.max(0, 20 - recent.reduce((total, item) => total + item.amount, 0))
  const price = battlePrice(combatOdds(node.combatStats, opponent.combatStats))
  const amount = Math.min(available, 10, Math.round(price.win / 2))
  return { amount, credits: amount ? [...recent, { at: now, amount }] : recent }
}
