import { DIGIMON_CATALOG } from "@jcendal/digital-pet-core/data/catalog.ts"
import type { AdventureState } from "@jcendal/digital-pet-core/domain/adventure.ts"
import type { BossVictory } from "@jcendal/digital-pet-core/domain/boss-victory.ts"
import { resumePartnerHygiene } from "@jcendal/digital-pet-core/domain/partner-rest.ts"
import { DEFAULT_WORLD_VISIT } from "@jcendal/digital-pet-fields/application/world.ts"
import type { WorldVisit } from "@jcendal/digital-pet-fields/domain/world.ts"
import type { Journey } from "../adventure/journey.ts"
import { freshRoutes } from "./evolution-routes.ts"
import {
  advanceLocalPet,
  experienceThresholds,
  type LocalArchivedPartner,
  type LocalPartnerState,
  type LocalPetState,
} from "./progress.ts"
import { checkSavedProgress } from "./saved-progress.ts"
import { partnerState } from "./team.ts"
import { type SocialCredit, tickPartner, WEB_EXPERIENCE, type WebPartner } from "./web-experience.ts"

export type JourneyOwner = WebPartner &
  Readonly<{
    worldVisit: WorldVisit
    teamRevision: number
    bossVictories: readonly BossVictory[]
    retiredPartners: readonly LocalArchivedPartner[]
    socialCredits: readonly SocialCredit[]
    reserve?: Readonly<{ partner: WebPartner; pausedAt: number; trip?: Journey }>
  }>
export type JourneySave = Readonly<{ owner: JourneyOwner; trip?: Journey }>
type LegacySave = Readonly<{ owner: LocalPetState; trip?: AdventureState }>
export type UpgradeResult =
  | { kind: "ready"; save: JourneySave }
  | { kind: "deferred"; reason: "travel" | "evolution" | "busy" }

export const usesJourneyRules = (state: unknown): state is { rules: 2 } =>
  typeof state === "object" && state !== null && "rules" in state && state.rules === 2
const convert = (
  initial: LocalPartnerState,
  level: LocalPetState["experienceLevel"],
  now: number,
): WebPartner | null => {
  const node = DIGIMON_CATALOG.byId.get(initial.currentNodeId)
  if (!node) throw new Error("Unknown legacy companion")
  const oldGoal = experienceThresholds(level)[node.stage]
  if (initial.pendingEvolution || initial.gauge >= oldGoal) return null
  // Never roll a legacy trial during a dry run. The old host owns any crossing due at cutover.
  const legacy = advanceLocalPet({ ...partnerState(initial), experienceLevel: level ?? "high" }, now, () => 0)
  if (legacy.pendingEvolution || legacy.gauge >= oldGoal) return null
  const {
    gauge,
    combatVictories,
    lastTickAt,
    isTerminal: _terminal,
    pendingEvolution: _pending,
    ...partner
  } = partnerState(legacy)
  const goal = WEB_EXPERIENCE.goals[node.stage]
  return {
    ...partner,
    rules: 2,
    ...(node.stage === 0 ? { routes: freshRoutes() } : {}),
    revision: 0,
    xp: {
      gauge: Math.min(goal - 1, Math.round((gauge * goal) / oldGoal)),
      combatVictories: combatVictories ?? 0,
      lastTickAt: Math.max(lastTickAt, now),
      passiveUsed: 0,
      held: 0,
      excess: 0,
      mastery: 0,
    },
  }
}

export const upgradeExperience = (bundle: LegacySave | JourneySave, now: number, busy: boolean): UpgradeResult => {
  checkSavedProgress(bundle.owner)
  if (isJourneySave(bundle)) return { kind: "ready", save: bundle }
  if (busy) return { kind: "deferred", reason: "busy" }
  const { owner, trip } = bundle
  if (trip?.status === "travel" || owner.reserve?.adventure?.status === "travel")
    return { kind: "deferred", reason: "travel" }
  const principal = convert(owner, owner.experienceLevel, now)
  const reserve = owner.reserve ? convert(owner.reserve, owner.experienceLevel, owner.reserve.pausedAt) : null
  if (!principal || (owner.reserve && !reserve)) return { kind: "deferred", reason: "evolution" }
  const converted: JourneyOwner = {
    ...principal,
    worldVisit: owner.worldVisit ?? DEFAULT_WORLD_VISIT,
    teamRevision: owner.teamRevision ?? 0,
    bossVictories: owner.bossVictories ?? [],
    retiredPartners: owner.retiredPartners ?? [],
    socialCredits: [],
    ...(reserve && owner.reserve ? { reserve: { partner: reserve, pausedAt: owner.reserve.pausedAt } } : {}),
  }
  checkSavedProgress(converted)
  return { kind: "ready", save: { owner: converted } }
}

const isJourneySave = (bundle: LegacySave | JourneySave): bundle is JourneySave => usesJourneyRules(bundle.owner)

const canRest = (trip: Journey | undefined) => !trip || (trip.paused && trip.phase.kind === "choice")
export const switchTravelers = (save: JourneySave, revision: number, now: number): JourneySave | null => {
  const { reserve, worldVisit, teamRevision, bossVictories, retiredPartners, socialCredits, ...principal } = save.owner
  if (
    !reserve ||
    revision !== teamRevision ||
    now < reserve.pausedAt ||
    !canRest(save.trip) ||
    !canRest(reserve.trip) ||
    principal.xp.completion?.trial === "queued" ||
    principal.xp.completion?.trial === "retry"
  )
    return null
  const active = reserve.partner
  const shift = now - reserve.pausedAt
  const next = {
    ...active,
    xp: { ...active.xp, lastTickAt: active.xp.lastTickAt + shift },
    ...(active.hygiene ? { hygiene: resumePartnerHygiene(active.hygiene, reserve.pausedAt, now) } : {}),
    ...(active.food?.kind === "scheduled"
      ? { food: { kind: "scheduled" as const, availableAt: active.food.availableAt + shift } }
      : {}),
  }
  return {
    owner: {
      ...next,
      teamRevision: teamRevision + 1,
      bossVictories,
      retiredPartners,
      socialCredits,
      worldVisit: reserve.trip?.visit ?? worldVisit,
      reserve: { partner: tickPartner(principal, now), pausedAt: now, ...(save.trip ? { trip: save.trip } : {}) },
    },
    ...(reserve.trip ? { trip: reserve.trip } : {}),
  }
}
