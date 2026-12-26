import { arenaEligible, arenaPartner } from "../../../domain/battle/arena.ts"
import type { AgreedBattle } from "../../../domain/battle/saved-battle.ts"
import type { LocalPetState } from "../../../domain/pet/progress.ts"
import { resultOf, TRADE_LOCK_KEY } from "../../persistence/database.ts"
import {
  assertContext,
  BATTLE_INTENT_KEY,
  type OnlineContext,
  onlineTransaction,
  sameContext,
} from "../../persistence/online-store.ts"
import { settleBattle } from "../../persistence/pet-store.ts"
import { blockedProgress, storedView } from "../../persistence/progress-store.ts"
import { api, onlineConfigured, onlineContext } from "../../platform/online-api.ts"

type Intent = { channel: string; battle: AgreedBattle; local: LocalPetState; context: OnlineContext; digest: string }
type Live = { channel: string; live: true; expiresAt: number }
type Reservation = Live | Intent
const reservation = (store: IDBObjectStore) => resultOf<Reservation | undefined>(store.get(BATTLE_INTENT_KEY))
export const reserveDuel = (channel: string, context: OnlineContext, expected: LocalPetState) =>
  onlineTransaction(async (store) => {
    await assertContext(store, context)
    const prior = await reservation(store)
    if (
      (prior && (!("live" in prior) || prior.channel !== channel)) ||
      (await resultOf(store.get(TRADE_LOCK_KEY))) ||
      (await resultOf(store.get("pending-battle")))
    )
      throw new Error("social.busy")
    if (!prior) {
      const team = await storedView(store)
      const fighter = team && arenaPartner(team, expected.partnerId)
      if (
        !fighter ||
        fighter.partnerId !== expected.partnerId ||
        fighter.currentNodeId !== expected.currentNodeId ||
        !arenaEligible(fighter) ||
        (await blockedProgress(store))
      )
        throw new Error("social.busy")
    }
    store.put({ channel, live: true, expiresAt: Date.now() + 120_000 } satisfies Live, BATTLE_INTENT_KEY)
  })
export const releaseDuel = (channel: string) =>
  onlineTransaction(async (store) => {
    const prior = await reservation(store)
    if (prior && "live" in prior && prior.channel === channel) store.delete(BATTLE_INTENT_KEY)
  })
let expiryTimer: number | undefined
export const prepareOnlineBattle = async (
  channel: string,
  battle: AgreedBattle,
  local: LocalPetState,
  context: OnlineContext,
  digest: string,
): Promise<void> => {
  if (!context.accountId) throw new Error("online.signIn")
  const intent: Intent = { channel, battle, local, context, digest }
  await onlineTransaction(async (store) => {
    await assertContext(store, context)
    if ((await resultOf(store.get(TRADE_LOCK_KEY))) || (await resultOf(store.get("pending-battle"))))
      throw new Error("social.busy")
    const previous = await reservation(store)
    if (!previous || !("live" in previous) || previous.channel !== channel) throw new Error("social.busy")
    store.put(intent, BATTLE_INTENT_KEY)
  })
  await api("/api/v1/me/battle-decision", "POST", { channel, destination: context, digest }, context.accountId)
}
/** A lost socket/HTTP response cannot turn a committed battle into a local cancellation. */
export const recoverOnlineBattle = async (): Promise<boolean> => {
  const intent = await onlineTransaction(reservation)
  if (!intent) return false
  if ("live" in intent) {
    // A closed tab releases its Web Lock even when pagehide didn't finish the IndexedDB write.
    if (navigator.locks)
      await navigator.locks.request("digital-pet:evolution", { ifAvailable: true }, async (lock) => {
        if (lock) await releaseDuel(intent.channel)
      })
    else if (intent.expiresAt <= Date.now()) await releaseDuel(intent.channel)
    else {
      window.clearTimeout(expiryTimer)
      expiryTimer = window.setTimeout(
        () => window.dispatchEvent(new Event("digital-pet:battle-recover")),
        intent.expiresAt - Date.now() + 100,
      )
    }
    return false
  }
  if (!onlineConfigured()) return false
  const context = await onlineContext()
  if (!sameContext(context, intent.context)) throw new Error("online.saveChanged")
  const decision = await api<{ state: string; expiresAt?: number }>(
    "/api/v1/me/battle-decision",
    "POST",
    { channel: intent.channel, destination: context, digest: intent.digest },
    context.accountId,
  )
  window.clearTimeout(expiryTimer)
  if (decision.state === "pending") {
    // One deadline for an actual pending operation, never a background polling loop.
    expiryTimer = window.setTimeout(
      () => window.dispatchEvent(new Event("digital-pet:battle-recover")),
      Math.max(100, (decision.expiresAt ?? Date.now() + 120_000) - Date.now() + 100),
    )
    return true
  }
  if (decision.state === "committed") await settleBattle(intent.battle, intent.local, context)
  else if (decision.state !== "canceled") throw new Error("online.invalid")
  await onlineTransaction(async (store) => {
    await assertContext(store, context)
    const current = await resultOf<Intent | undefined>(store.get(BATTLE_INTENT_KEY))
    if (current?.channel === intent.channel) store.delete(BATTLE_INTENT_KEY)
  })
  return false
}
