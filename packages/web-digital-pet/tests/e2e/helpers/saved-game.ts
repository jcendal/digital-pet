import type { Page } from "@playwright/test"
import { DATABASE_VERSION } from "../../../src/client/persistence/migrations/index.ts"

// Initialize an isolated browser save before the first game render. Migration tests create their own older schemas.
export const openSavedGame = async (page: Page, records: Record<string, unknown>, path = "/") => {
  const dev = "http://127.0.0.1:4177"
  await page.goto(path.startsWith(dev + "/") ? dev + "/api/mode" : "/__test")
  await page.evaluate(
    async ({ records, version }) => {
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open("web-digital-pet", version)
        request.onupgradeneeded = () => request.result.createObjectStore("pet")
        request.onsuccess = () => resolve(request.result)
        request.onerror = () => reject(request.error)
      })
      try {
        await new Promise<void>((resolve, reject) => {
          const tx = db.transaction("pet", "readwrite")
          const store = tx.objectStore("pet")
          for (const [key, value] of Object.entries(records)) store.put(value, key)
          tx.oncomplete = () => resolve()
          tx.onabort = () => reject(tx.error)
        })
      } finally {
        db.close()
      }
    },
    { records, version: DATABASE_VERSION },
  )
  await page.goto(path)
}
