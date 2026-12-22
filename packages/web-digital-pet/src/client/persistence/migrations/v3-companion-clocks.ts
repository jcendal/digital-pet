// Freeze the historical two-hour limit here even if future gameplay changes it.
const COOLDOWN_MS = 7_200_000
const timestamp = (value: unknown) => {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) throw new Error("Invalid saved clock")
  return value
}

const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value)

const withClock = (slot: unknown, now: number, fallback: unknown = 0) => {
  if (!record(slot) || typeof slot.partnerId !== "string" || !slot.partnerId) throw new Error("Invalid saved owner")
  const readyAt = timestamp(slot.adventureReadyAt === undefined ? fallback : slot.adventureReadyAt)
  const adventureReadyAt = Math.min(readyAt, now + COOLDOWN_MS)
  return slot.adventureReadyAt === adventureReadyAt ? slot : { ...slot, adventureReadyAt }
}

const upgrade = (value: unknown, now: number, legacy?: unknown) => {
  if (value === undefined) return undefined
  const current = withClock(value, now, legacy)
  if (current.reserve === undefined) return current
  const reserve = withClock(current.reserve, now)
  if (current.partnerId === reserve.partnerId) throw new Error("Duplicate saved owner")
  return reserve === current.reserve ? current : { ...current, reserve }
}

/** Only queue IndexedDB requests inside the exclusive upgrade transaction. */
export const migrateCompanionClocks = (store: IDBObjectStore, next: () => void) => {
  const now = Date.now()
  const current = store.get("current")
  const previous = store.get("previous-save")
  const legacy = store.get("adventure-ready-at")
  const trade = store.get("social:trade-lock")
  const battle = store.get("online:battle-intent")
  const effect = store.get("online:effect-lock")
  effect.onsuccess = () => {
    try {
      // A prepared offer must keep its exact serialized partner. The compatibility
      // reader consumes the legacy key once the original operation has finished.
      const busy = trade.result || battle.result || effect.result
      const converted = upgrade(current.result, now, legacy.result)
      const active = busy ? current.result : converted
      const backup = upgrade(previous.result, now)
      const consume = !busy && legacy.result !== undefined
      if (converted !== current.result || backup !== previous.result || legacy.result !== undefined) {
        store.add({ current: current.result, previous: previous.result, legacy: legacy.result }, "migration:before-v3")
        if (active !== current.result) store.put(active, "current")
        if (backup !== previous.result) store.put(backup, "previous-save")
        if (consume) store.delete("adventure-ready-at")
      }
      next()
    } catch {
      store.transaction.abort()
    }
  }
}
