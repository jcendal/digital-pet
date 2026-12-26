import { expect, type Page, test } from "@playwright/test"
import { openSavedGame } from "./helpers/saved-game.ts"

test.use({ locale: "es-ES" })

const saved = (page: Page) =>
  page.evaluate(async () => {
    const database = await new Promise<IDBDatabase>((resolve) => {
      const open = indexedDB.open("web-digital-pet")
      open.onsuccess = () => resolve(open.result)
    })
    const state = await new Promise<Record<string, unknown>>((resolve) => {
      const read = database.transaction("pet").objectStore("pet").get("current")
      read.onsuccess = () => resolve(read.result)
    })
    database.close()
    return state.xp ? { ...state, ...state.xp, isTerminal: false } : state
  })

const openDuel = async (
  page: Page,
  nodeId: string,
  victories: number,
  dirty: boolean,
  isTerminal = false,
  hoursAway = 0,
) => {
  await page.addInitScript(() => {
    Math.random = () => 0
  })
  await page.setViewportSize({ width: 390, height: 844 })
  const now = Date.now()
  await openSavedGame(page, {
    current: {
      partnerId: "duel-fixture",
      currentNodeId: nodeId,
      combatVictories: victories,
      createdAt: new Date(now).toISOString(),
      lastTickAt: now - hoursAway * 3_600_000,
      gauge: hoursAway ? 74_000_000 : 75_000_000,
      isTerminal,
      events: [{ currentNodeId: nodeId, createdAt: new Date(now).toISOString() }],
      hygiene: {
        poops: dirty ? [now - 3, now - 2, now - 1] : [],
        nextAt: dirty ? null : now + 3_600_000,
        happyUntil: 0,
      },
    },
  })
  await expect(page.frameLocator('iframe[data-page="sidebar"]').locator("#phase")).toHaveText("COMBATE")
}

test("returning after 12 hours plays a single duel and persists its result across reload", async ({ page }) => {
  const errors: string[] = []
  page.on("pageerror", (error) => errors.push(error.message))
  await page.addInitScript(() => localStorage.setItem("digital-pet:theme", "color"))
  await openDuel(page, "4-010", 0, true, false, 12)
  const sidebar = page.frameLocator('iframe[data-page="sidebar"]')
  expect((await saved(page)).pendingEvolution).toMatchObject({ targetNodeId: null })
  await expect(sidebar.locator(".battle-intro #artwork[data-banner]")).toBeAttached()
  await expect(sidebar.locator("#player-score .filled").first()).toBeVisible()
  const secondIntro = await sidebar.locator("#artwork").evaluateHandle(() => {
    const state = { restarted: false }
    window.addEventListener("message", ({ data }) => {
      if (data?.type === "presentation-state" && data.state.phase === "battle") state.restarted = true
    })
    return state
  })
  await page.evaluate(() => {
    const frame = document.querySelector<HTMLIFrameElement>('iframe[data-page="sidebar"]')
    frame?.contentWindow?.postMessage({ type: "browser-save-updated" }, location.origin)
  })
  await expect(sidebar.locator("#player-score .filled").nth(1)).toBeVisible()
  await expect(sidebar.locator("#evolution-notice")).toHaveText("No hay evoluciones disponibles.", { timeout: 25_000 })
  await expect(sidebar.locator("#evolution-notice")).toBeVisible()
  expect(await secondIntro.jsonValue()).toEqual({ restarted: false })
  await expect(sidebar.locator("#phase")).toHaveText("TRISTE", { timeout: 10_000 })
  const resolved = await saved(page)
  expect(resolved).toMatchObject({ currentNodeId: "4-010", gauge: 0, combatVictories: 1 })
  expect(resolved.pendingEvolution).toBeUndefined()
  await page.reload()
  await expect(sidebar.locator("#phase")).toHaveText("TRISTE")
  expect((await saved(page)).combatVictories).toBe(1)
  expect(errors).toEqual([])
})

test("a legacy final form with no outgoing connections still fights and retains a win after reload", async ({
  page,
}) => {
  await openDuel(page, "4-133", 2, false, true)
  const sidebar = page.frameLocator('iframe[data-page="sidebar"]')
  await expect(sidebar.locator("#evolution-notice")).toHaveText("No hay evoluciones disponibles.", { timeout: 30_000 })
  await expect(sidebar.locator("#evolution-notice")).toBeVisible({ timeout: 30_000 })
  await expect(sidebar.locator("#phase")).toHaveText("ACTIVO", { timeout: 10_000 })
  expect(await saved(page)).toMatchObject({ currentNodeId: "4-133", gauge: 0, combatVictories: 3, isTerminal: false })
  await page.reload()
  await expect(sidebar.locator('#pet-indicators [data-indicator="victories"]')).toHaveText("3")
  expect(await saved(page)).toMatchObject({ currentNodeId: "4-133", gauge: 0, combatVictories: 3, isTerminal: false })
})

test("a legacy duel honors the original third win and the Dex shows current web routes", async ({ page }) => {
  await openDuel(page, "4-077", 2, false)
  const sidebar = page.frameLocator('iframe[data-page="sidebar"]')
  await expect(sidebar.locator("#name")).toHaveText(/Meicrackmon/i, { timeout: 30_000 })
  await expect(sidebar.locator("#phase")).toHaveText("EVOLUCIONADO")
  await expect(sidebar.locator("#phase")).toHaveText("ACTIVO", { timeout: 10_000 })
  await expect(sidebar.locator('#pet-indicators [data-indicator="victories"]')).toHaveText("0")
  const result = await saved(page)
  expect(result.currentNodeId).toBe("5-078")
  expect(result.combatVictories).toBe(0)
  expect(result.gauge).toBe(0)
  expect(result.events).toHaveLength(2)
  await page.goto("/dex?selected=4-077")
  const dex = page.frameLocator('iframe[data-page="dex"]')
  await expect(dex.locator(".detail-name h2")).toHaveText("Meicoomon")
  const requirement = dex.getByRole("button", { name: /Meicrackmon/ })
  await expect(requirement).toContainText("Solo XP")
  await expect(dex.locator(".guide")).not.toContainText("3+")
})
