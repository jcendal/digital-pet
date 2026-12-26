import { expect, test } from "@playwright/test"
import { openOptions } from "./helpers/navigation.ts"
import { openSavedGame } from "./helpers/saved-game.ts"

test("Team opens first and tabs preserve filters, support keyboard navigation, history routes and browser Back", async ({
  page,
}) => {
  await page.goto("/")
  await page.locator('a[data-page="dex"]').click()
  const dexTab = page.locator("#dex-dex-tab")
  const teamTab = page.locator("#dex-team-tab")
  const historyTab = page.locator("#dex-history-tab")
  const teamPanel = page.locator("#dex-team-panel")
  const dex = page.frameLocator('iframe[data-page="dex"]')
  const history = page.frameLocator('iframe[data-page="history"]')
  await expect(teamTab).toHaveAttribute("aria-selected", "true")
  await expect(page.getByRole("tab").first()).toHaveAttribute("id", "dex-team-tab")
  await expect(page.locator('a[data-page="dex"]')).toHaveAccessibleName("TEAM")
  await expect(teamPanel).toBeVisible()
  await dexTab.click()
  await expect(dex.locator(".guide .content")).not.toBeEmpty()
  await expect(dexTab).toHaveAttribute("aria-selected", "true")
  await expect(teamTab).toHaveAttribute("tabindex", "-1")
  await expect(historyTab).toHaveAttribute("tabindex", "-1")
  await expect(page.getByRole("tab")).toHaveCount(3)
  const entries = dex.locator("#entries.grid .entry")
  await expect(entries).toHaveCount(650)
  const registered = dex.locator("#entries .entry[data-id]")
  const before = await registered.count()
  await dex.locator('#entries [data-id="0-001"]').click()
  const variants = dex.locator(".egg-variant")
  await expect(variants).toHaveCount(10)
  await expect(dex.locator(".egg-variant[open]")).toHaveCount(0)
  await variants.first().locator("summary").click()
  await expect(variants.first().getByRole("listitem")).toContainText("Botamon")
  await variants.nth(1).locator("summary").press("Enter")
  await expect(variants.nth(1).getByRole("listitem")).toContainText("Punimon")
  await variants.first().locator("summary").click()
  await expect(variants.first().locator(".hatchling")).toBeHidden()
  await expect(variants.nth(1).locator(".hatchling")).toBeVisible()
  await expect(dex.locator(".hatchling").filter({ hasText: "???" })).toHaveCount(0)
  await expect(dex.locator(".combat-stats")).toHaveCount(0)
  await dex.locator('[data-action="back"]').click()
  await expect(registered).toHaveCount(before)
  await dex.locator('[data-action="filters"]').click()
  await dex.locator("#search").fill("Agumon")
  await dex.locator("#stage").selectOption("3")
  await dexTab.focus()
  await dexTab.press("ArrowLeft")
  await expect(teamTab).toBeFocused()
  await expect(teamTab).toHaveAttribute("aria-selected", "true")
  await expect(dexTab).toHaveAttribute("tabindex", "-1")
  await expect(page).toHaveURL(/\/dex\?tab=team$/)
  await expect(teamPanel).toBeVisible()
  await expect(page.locator('iframe[data-page="dex"]')).not.toBeVisible()
  await teamTab.press("End")
  await expect(historyTab).toBeFocused()
  await expect(historyTab).toHaveAttribute("aria-selected", "true")
  await expect(page).toHaveURL(/\/history$/)
  await expect(history.locator("#generation-count")).not.toHaveText("00")
  await expect(page.locator('iframe[data-page="dex"]')).not.toBeVisible()
  await expect(page.locator('a[data-page="dex"]')).toHaveAttribute("aria-current", "page")
  await historyTab.press("Home")
  await expect(teamTab).toBeFocused()
  await teamTab.press("ArrowRight")
  await expect(dexTab).toBeFocused()
  await expect(dex.locator("#search")).toHaveValue("Agumon")
  await expect(dex.locator("#stage")).toHaveValue("3")
  await expect(dex.locator('[data-action="filters"]')).toHaveAttribute("aria-expanded", "true")
  await dexTab.press("End")
  await expect(historyTab).toBeFocused()
  await historyTab.press("ArrowRight")
  await expect(teamTab).toBeFocused()
  await teamTab.press("ArrowLeft")
  await expect(historyTab).toBeFocused()
  await historyTab.press("ArrowLeft")
  await expect(dexTab).toBeFocused()
  await dexTab.press("ArrowLeft")
  await expect(teamTab).toBeFocused()
  await expect(teamPanel).toBeVisible()
  await teamTab.press("ArrowRight")
  await expect(dexTab).toBeFocused()
  await page.goBack()
  await expect(teamTab).toHaveAttribute("aria-selected", "true")
  await expect(page).toHaveURL(/\/dex\?tab=team$/)
  await expect(teamPanel).toBeVisible()
  await page.reload()
  await expect(teamTab).toHaveAttribute("aria-selected", "true")
  await expect(teamPanel).toBeVisible()
  await teamTab.press("End")
  await expect(historyTab).toHaveAttribute("aria-selected", "true")
  await expect(history.locator("#generation-count")).not.toHaveText("00")
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 800 })
    for (const tab of [dexTab, teamTab, historyTab]) {
      const box = await tab.boundingBox()
      if (!box) throw new Error("Missing Dex tab")
      expect(box.height).toBeGreaterThanOrEqual(44)
      expect(box.x).toBeGreaterThanOrEqual(0)
      expect(box.x + box.width).toBeLessThanOrEqual(width)
    }
  }
  await page.locator("#map-button").click()
  await expect(page.locator("#dex-view")).not.toBeVisible()
  await expect(page.locator("#world-map-view")).toBeVisible()
})

test("the first visible egg opens the real Dex and lists classic hatchlings without registering them", async ({
  page,
}) => {
  const createdAt = new Date().toISOString()
  await openSavedGame(
    page,
    {
      current: {
        partnerId: "classic-egg",
        currentNodeId: "0-001",
        createdAt,
        events: [{ currentNodeId: "0-001", createdAt }],
        gauge: 0,
        lastTickAt: Date.now(),
        isTerminal: false,
      },
    },
    "/dex",
  )
  const dex = page.frameLocator('iframe[data-page="dex"]')
  await dex.locator('[data-id="0-001"]').click()
  const classic = dex.locator(".egg-variant").filter({ hasText: "Classic egg" })
  await classic.locator("summary").click()
  await expect(classic.getByRole("listitem")).toHaveCount(31)
  const last = classic.getByRole("listitem").last()
  await expect(last).toContainText("Sunamon")
  await last.scrollIntoViewIfNeeded()
  await expect(classic.locator("summary")).toBeInViewport()
  await classic.locator("summary").click()
  await expect(classic.locator("summary")).toBeInViewport({ ratio: 0.95 })
  await dex.locator('[data-action="back"]').click()
  await expect(dex.locator("#entries .entry[data-id]")).toHaveCount(1)
})

test("the local companion server retains accessible save-source controls", async ({ page }) => {
  await page.goto("http://127.0.0.1:4176")
  await openOptions(page)
  await expect(page.locator("#save-source-section")).toBeVisible()
  await page.setViewportSize({ width: 320, height: 800 })
  for (const id of ["source-computer", "source-browser"]) {
    const selector = page.locator(`#${id}`)
    await selector.scrollIntoViewIfNeeded()
    const box = await selector.boundingBox()
    if (!box) throw new Error("Missing save selector")
    expect(box.width).toBe(16)
    expect(box.height).toBe(16)
  }
})
