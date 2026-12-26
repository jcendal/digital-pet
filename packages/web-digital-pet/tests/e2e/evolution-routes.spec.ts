import { expect, type Page, test } from "@playwright/test"
import { openSavedGame } from "./helpers/saved-game.ts"

test.use({ locale: "es-ES" })
const seed = async (page: Page, opts: { full?: boolean; legacy?: boolean; node?: string } = {}) => {
  const { full, legacy, node = "4-046" } = opts
  const now = Date.now()
  const createdAt = new Date(now).toISOString()
  await openSavedGame(
    page,
    {
      current: {
        partnerId: "route-test",
        currentNodeId: node,
        createdAt,
        events: ["5-073", "5-091", "5-139", node].map((currentNodeId) => ({ currentNodeId, createdAt })),
        rules: 2,
        revision: 0,
        teamRevision: 0,
        bossVictories: [],
        retiredPartners: [],
        socialCredits: [],
        worldVisit: { regionId: "gear-savannah", locationId: "gear-savannah" },
        xp: {
          lastTickAt: now,
          combatVictories: 11,
          gauge: full ? 480 : 300,
          passiveUsed: 0,
          held: 0,
          excess: full ? 19 : 0,
          mastery: 0,
          ...(full ? { completion: { source: "adventure", trial: "none" } } : {}),
        },
        ...(!legacy
          ? {
              routes: {
                version: 1,
                wins: ["gear-savannah", "digital-ocean"],
                finales: ["digital-ocean"],
                care: 8,
                ...(node === "4-046" ? { target: "5-139" } : {}),
              },
            }
          : {}),
      },
    },
    "/dex?selected=" + node,
  )
  const frame = page.frameLocator('iframe[data-page="dex"]')
  await expect(frame.locator(".guide .identity")).toBeVisible()
  return frame
}
test("switch and stop tracking without losing the saved evidence, including after reload", async ({ page }) => {
  const d = await seed(page)
  await d.locator(".record").filter({ hasText: "Mammon" }).click()
  await d.locator('[data-action="follow"]').click()
  await expect(d.locator(".summary")).toHaveCount(2)
  await d.locator('[data-action="cancel"]').click()
  await d.locator('[data-action="follow"]').click()
  await d.locator('[data-action="change"]').click()
  await expect(d.locator(".tracked")).toContainText("Mammon")
  await page.reload()
  await expect(d.locator(".tracked")).toContainText("2 / 5")
  await d.locator(".tracked").click()
  await d.locator('[data-action="stop"]').click()
  await expect(d.locator(".tracked")).toHaveCount(0)
  await expect(d.locator(".record").filter({ hasText: "WereGarurumon" })).toContainText("1 / 2")
})
test("full XP alternatives are explicit, secret up to confirmation and carry surplus exactly once", async ({
  page,
}) => {
  const d = await seed(page, { full: true })
  await d.locator('[data-action="review"]').click()
  await d.locator(".record.unknown").first().click()
  await expect(d.locator(".summary").last().locator("[data-monster-id]")).toHaveCount(0)
  await d.locator('[data-action="cancel"]').click()
  await d.locator(".record").filter({ hasText: "MetalMamemon" }).click()
  await d.locator('[data-action="evolve"]').click()
  await expect(page).toHaveURL(/\/$/)
  const state = await page.evaluate(async () => {
    const req = indexedDB.open("web-digital-pet")
    const db = await new Promise<IDBDatabase>((resolve) => {
      req.onsuccess = () => resolve(req.result)
    })
    const q = db.transaction("pet").objectStore("pet").get("current")
    const value = await new Promise((resolve) => {
      q.onsuccess = () => resolve(q.result)
    })
    db.close()
    return value
  })
  expect(state).toMatchObject({
    currentNodeId: "5-091",
    revision: 1,
    xp: { gauge: 19 },
    routes: { care: 0, wins: [], finales: [] },
  })
})
test("legacy opt-in requires confirmation and leaves the gauge untouched", async ({ page }) => {
  const d = await seed(page, { legacy: true })
  await d.locator(".record").filter({ hasText: "WereGarurumon" }).click()
  await d.locator('[data-action="follow"]').click()
  await expect(d.locator(".guide")).toContainText("Mantienes tu XP")
  await d.locator('[data-action="change"]').click()
  await d.locator(".tracked").click()
  await expect(d.locator(".xpbox")).toContainText("300 / 480")
})
test("secret route fits short screens and team stars open the correct map preview", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  const d = await seed(page, { node: "3-001" })
  await d.locator(".record").filter({ hasText: "Valor" }).click()
  await expect(d.locator(".guide [data-monster-id]")).toHaveCount(0)
  await expect(d.locator(".guide")).not.toContainText("7-041")
  await expect(d.locator('[data-action="follow"]')).toBeInViewport({ ratio: 1 })
  expect(await d.locator(".content").evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1)
  await seed(page, { node: "4-047" })
  await d.locator(".record").filter({ hasText: "Estrella regional" }).click()
  await expect(d.locator("img.zone")).toHaveJSProperty("complete", true)
  expect(await d.locator("img.zone").evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0)
  await d.locator('[data-action="view"]').click()
  await expect(page.locator("[data-map-zone][data-preview]")).toHaveAttribute("data-region-id", "upside-down-pyramid")
  await expect(page.locator("[data-map-zone][aria-pressed=true]")).toHaveAttribute("data-region-id", "gear-savannah")
})

test("a legacy full bar can keep the original rules or opt into an available result", async ({ page }) => {
  const d = await seed(page, { full: true, legacy: true })
  await expect(d.locator(".guide")).toContainText("Tu XP está completa")
  await d.locator('[data-action="review"]').click()
  await expect(d.locator(".record")).toHaveCount(4)
  await d.locator(".record").filter({ hasText: "MetalMamemon" }).click()
  await d.locator('[data-action="cancel"]').click()
  await page.reload()
  await expect(d.locator(".guide")).toContainText("Tu XP está completa")
  await d.locator('[data-action="review"]').click()
  await d.locator(".record").filter({ hasText: "MetalMamemon" }).click()
  await d.locator('[data-action="evolve"]').click()
  await expect(page).toHaveURL(/\/$/)
})

test("replacing a save while a choice is open cannot change the replacement's goal", async ({ page }) => {
  const d = await seed(page)
  await d.locator(".record").filter({ hasText: "Mammon" }).click()
  await d.locator('[data-action="follow"]').click()
  await page.evaluate(async () => {
    const req = indexedDB.open("web-digital-pet")
    const db = await new Promise<IDBDatabase>((resolve) => {
      req.onsuccess = () => resolve(req.result)
    })
    const tx = db.transaction("pet", "readwrite")
    const store = tx.objectStore("pet")
    const read = store.get("online:context")
    read.onsuccess = () => store.put({ ...read.result, saveId: crypto.randomUUID() }, "online:context")
    await new Promise<void>((resolve) => {
      tx.oncomplete = () => resolve()
    })
    db.close()
  })
  await d.locator('[data-action="change"]').click()
  await expect(d.getByRole("alert")).toBeVisible()
  await expect(d.locator(".tracked")).toContainText("WereGarurumon")
})
