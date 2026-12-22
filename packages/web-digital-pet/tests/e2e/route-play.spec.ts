import { expect, test } from "@playwright/test"
import { saveAdventure } from "./helpers/adventure.ts"

test("route preview, persisted choice, combat and return", async ({ page }, info) => {
  const errors: string[] = []
  page.on("pageerror", (error) => errors.push(error.message))
  await page.setViewportSize({ width: 390, height: 844 })
  await page.addInitScript(() => {
    localStorage.setItem("digital-pet:theme", "color")
    localStorage.setItem("digital-pet:language", "es")
    Math.random = () => 0.75
  })
  await page.goto("/")
  const frame = page.frameLocator('iframe[data-page="sidebar"]')
  await expect(frame.locator("#name")).not.toBeEmpty()
  await saveAdventure(page)
  const click = (id: string) => frame.locator('[data-route-action="' + id + '"]').click({ timeout: 6000 })
  await frame.locator("#adventure-toggle").click()
  await expect(frame.locator(".route-panel")).toBeVisible()
  await page.screenshot({ path: info.outputPath("preview.png") })
  await click("start")
  await page.screenshot({ path: info.outputPath("start.png") })
  await click("choose-0")
  await click("skip")
  await click("ack")
  await expect(frame.locator('[data-route-action="choose-1"]')).toBeVisible()
  await page.screenshot({ path: info.outputPath("fork.png") })
  await click("pause")
  await page.reload()
  await frame.locator("#adventure-toggle").click()
  await click("choose-0")
  await click("skip")
  await click("ack")
  await click("choose-1")
  await click("ack")
  await page.screenshot({ path: info.outputPath("shelter.png") })
  await click("retreat")
  await click("confirm")
  await click("home")
  await expect(frame.locator("#adventure-toggle")).toBeDisabled()
  expect(errors).toEqual([])
})

test("a full journey evolves the partner, keeps the trip and awards the boss star", async ({ page }, info) => {
  test.setTimeout(80000)
  await page.setViewportSize({ width: 320, height: 568 })
  await page.addInitScript(() => {
    Math.random = () => 0
  })
  await page.goto("http://127.0.0.1:4177")
  const frame = page.frameLocator('iframe[data-page="sidebar"]')
  await expect(frame.locator("#name")).not.toBeEmpty()
  await saveAdventure(page)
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
  for (let i = 0; i < 20; i++) {
    await expect(action("choose-0")).toBeVisible()
    const state = await snapshot()
    expect(state.trip.id).toBe(initial.trip.id)
    const stop = state.trip.plan.stops[state.trip.step]
    await click("choose-0")
    if (stop.options[0].kind === "fight") {
      await click("skip")
    }
    await expect(action("ack")).toBeVisible()
    await click("ack")
    if (!i) {
      await expect(frame.locator("#artwork[data-reveal]")).toBeVisible()
      await page.screenshot({ path: info.outputPath("route-evolution.png") })
      await expect(action("decline")).toBeVisible()
      const evolved = await snapshot()
      expect(evolved.owner.currentNodeId).not.toBe(initial.owner.currentNodeId)
      expect(evolved.owner.xp.gauge).toBe(evolved.trip.history[0].applied - 1)
    }
    await expect(action("decline").or(action("choose-0")).or(action("home")).first()).toBeVisible()
    if (await action("decline").isVisible()) await click("decline")
    await expect(action("choose-0").or(action("home"))).toBeVisible()
    if (await action("home").isVisible()) {
      await page.screenshot({ path: info.outputPath("end.png") })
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
      expect(version).toBe(5)
      await page.reload()
      await frame.locator("#adventure-toggle").click()
    }
  }
  expect(ended).toBe(true)
  expect((await snapshot()).owner.bossVictories).toHaveLength(1)
})
