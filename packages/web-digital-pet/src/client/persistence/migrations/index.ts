import { migrationPath } from "../../../domain/migrations.ts"
import { checkSavedProgress } from "../../../domain/pet/saved-progress.ts"
import { IntlModule } from "../../../shared/i18n.ts"
import { migrateCompanionClocks } from "./v3-companion-clocks.ts"
import { migrateJourneyCombat } from "./v5-journey-combat.ts"

export const DATABASE_VERSION = 9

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
  {
    from: 4,
    run(tx, next) {
      migrateJourneyCombat(tx.objectStore("pet"), next)
    },
  },
  // Fence v5 writers. In-flight, reserve and rollback trips keep their original shield rules.
  {
    from: 5,
    run(_tx, next) {
      next()
    },
  },
  // Old writers cannot settle selected routes. Preserve old forms until evolution or explicit opt-in.
  {
    from: 6,
    run(_tx, next) {
      next()
    },
  },
  // Earlier writers cannot enforce linked branches or recognize a completion bonus.
  {
    from: 7,
    run(_tx, next) {
      next()
    },
  },
  // Keep existing duels at their original odds and fence clients without tactics.
  {
    from: 8,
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
  // Check active and rollback slots before scheduling the first write.
  if (!oldVersion || !transaction.db.objectStoreNames.contains("pet")) return next()
  const store = transaction.objectStore("pet")
  const active = store.get("current")
  const previous = store.get("previous-save")
  const activeTrip = store.get("adventure")
  const backupTrip = store.get("previous-adventure")
  backupTrip.onsuccess = () => {
    try {
      for (const saved of [activeTrip.result, backupTrip.result]) {
        const trip = saved?.state
        if (
          trip &&
          (("rules" in trip && trip.rules !== 2) ||
            ("combat" in trip && (oldVersion < 5 || (trip.combat !== 1 && trip.combat !== 2))) ||
            (oldVersion < 6 && trip.effects?.lives !== undefined))
        )
          throw new Error(IntlModule.translate("petStore.newerVersion"))
      }
      for (const owner of [active.result, previous.result]) {
        if (owner !== undefined) checkSavedProgress(owner)
      }
      next()
    } catch (error) {
      fail(error)
    }
  }
}
