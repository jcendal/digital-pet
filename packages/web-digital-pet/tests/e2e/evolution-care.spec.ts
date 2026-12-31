import { expect, test } from "@playwright/test"
import { openSavedGame } from "./helpers/saved-game.ts"

test.use({ locale: "es-ES" })

test("Dex separates special evolution routes and shows regional goals instead of waste masks", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const now = Date.now()
  const createdAt = new Date(now).toISOString()
  await openSavedGame(
    page,
    {
      current: {
        partnerId: "care-preview",
        currentNodeId: "4-046",
        createdAt,
        lastTickAt: now,
        gauge: 0,
        isTerminal: false,
        events: ["4-046", "5-139", "5-104", "1-002", "2-013"].map((currentNodeId) => ({ currentNodeId, createdAt })),
      },
    },
    "/dex?selected=4-046",
  )
  const dex = page.frameLocator('iframe[data-page="dex"]')
  await expect(dex.locator(".detail-name h2")).toHaveText("Garurumon")
  const normal = dex.locator(".guide")
  const wereGarurumon = normal.getByRole("button", { name: /WereGarurumon/ })
  await expect(wereGarurumon).toContainText("0 / 2")
  await expect(normal).not.toContainText("0/1/2")
  await expect(normal.getByRole("button", { name: /Orochimon/ })).toHaveCount(0)
  await expect(normal.locator('[data-action="archive"]')).toHaveCount(0)
  await expect(normal.locator(".record:visible")).toHaveCount(4)
  await normal.locator(".more-routes summary").click()
  await expect(normal.locator(".record:visible")).toHaveCount(6)
  await expect(normal.getByRole("button", { name: /Orochimon/ })).toHaveCount(0)
  await expect(normal.locator('[data-action="follow"]')).toHaveCount(0)
})

test("Lopmon’s Dex shows Andiramon as the classic path and rewards an adventure with Rapidmon", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const now = Date.now()
  const createdAt = new Date(now).toISOString()
  await openSavedGame(
    page,
    {
      current: {
        partnerId: "lopmon-routes",
        currentNodeId: "3-047",
        createdAt,
        lastTickAt: now,
        gauge: 0,
        isTerminal: false,
        events: ["3-047", "4-131", "5-006", "5-112"].map((currentNodeId) => ({ currentNodeId, createdAt })),
      },
    },
    "/dex?selected=3-047",
  )
  const dex = page.frameLocator('iframe[data-page="dex"]')
  await expect(dex.locator(".detail-name h2")).toHaveText("Lopmon")
  await dex.getByRole("button", { name: /Turuiemon/ }).click()
  await expect(dex.locator(".detail-name h2")).toHaveText("Turuiemon")
  await dex.locator('[data-action="detail"]').click()
  const antylamon = dex.getByRole("button", { name: /Antylamon|Andiramon/ })
  await expect(antylamon).toContainText("Solo XP")
  await expect(dex.getByRole("button", { name: /Rapidmon/ })).toContainText("Regiones completadas")
  await expect(dex.locator('[data-action="follow"]')).toHaveCount(0)
  await page.setViewportSize({ width: 320, height: 700 })
  expect(await antylamon.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true)
})
