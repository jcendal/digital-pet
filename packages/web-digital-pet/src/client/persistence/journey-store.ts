import {
  acceptRecruit,
  advanceJourney,
  beginJourney,
  type Journey,
  type JourneyCommand,
  type JourneyKey,
  matchesJourney,
  type TravelState,
} from "../../domain/adventure/journey.ts"
import type { TripPreview } from "../../domain/adventure/preview.ts"
import { readCombatPlan } from "../../domain/battle/saved-battle.ts"
import { type JourneyOwner, type JourneySave, usesJourneyRules } from "../../domain/pet/experience-upgrade.ts"
import { localMutationLocked, resultOf } from "./database.ts"
import { EFFECT_LOCK_KEY, ONLINE_CONTEXT_KEY, type OnlineContext, onlineTransaction } from "./online-store.ts"
import { readOwner } from "./saved-owner.ts"

export { usesJourneyRules }
export type JourneyRequest = Readonly<{ saveId: string; teamRevision: number }> &
  (
    | { kind: "start"; preview: TripPreview }
    | { kind: "advance"; key: JourneyKey; command: JourneyCommand }
    | { kind: "close"; key: JourneyKey; summaryId: string }
    | { kind: "recruit"; key: JourneyKey; offerId: string }
  )

export const assertJourneyOwner = (owner: JourneyOwner, trip: Journey) => {
  if (
    !usesJourneyRules(trip) ||
    trip.partnerId !== owner.partnerId ||
    trip.nodeId !== owner.currentNodeId ||
    trip.visit.locationId !== owner.worldVisit.locationId ||
    trip.visit.regionId !== owner.worldVisit.regionId ||
    !Number.isSafeInteger(trip.step) ||
    trip.step < 1 ||
    trip.step > trip.plan.stops.length ||
    !trip.phase
  )
    throw new Error("Invalid stored journey")
}

/** Host-only transaction body. The caller owns commit, abort and post-commit invalidation.
 * Neither a legacy database nor a portable envelope authorizes a write. */
export const applyJourneyRequest = async (
  store: IDBObjectStore,
  request: JourneyRequest,
  now: number,
  random: () => number,
): Promise<TravelState | "closed" | null> => {
  if (
    store.transaction.db.version < 4 ||
    (await resultOf(store.get("web-reveal"))) ||
    (await localMutationLocked(store)) ||
    (await resultOf(store.get(EFFECT_LOCK_KEY))) ||
    (await resultOf(store.get("pending-battle"))) ||
    (await resultOf(store.get("adventure-ready-at"))) !== undefined
  )
    return null
  const context = await resultOf<OnlineContext | undefined>(store.get(ONLINE_CONTEXT_KEY))
  if (!context || context.saveId !== request.saveId) return null
  const owner = await readOwner(store)
  if (!owner || !usesJourneyRules(owner) || owner.teamRevision !== request.teamRevision) return null
  const saved = await resultOf<{ partnerId: string; state: Journey } | undefined>(store.get("adventure"))
  let next: TravelState
  if (request.kind === "start") {
    if (saved) return null
    const started = beginJourney(owner, owner.worldVisit, request.preview, crypto.randomUUID(), now)
    if (!started) return null
    next = { ...started, victories: owner.bossVictories }
  } else {
    if (!saved || saved.partnerId !== owner.partnerId) return null
    const trip = saved.state
    assertJourneyOwner(owner, trip)
    if (!matchesJourney(trip, request.key)) return null
    if (request.kind === "recruit") {
      const nextOwner = acceptRecruit(owner, trip, request.offerId, crypto.randomUUID(), now)
      if (!nextOwner) return null
      store.put(nextOwner, "current")
      store.delete("adventure")
      return "closed"
    }
    if (request.kind === "close") {
      if (trip.phase.kind !== "summary" || trip.phase.id !== request.summaryId) return null
      store.delete("adventure")
      return "closed"
    }
    const state = { partner: owner, trip, victories: owner.bossVictories }
    const advanced = advanceJourney(state, request.key, request.command, now, random)
    if (!advanced || advanced === state) return advanced
    next = advanced
  }
  const updated = { ...owner, ...next.partner, bossVictories: next.victories }
  assertJourneyOwner(updated, next.trip)
  store.put(updated, "current")
  store.put({ partnerId: owner.partnerId, state: next.trip }, "adventure")
  return next
}

export const readJourneySave = async (
  store: IDBObjectStore,
  owner: JourneyOwner,
  key: "adventure" | "previous-adventure" = "adventure",
): Promise<JourneySave> => {
  const saved = await resultOf<{ partnerId: string; state: Journey } | undefined>(store.get(key))
  if (saved === undefined) return { owner }
  if (saved.partnerId !== owner.partnerId) throw new Error("Invalid route owner")
  assertJourneyOwner(owner, saved.state)
  if (saved.state.phase.kind === "battle") {
    const { plan, completedShots } = saved.state.phase
    readCombatPlan(plan)
    if (!Number.isSafeInteger(completedShots) || completedShots < 0 || completedShots > plan.shots.length)
      throw new Error("Invalid checkpoint")
  }
  return { owner, trip: saved.state }
}
export const writeJourneySave = (store: IDBObjectStore, save: JourneySave) => {
  store.put(save.owner, "current")
  if (save.trip) store.put({ partnerId: save.owner.partnerId, state: save.trip }, "adventure")
  else store.delete("adventure")
}
export const currentJourney = () =>
  onlineTransaction(async (store) => {
    const owner = await readOwner(store)
    return owner && usesJourneyRules(owner) ? readJourneySave(store, owner) : undefined
  })
export const requestJourney = (request: JourneyRequest) =>
  onlineTransaction((store) => applyJourneyRequest(store, request, Date.now(), Math.random))
