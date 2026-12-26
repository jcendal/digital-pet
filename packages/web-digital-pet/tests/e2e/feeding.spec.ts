import { expect, test } from "@playwright/test"
import { openSavedGame } from "./helpers/saved-game.ts"

test("eating preserves the pet's vertical position and scale through the entire animation", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 })
  const now = Date.now()
  const createdAt = new Date(now).toISOString()
  await openSavedGame(page, {
    current: {
      partnerId: "feeding-test",
      currentNodeId: "3-001",
      gauge: 0,
      isTerminal: false,
      createdAt,
      lastTickAt: now,
      events: [{ currentNodeId: "3-001", createdAt }],
      food: { kind: "available" },
    },
  })
  const sidebar = page.frameLocator('iframe[data-page="sidebar"]')
  await expect(sidebar.locator(".pet-food")).toBeVisible()
  const position = () =>
    sidebar.locator("#artwork").evaluate((node) => {
      const svg = node as SVGSVGElement
      const matrix = svg.getScreenCTM()
      const rect = svg.getBoundingClientRect()
      return {
        top: rect.top,
        height: rect.height,
        origin: matrix?.f,
        scale: matrix?.d,
        baseline: matrix ? matrix.f + 16 * matrix.d : null,
      }
    })
  const before = await position()
  await sidebar.locator(".pet-food").click()
  await expect(sidebar.locator("#phase")).toHaveText("FEEDING")
  await expect(sidebar.locator(".food-feedback")).toHaveText("+3 XP")
  expect(await position()).toEqual(before)
  await expect(sidebar.locator("#phase")).toHaveText("ACTIVE", { timeout: 6_000 })
  expect(await position()).toEqual(before)
  await expect(sidebar.locator("#percent")).toHaveText("1%")
  await expect(sidebar.locator(".pet-food")).toBeHidden()
})
