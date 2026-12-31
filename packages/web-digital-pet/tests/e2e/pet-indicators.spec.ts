import { expect, test } from "@playwright/test"
import { openSavedGame } from "./helpers/saved-game.ts"

test.use({ locale: "es-ES" })

test("pet indicators follow the principal through cleaning, switching and reload", async ({ page }) => {
  const errors: string[] = []
  page.on("pageerror", (error) => errors.push(error.message))
  await page.setViewportSize({ width: 390, height: 844 })
  const now = Date.now()
  const createdAt = new Date(now).toISOString()
  const partner = (partnerId: string, currentNodeId: string, combatVictories: number, poops: number[]) => ({
    partnerId,
    currentNodeId,
    combatVictories,
    createdAt,
    lastTickAt: now,
    gauge: 0,
    isTerminal: false,
    events: [{ currentNodeId, createdAt }],
    hygiene: { poops, nextAt: poops.length === 3 ? null : now + 3_600_000, happyUntil: 0 },
  })
  await openSavedGame(page, {
    current: {
      ...partner("indicator-principal", "3-001", 4, [now - 1]),
      teamRevision: 1,
      reserve: { ...partner("indicator-reserve", "4-131", 2, [now - 3, now - 2, now - 1]), pausedAt: now },
    },
  })
  const sidebar = page.frameLocator('iframe[data-page="sidebar"]')
  const indicators = sidebar.locator("#pet-indicators")
  const care = indicators.locator('[data-indicator="care"]')
  const victories = indicators.locator('[data-indicator="victories"]')
  await expect(care).toHaveAccessibleName("Cacas sin limpiar: 1")
  await expect(victories).toHaveAccessibleName("Victorias de combate en esta forma: 4")
  await expect(care).toHaveText("1")
  await expect(victories).toHaveText("4")
  await expect(indicators).toBeVisible()
  for (const viewport of [
    { width: 390, height: 844 },
    { width: 320, height: 760 },
  ]) {
    await page.setViewportSize(viewport)
    const bounds = await indicators.boundingBox()
    const family = await sidebar.locator(".companion-family").boundingBox()
    const name = await sidebar.locator("#name").boundingBox()
    const location = await sidebar.locator("#world-location").boundingBox()
    const arena = await sidebar.locator(".arena").boundingBox()
    if (!bounds || !family || !name || !location || !arena) throw new Error("Missing companion header")
    expect(name.y).toBeGreaterThanOrEqual(location.y + location.height)
    expect(bounds.y).toBeGreaterThanOrEqual(name.y + name.height)
    expect(bounds.x).toBeGreaterThan(family.x + family.width)
    expect(Math.abs(bounds.y + bounds.height / 2 - (family.y + family.height / 2))).toBeLessThan(1)
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(arena.x + arena.width)
    expect(bounds.y + bounds.height).toBeLessThanOrEqual(arena.y)
    await expect(sidebar.locator(".attribute-icon")).toBeVisible()
    for (const indicator of [care, victories]) {
      const icon = await indicator.locator("svg").boundingBox()
      expect(icon).toMatchObject({ width: 12, height: 12 })
    }
    expect(await indicators.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true)
  }
  await sidebar.locator(".pet-poop").click()
  await expect(care).toHaveText("0")
  await expect(victories).toHaveText("4")
  await sidebar.locator("#pet-switch").click()
  await expect(sidebar.locator("#name")).toHaveText("Turuiemon")
  await expect(care).toHaveText("3")
  await expect(victories).toHaveText("2")
  await page.reload()
  await expect(care).toHaveText("3")
  await expect(victories).toHaveText("2")
  await sidebar.locator("#pet-switch").click()
  await expect(sidebar.locator("#name")).toHaveText("Agumon")
  await expect(care).toHaveText("0")
  await expect(victories).toHaveText("4")
  expect(errors).toEqual([])
})
