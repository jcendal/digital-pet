import { expect, test } from "@playwright/test"
import { openSavedGame } from "./helpers/saved-game.ts"

test("the chest survives reload, cancellation and confirmed placement in the secondary slot", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.addInitScript(() => {
    localStorage.setItem("digital-pet:language", "es")
    localStorage.setItem("digital-pet:theme", "color")
    Math.random = () => 0.93
  })
  const url = "http://127.0.0.1:4177/"
  const createdAt = new Date().toISOString()
  const partner = (currentNodeId: string) => ({
    partnerId: currentNodeId,
    currentNodeId,
    createdAt,
    events: [{ createdAt, currentNodeId }],
    gauge: 0,
    isTerminal: false,
    lastTickAt: Date.parse(createdAt),
  })
  const current = { ...partner("3-001"), reserve: { ...partner("3-002"), pausedAt: Date.parse(createdAt) } }
  await openSavedGame(page, { current }, url)
  const frame = page.frameLocator('iframe[data-page="sidebar"]')
  const action = (id: string) => frame.locator('[data-route-action="' + id + '"]')
  const enter = () => frame.locator("#adventure-toggle").click()
  const snapshot = () =>
    page.evaluate(async () => {
      const path = "/src/client/persistence/journey-store.ts"
      return (await import(path)).currentJourney()
    })
  await enter()
  await action("start").click()
  // Take the left road to the final tile, resolving only the stops that start battles.
  for (let step = 0; step < 8; step++) {
    await expect(frame.locator(".route-count")).toHaveText(step + " / 9")
    // The preview also reads 0 / 9, before the first choice has been rendered.
    const choice = action("choose-0")
    await expect(choice).toBeEnabled()
    const fight = await choice.locator(".route-odds").count()
    await choice.click()
    if (fight) await action("skip").click()
  }
  await expect(action("choose-0")).toContainText("Abrir cofre")
  await action("choose-0").click()
  await expect(action("recruit")).toBeVisible()
  const offer = await snapshot()
  expect(offer.trip.phase.kind).toBe("offer")
  await page.reload()
  await enter()
  await expect(action("recruit")).toBeVisible()
  expect((await snapshot()).trip.phase).toEqual(offer.trip.phase)
  await action("recruit").click()
  await expect(action("principal")).toContainText("Principal")
  await expect(action("reserve")).toContainText("Secundario")
  await expect(frame.locator(".route-slots svg")).toHaveCount(2)
  await action("principal").click()
  await action("cancel").click()
  await action("cancel").click()
  expect((await snapshot()).owner).toEqual(offer.owner)
  await action("recruit").click()
  await action("reserve").click()
  await expect(frame.locator(".route-note")).toContainText("Secundario")
  await action("confirm").click()
  await expect(frame.locator(".route-panel")).toHaveCount(0)
  const saved = await snapshot()
  expect(saved.trip).toBeUndefined()
  expect(saved.owner.partnerId).toBe(offer.owner.partnerId)
  expect(saved.owner.reserve.partner.currentNodeId).toBe(offer.trip.phase.nodeId)
  expect(saved.owner.retiredPartners.map((p: { partnerId: string }) => p.partnerId)).toEqual(["3-002"])
})
