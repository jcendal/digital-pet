import { expect, test } from "@playwright/test"
import { waitForServiceWorker } from "./helpers/navigation.ts"
import { openSavedGame } from "./helpers/saved-game.ts"

test("browser piles persist offline, show sadness, and cleaning grants one 3 XP reward", async ({ page, context }) => {
  const errors: string[] = []
  page.on("pageerror", (error) => errors.push(error.message))
  await page.setViewportSize({ width: 320, height: 760 })
  const now = Date.now()
  const createdAt = new Date(now).toISOString()
  await openSavedGame(page, {
    current: {
      partnerId: "hygiene-test",
      currentNodeId: "3-001",
      createdAt,
      lastTickAt: now,
      gauge: 0,
      isTerminal: false,
      food: { kind: "available" },
      events: [{ currentNodeId: "3-001", createdAt }],
      hygiene: { poops: [], nextAt: now - 24 * 3_600_000, happyUntil: 0 },
    },
  })
  await waitForServiceWorker(page)
  const sidebar = page.frameLocator('iframe[data-page="sidebar"]')
  await expect(sidebar.locator(".pet-poop")).toHaveCount(3)
  await expect(sidebar.locator(".poop-fly")).toHaveCount(6)
  const fly = sidebar.locator(".poop-fly").first()
  await expect(fly).toHaveCSS("animation-name", "poop-fly-one")
  await expect(fly).toHaveCSS("animation-timing-function", "steps(1)")
  await page.emulateMedia({ reducedMotion: "reduce" })
  await expect(fly).toHaveCSS("animation-name", "none")
  await page.emulateMedia({ reducedMotion: "no-preference" })
  await expect(sidebar.locator("#phase")).toHaveText("SAD")
  await expect(sidebar.locator(".pet-food")).toBeVisible()
  const buttons = await sidebar.locator(".pet-poop").evaluateAll((nodes) =>
    nodes.map((node) => {
      const bounds = node.getBoundingClientRect()
      return { width: bounds.width, height: bounds.height }
    }),
  )
  expect(buttons.every((bounds) => bounds.width >= 44 && bounds.height >= 44)).toBe(true)
  await context.setOffline(true)
  await page.reload()
  await expect(sidebar.locator(".pet-poop")).toHaveCount(3)
  await sidebar.locator(".pet-poop").first().click()
  await expect(sidebar.locator(".pet-poop")).toHaveCount(2)
  await expect(sidebar.locator("#phase")).toHaveText("HAPPY")
  await expect(sidebar.locator("#percent")).toHaveText("1%")
  await expect(sidebar.locator("#phase")).toHaveText("SAD", { timeout: 6_000 })
  await page.reload()
  await expect(sidebar.locator(".pet-poop")).toHaveCount(2)
  await expect(sidebar.locator("#percent")).toHaveText("1%")
  await sidebar.locator(".pet-poop").first().click()
  await expect(sidebar.locator(".pet-poop")).toHaveCount(1)
  await expect(sidebar.locator("#percent")).toHaveText("2%")
  await expect(sidebar.locator("#phase")).toHaveText("HAPPY")
  await expect(sidebar.locator("#phase")).toHaveText("ACTIVE", { timeout: 6_000 })
  expect(errors).toEqual([])
})
