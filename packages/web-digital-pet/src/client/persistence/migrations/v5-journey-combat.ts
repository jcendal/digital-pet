// Tag active, rollback and reserve routes without regenerating a single stop.
// The database version also fences v4 tabs from writing over interactive fights.
export const migrateJourneyCombat = (store: IDBObjectStore, next: () => void) => {
  const requests = ["current", "previous-save", "adventure", "previous-adventure"].map((key) => ({
    key,
    read: store.get(key),
  }))
  const last = requests.at(-1)
  if (!last) throw new Error("Missing migration requests")
  last.read.onsuccess = () => {
    try {
      for (const { key, read } of requests) {
        const value = read.result
        const trip = key.endsWith("adventure") ? value?.state : value?.reserve?.trip
        if (trip?.rules !== 2) continue
        if ("combat" in trip) throw new Error("Unexpected combat version")
        trip.combat = 1
        store.put(value, key)
      }
      next()
    } catch {
      store.transaction.abort()
    }
  }
}
