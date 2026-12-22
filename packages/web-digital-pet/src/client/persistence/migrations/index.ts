import { migrationPath } from "../../../domain/migrations.ts"
import { checkSavedProgress } from "../../../domain/pet/saved-progress.ts"
import { migrateCompanionClocks } from "./v3-companion-clocks.ts"

export const DATABASE_VERSION = 4

type Upgrade = {
  readonly from: number
  readonly run: (transaction: IDBTransaction, next: () => void) => void
}

const upgrades: readonly Upgrade[] = [
  {
    from: 0,
    run(tx, next) {
      tx.db.createObjectStore("pet")
      next()
    },
  },
  // Version 2 fenced old web clients without changing the layout.
  {
    from: 1,
    run(tx, next) {
      if (!tx.db.objectStoreNames.contains("pet")) tx.db.createObjectStore("pet")
      next()
    },
  },
  {
    from: 2,
    run(tx, next) {
      migrateCompanionClocks(tx.objectStore("pet"), next)
    },
  },
  // Fence old writers. The data migration runs when the last legacy activity finishes.
  {
    from: 3,
    run(_tx, next) {
      next()
    },
  },
]

export const upgradeDatabase = (transaction: IDBTransaction, oldVersion: number, fail: (error: unknown) => void) => {
  const pending = migrationPath(oldVersion, DATABASE_VERSION, upgrades)
  let index = 0
  const next = () => {
    const step = pending[index++]
    if (!step) return
    let completed = false
    step.run(transaction, () => {
      if (completed) throw new Error("Upgrade already completed")
      completed = true
      next()
    })
  }
  // Check both records before scheduling the first write, including a direct v3 → v4 open.
  if (!oldVersion || !transaction.db.objectStoreNames.contains("pet")) return next()
  const store = transaction.objectStore("pet")
  const active = store.get("current")
  const previous = store.get("previous-save")
  previous.onsuccess = () => {
    try {
      for (const owner of [active.result, previous.result]) {
        if (owner !== undefined) checkSavedProgress(owner)
      }
      next()
    } catch (error) {
      fail(error)
    }
  }
}
