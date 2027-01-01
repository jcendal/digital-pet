import { migrationPath } from "../../../domain/migrations.ts"
import { usesJourneyRules } from "../../../domain/pet/experience-upgrade.ts"
import { upgradeFusionRoutes } from "../../../domain/pet/fusion-upgrade.ts"
import { checkSavedProgress } from "../../../domain/pet/saved-progress.ts"
import { IntlModule } from "../../../shared/i18n.ts"
import type { Stored } from "../saved-owner.ts"
import { migrateCompanionClocks } from "./v3-companion-clocks.ts"
import { migrateJourneyCombat } from "./v5-journey-combat.ts"

export const DATABASE_VERSION = 15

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
  // Fence writers that cannot validate chest clears and regional goals. Preserve in-flight rolls.
  {
    from: 9,
    run(_tx, next) {
      next()
    },
  },
  // Keep the current form's routes intact. Older writers cannot interpret the next form.
  {
    from: 10,
    run(_tx, next) {
      next()
    },
  },
  // Move retired solo targets into fusion holds in both teams, including the rollback save.
  {
    from: 11,
    run(tx, next) {
      const store = tx.objectStore("pet")
      const slots = ["current", "previous-save"].map((key) => ({ key, request: store.get(key) }))
      const last = slots.at(-1)
      if (!last) throw new Error("Missing migration requests")
      last.request.onsuccess = () => {
        try {
          for (const { key, request } of slots) {
            const saved: Stored | undefined = request.result
            if (!saved || !usesJourneyRules(saved)) continue
            const upgraded = upgradeFusionRoutes(saved)
            if (saved !== upgraded) store.put(upgraded, key)
          }
          next()
        } catch {
          tx.abort()
        }
      }
    },
  },
  // Fence older writers without changing the route version of either active or rollback forms.
  {
    from: 12,
    run(_tx, next) {
      next()
    },
  },
  // Fence clients that cannot replay the new boss roster or read v6 evolution goals.
  {
    from: 13,
    run(_tx, next) {
      next()
    },
  },
  // Older clients cannot replay trained encounters. Missing daily records mean no training yet.
  {
    from: 14,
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
            ("combat" in trip &&
              (oldVersion < 5 ||
                (trip.combat !== 1 && trip.combat !== 2 && !(oldVersion >= 9 && trip.combat === 3)))) ||
            (oldVersion < 6 && trip.effects?.lives !== undefined))
        )
          throw new Error(IntlModule.translate("petStore.newerVersion"))
      }
      for (const owner of [active.result, previous.result]) {
        if (owner !== undefined) checkSavedProgress(owner, true)
      }
      next()
    } catch (error) {
      fail(error)
    }
  }
}
