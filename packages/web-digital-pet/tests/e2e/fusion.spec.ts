import { expect, type Page, test } from "@playwright/test"
import { openSavedGame } from "./helpers/saved-game.ts"

test.use({ locale: "es-ES" })
const setup = async (page: Page, known = true, gauge = 576) => {
  const now = Date.now(),
    createdAt = new Date(now).toISOString()
  const pet = (partnerId: string, currentNodeId: string) => ({
    partnerId,
    currentNodeId,
    createdAt,
    events: [{ createdAt, currentNodeId }],
    rules: 2,
    revision: 0,
    xp: {
      lastTickAt: now,
      gauge,
      combatVictories: partnerId === "main" ? 12 : 3,
      passiveUsed: 0,
      held: 0,
      mastery: 0,
      excess: 0,
    },
  })
  await openSavedGame(
    page,
    {
      current: {
        ...pet("main", "6-028"),
        teamRevision: 0,
        bossVictories: [],
        socialCredits: [],
        retiredPartners: [],
        worldVisit: { regionId: "gear-savannah", locationId: "gear-savannah" },
        ...(known ? { reserve: { partner: pet("other", "6-038"), pausedAt: now } } : {}),
      },
    },
    "/dex?tab=team",
  )
  const principal = page.locator('[data-team-slot="principal"]')
  await expect(principal.locator(".team-fusion")).toBeVisible()
  const victories = principal.locator('[data-indicator="victories"]')
  await expect(victories).toHaveText("12")
  await expect(victories).toHaveAccessibleName("Victorias de combate en esta forma: 12")
  expect(await principal.locator(".team-heading").evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
  await principal.click()
  const d = page.frameLocator('iframe[data-page="dex"]')
  await d.locator('[data-action="fusion"]').click()
  return d
}
test("a missing Dex partner stays hidden, and XP alone cannot unlock fusion", async ({ page }) => {
  const d = await setup(page, false)
  await expect(d.locator(".fusion-pair")).toContainText("???")
  await expect(d.locator('[data-monster-id="6-038"], [data-action="fuse"]')).toHaveCount(0)
})
test("one XP short keeps fusion locked even when the other form is in reserve", async ({ page }) => {
  const d = await setup(page, true, 575)
  await expect(d.locator(".xpbox")).toContainText("575 / 720")
  await d.locator('[data-action="reserveFusion"]').click()
  await d.locator('[data-action="fusion"]').click()
  await d.locator('[data-action="releaseFusion"]').click()
  await d.locator('[data-action="fusion"]').click()
  await expect(d.locator('[data-action="reserveFusion"]')).toBeVisible()
  await expect(d.locator('[data-action="fuse"]')).toHaveCount(0)
})
for (const theme of ["color", "lcd"])
  test("fusion from the Dex preserves the reserve and reveals once in " + theme, async ({ page }) => {
    await page.setViewportSize(theme === "color" ? { width: 390, height: 844 } : { width: 320, height: 568 })
    await page.addInitScript((t) => localStorage.setItem("digital-pet:theme", t), theme)
    const d = await setup(page)
    await expect(d.locator(".fusion-pair [data-monster-id]")).toHaveCount(2)
    await expect(d.locator(".xpbox")).toBeVisible()
    await expect(d.locator(".xpbox")).toContainText("576 / 720")
    expect(await d.locator(".content").evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1)
    await d.locator('[data-action="fuse"]').click()
    await d.locator('[data-action="cancel"]').click()
    await d.locator('[data-action="fuse"]').click()
    await expect(d.locator(".fusion-result")).toHaveText("???")
    expect(await d.locator(".content").evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1)
    await expect(d.locator('[data-monster-id="7-033"]')).toHaveCount(0)
    await d.locator('[data-action="confirmFusion"]').click()
    const sidebar = page.frameLocator('iframe[data-page="sidebar"]')
    const reveal = sidebar.locator("#artwork[data-reveal]")
    await expect(reveal).toBeVisible()
    await expect(sidebar.locator("#name")).toHaveText(/BlitzGreymon/i)
    await expect(sidebar.locator("#phase")).toHaveText(/fusión/i)
    if (theme === "lcd") {
      await page.reload()
      await expect(reveal).toBeVisible()
    }
    await expect(sidebar.locator("#name")).toHaveText(/Alter-S/i, { timeout: 10000 })
    await expect(reveal).toHaveCount(0, { timeout: 10000 })
    await page.goto("/dex?selected=7-033")
    await d.locator('[data-action="history"]').click()
    await expect(d.locator(".guide")).toContainText(/CresGarurumon/i)
    await page.goto("/dex?tab=team")
    await expect(page.locator('#team-members [data-indicator="victories"]')).toHaveText(["0", "3"])
    await expect(page.locator('[data-team-slot="reserve"]')).toContainText(/CresGarurumon/i)
  })
