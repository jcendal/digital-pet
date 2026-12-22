import { IntlModule } from "../../shared/i18n.ts"
import { DATABASE_VERSION, upgradeDatabase } from "./migrations/index.ts"

const DB_NAME = "web-digital-pet"
export const openDatabase = (): Promise<IDBDatabase> =>
  new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DATABASE_VERSION)
    let blocked = false
    let upgradeError: unknown
    request.onupgradeneeded = ({ oldVersion }) => {
      const transaction = request.transaction
      if (!transaction) throw new Error("Missing upgrade transaction")
      if (blocked) return transaction.abort()
      upgradeDatabase(transaction, oldVersion, (error) => {
        upgradeError = error
        transaction.abort()
      })
    }
    request.onsuccess = () => {
      const db = request.result
      if (blocked) return db.close()
      db.onversionchange = () => db.close()
      resolve(db)
    }
    request.onerror = () =>
      reject(
        upgradeError ??
          new Error(
            IntlModule.translate(
              request.error?.name === "VersionError" ? "petStore.newerVersion" : "petStore.upgradeFailed",
            ),
            { cause: request.error },
          ),
      )
    request.onblocked = () => {
      blocked = true
      reject(new Error(IntlModule.translate("petStore.browserPetStorageIsBlocked")))
    }
  })

export const completed = (transaction: IDBTransaction): Promise<void> =>
  new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve()
    transaction.onerror = () => reject(transaction.error)
    transaction.onabort = () =>
      reject(transaction.error ?? new Error(IntlModule.translate("petStore.browserPetStorageWasInterrupted")))
  })

export const resultOf = <T>(request: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })

export const BATTLE_INTENT_KEY = "online:battle-intent"
export const TRADE_LOCK_KEY = "social:trade-lock"
export const localMutationLocked = async (store: IDBObjectStore): Promise<boolean> =>
  Boolean((await resultOf(store.get(TRADE_LOCK_KEY))) || (await resultOf(store.get(BATTLE_INTENT_KEY))))
export const assertNoExchange = async (store: IDBObjectStore, allowBattleIntent = false): Promise<void> => {
  if (
    (await resultOf(store.get(TRADE_LOCK_KEY))) ||
    (!allowBattleIntent && (await resultOf(store.get(BATTLE_INTENT_KEY))))
  )
    throw new Error(IntlModule.translate("social.busy"))
}
