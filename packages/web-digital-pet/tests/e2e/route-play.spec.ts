import { expect, test } from "@playwright/test"
import { openAdventure } from "./helpers/adventure.ts"

test("route preview, persisted choice, combat and return", async ({ page }) => {
  const errors: string[] = []
  page.on("pageerror", (error) => errors.push(error.message))
  await page.setViewportSize({ width: 390, height: 844 })
  await page.addInitScript(() => {
    localStorage.setItem("digital-pet:theme", "color")
    localStorage.setItem("digital-pet:language", "es")
    Math.random = () => 0.75
  })
  await openAdventure(page)
  const frame = page.frameLocator('iframe[data-page="sidebar"]')
  const click = (id: string) => frame.locator('[data-route-action="' + id + '"]').click({ timeout: 6000 })
  await frame.locator("#adventure-toggle").click()
  await expect(frame.locator(".route-panel")).toBeVisible()
  await expect(frame.locator('[data-route-action^="slot-"], [data-route-action="boss"]')).toHaveCount(0)
  await expect(frame.locator(".route-note")).toHaveText("Espera de 2 h desde el inicio.")
  const endpoint = frame.locator(".route-final .route-tile")
  const path = frame.locator(".route-row")
  await expect(path).toHaveCount(10)
  const preview = await path.allTextContents()
  const areas = frame.locator(".area-options button")
  await expect(areas).toHaveCount(2)
  await expect(frame.locator(".area-options .precision-icon")).toHaveCount(0)
  await click("area-data")
  await click("area-help")
  await expect(frame.getByRole("dialog")).toContainText("Área Dato")
  await click("close-bonuses")
  await expect(path).toHaveText(preview)
  await expect(endpoint).toHaveText("?")
  await expect(endpoint).toHaveAccessibleName("Destino desconocido")
  await expect(frame.locator(".route-final svg, .route-final [title], .route-row button")).toHaveCount(0)
  await expect(frame.locator(".route-panel")).not.toContainText(/Cofre|Jefe|85\s*%|15\s*%/)
  await click("back")
  await expect(frame.locator("#adventure-toggle")).toBeEnabled()
  await frame.locator("#adventure-toggle").click()
  await expect(path).toHaveText(preview)
  await expect(areas.last()).toHaveAttribute("aria-pressed", "true")
  await click("start")
  await expect(frame.locator(".route-choice")).toBeVisible()
  await expect(path).toHaveText(preview)
  await expect(frame.locator(".route-location")).not.toContainText("Cofre")
  await click("choose-0")
  await click("skip")
  await expect(frame.locator('[data-route-action="choose-1"]')).toBeVisible()
  await expect(frame.locator(".route-count")).toHaveText("1 / 9")
  await expect(frame.locator(".route-receipt")).toContainText("Victoria+8 XP")
  await expect(frame.locator(".route-odds")).toHaveCount(2)
  await expect(frame.locator(".route-price")).toHaveCount(2)
  await expect(frame.locator(".route-linked").last().locator(".route-tile > span:last-child")).toHaveText([
    "Datos",
    "Refugio",
  ])
  await expect(frame.locator(".route-buttons")).not.toContainText(/↑|Datos|Refugio/)
  await expect(frame.locator('[data-route-action="node-1"]')).toHaveAccessibleName(/Probabilidad de victoria.*Derrota/)
  await expect(frame.locator('[data-route-action="ack"]')).toHaveCount(0)
  const map = frame.locator(".route-map")
  await expect(frame.locator(".route-landing")).toHaveCount(0)
  const initialScroll = await map.evaluate((el) => el.scrollTop)
  await map.evaluate((el) => {
    el.scrollTop = 0
  })
  await click("center")
  await expect.poll(() => map.evaluate((el) => el.scrollTop)).toBe(initialScroll)
  await click("pause")
  await page.reload()
  await frame.locator("#adventure-toggle").click()
  await expect(endpoint).toHaveText("?")
  await expect(frame.locator(".route-location")).toContainText("Área Dato")
  await click("choose-1")
  await click("skip")
  await expect(frame.locator(".route-choice")).toHaveCount(1)
  await expect(frame.locator('.route-row[data-step="3"] .route-tile:first-child')).toHaveClass(/bypassed/)
  await expect(frame.locator('.route-row[data-step="3"] button')).toContainText("Refugio")
  await click("node-0")
  await expect(frame.locator(".route-count")).toHaveText("3 / 9")
  await expect(frame.locator('.route-row[data-step="3"] .route-tile:nth-child(2)')).toHaveAttribute("data-here", "true")
  await expect(frame.locator('.route-row[data-step="2"] .visited')).toHaveCount(1)
  await expect(frame.locator(".route-price .route-heart")).toBeVisible()
  await expect(frame.locator(".route-landing")).toHaveCount(0)
  await expect(frame.locator(".route-choice")).toHaveJSProperty("inert", false)
  await click("retreat")
  await expect(frame.locator('[data-route-action="node-0"]')).toBeDisabled()
  await click("back")
  await expect(frame.locator(".route-count")).toHaveText("3 / 9")
  await expect(frame.locator(".route-lives .filled")).toHaveCount(2)
  await click("retreat")
  await click("confirm")
  await expect(endpoint).toHaveText("?")
  await click("home")
  await expect(frame.locator("#adventure-toggle")).toBeDisabled()
  expect(errors).toEqual([])
})

test("a full journey evolves the partner, keeps the trip and awards the boss star", async ({ page }) => {
  test.setTimeout(80000)
  await page.setViewportSize({ width: 320, height: 568 })
  await page.addInitScript(() => {
    Math.random = () => 0
  })
  await openAdventure(page, { path: "http://127.0.0.1:4177/" })
  const frame = page.frameLocator('iframe[data-page="sidebar"]')
  await expect(frame.locator("#adventure-toggle")).toBeEnabled()
  await page.evaluate(async () => {
    const url = "/src/client/persistence/pet-store.ts"
    const store = await import(url)
    const file = await store.exportSave()
    await store.replaceLocalState({ ...file, state: { ...file.state, xp: { ...file.state.xp, gauge: 359 } } })
  })
  await page.reload()
  const action = (id: string) => frame.locator('[data-route-action="' + id + '"]')
  const click = (id: string) => action(id).click({ timeout: 8000 })
  await frame.locator("#adventure-toggle").click()
  await click("start")
  const snapshot = () =>
    page.evaluate(async () => {
      const url = "/src/client/persistence/journey-store.ts"
      return (await import(url)).currentJourney()
    })
  const initial = await snapshot()
  let ended = false
  let height = 0
  for (let i = 0; i < 20; i++) {
    await expect(action("choose-0")).toBeVisible()
    await expect(frame.locator(".route-count")).toHaveText(i + " / 9")
    await expect
      .poll(() =>
        frame.locator(".route-map").evaluate((map) => {
          const rect = map.getBoundingClientRect()
          return Array.from(map.querySelectorAll("button,[data-here]")).every((el) => {
            const tile = el.getBoundingClientRect()
            return tile.top >= rect.top && tile.bottom <= rect.bottom
          })
        }),
      )
      .toBe(true)
    const size = await frame.locator(".route-panel").evaluate((p) => ({
      height: p.querySelector(".route-map")?.clientHeight ?? 0,
      overflow: p.scrollHeight - p.clientHeight,
      wrapped: Array.from(p.querySelectorAll(".route-price, .route-odds")).some(
        (x) => x.scrollWidth > x.clientWidth + 1,
      ),
    }))
    if (!i) height = size.height
    expect(size.overflow).toBeLessThanOrEqual(1)
    expect(size.wrapped).toBe(false)
    expect(Math.abs(size.height - height)).toBeLessThanOrEqual(2)
    const state = await snapshot()
    expect(state.trip.id).toBe(initial.trip.id)
    const stop = state.trip.plan.stops[state.trip.step]
    const endpoint = frame.locator(".route-final .route-tile")
    if (stop.kind === "final") {
      await expect(endpoint).not.toHaveText("?")
      await expect(endpoint.locator("svg[data-monster-id]")).toHaveAttribute("data-monster-id", stop.options[0].nodeId)
      await expect(frame.locator(".route-location")).toContainText(/★|⚠/)
    } else {
      await expect(endpoint).toHaveText("?")
      await expect(frame.locator(".route-location")).not.toContainText(/★|⚠/)
    }
    await click("choose-0")
    if (stop.options[0].kind === "fight") {
      await click("skip")
    }
    if (!i) {
      await expect(action("ack")).toBeVisible()
      await click("ack")
      await expect(frame.locator("#artwork[data-reveal]")).toBeVisible()
      await expect(action("decline")).toBeVisible()
      const evolved = await snapshot()
      expect(evolved.owner.currentNodeId).not.toBe(initial.owner.currentNodeId)
      expect(evolved.owner.xp.gauge).toBe(evolved.trip.history[0].applied - 1)
    }
    await expect(action("decline").or(action("choose-0")).or(action("home")).first()).toBeVisible()
    if (await action("decline").isVisible()) await click("decline")
    await expect(action("choose-0").or(action("home"))).toBeVisible()
    if (await action("home").isVisible()) {
      await expect(frame.locator(".route-count")).toHaveText("9 / 9")
      await expect(frame.locator(".route-receipt")).toContainText("★")
      await click("home")
      ended = true
      break
    }
    if (!i) {
      await click("pause")
      const version = await page.evaluate(async () => {
        const url = "/src/client/persistence/pet-store.ts"
        const store = await import(url)
        const file = await store.exportSave()
        await store.replaceLocalState(file)
        await store.restorePreviousSave()
        return file.version
      })
      expect(version).toBe(8)
      await page.reload()
      await frame.locator("#adventure-toggle").click()
    }
  }
  expect(ended).toBe(true)
  expect((await snapshot()).owner.bossVictories).toHaveLength(1)
})
