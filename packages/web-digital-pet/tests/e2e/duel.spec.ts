import { expect, type Page, test } from "@playwright/test"
import { saveAdventure } from "./helpers/adventure.ts"

const enter = async (page: Page, seed: number, theme = "color", language = "es") => {
  await page.addInitScript(
    ({ theme, language, seed }) => {
      localStorage.setItem("digital-pet:theme", theme)
      localStorage.setItem("digital-pet:language", language)
      Math.random = () => seed / 4294967296
    },
    { theme, language, seed },
  )
  await page.goto("http://127.0.0.1:4177")
  const frame = page.frameLocator('iframe[data-page="sidebar"]')
  await expect(frame.locator("#name")).not.toBeEmpty()
  await saveAdventure(page)
  const action = (key: string) => frame.locator('[data-route-action="' + key + '"]')
  await frame.locator("#adventure-toggle").click()
  await action("start").click()
  await action("choose-0").click()
  await expect(action("attack")).toBeEnabled()
  return { frame, action }
}

test("two guards, interrupted heavy and Auto stop preserve the round", async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const { frame, action } = await enter(page, 0)
  const shot = async (name: string) => page.screenshot({ path: info.outputPath(name + ".png") })
  await shot("ready")
  await action("guard").click()
  await expect(frame.locator("#artwork [data-duel-effect]")).toBeAttached()
  await page.waitForTimeout(420)
  await shot("guard")
  await expect(frame.locator(".duel-turn")).toContainText("Ronda 2")
  await action("guard").click()
  await expect(frame.locator(".duel-turn")).toContainText("Ronda 3")
  await expect(action("guard")).toBeDisabled()
  await expect(frame.locator(".duel-orders")).not.toContainText("%")
  await shot("spent")
  await action("heavy").click()
  await expect(frame.locator("#artwork [data-duel-effect]")).toBeAttached()
  await shot("charge")
  await page.reload()
  await frame.locator("#adventure-toggle").click()
  await expect(frame.locator(".duel-turn")).toContainText("Ronda 4")
  await expect(action("guard")).toBeDisabled()
  await action("auto").click()
  await expect(action("auto")).toHaveAttribute("aria-pressed", "true")
  await expect(action("attack")).toBeDisabled()
  await page.waitForTimeout(300)
  await action("auto").click()
  await expect(action("auto")).toHaveAttribute("aria-pressed", "false")
  await expect(action("attack").or(action("choose-0")).or(action("decline")).first()).toBeEnabled()
  if (await action("skip").isVisible()) await action("skip").click()
  await expect(frame.locator(".dueling")).toHaveCount(0)
})

test("piercing uses the guard and only one hit", async ({ page }, info) => {
  await page.setViewportSize({ width: 320, height: 568 })
  const { frame, action } = await enter(page, 3)
  await action("heavy").click()
  await page.waitForTimeout(390)
  await page.screenshot({ path: info.outputPath("charge-shield.png") })
  await expect(frame.locator("#battle-caption")).toHaveText("Escudo roto")
  await page.screenshot({ path: info.outputPath("break.png") })
  await expect(action("attack")).toBeEnabled()
  await expect(frame.locator(".duel-points .spent")).toHaveCount(1)
  await expect(frame.locator(".duel-points .scored")).toHaveCount(1)
})

for (const [width, height, theme, language] of [
  [320, 568, "lcd", "gl"],
  [360, 640, "color", "en"],
  [390, 844, "lcd", "ko"],
  [430, 932, "color", "es"],
] as const) {
  test("manual round fits " + width + " " + theme + " " + language, async ({ page }, info) => {
    await page.setViewportSize({ width, height })
    await page.emulateMedia({ reducedMotion: "reduce" })
    const { frame, action } = await enter(page, 3, theme, language)
    const metrics = () =>
      frame.locator(".dueling").evaluate((root) => {
        const controls = Array.from(root.querySelectorAll("button[data-route-action]"))
        return {
          buttons: controls.length,
          fit: controls.every((button) => {
            const r = button.getBoundingClientRect()
            return (
              r.height >= 44 &&
              r.left >= 0 &&
              r.right <= innerWidth &&
              r.bottom <= root.getBoundingClientRect().bottom + 1 &&
              button.scrollWidth <= button.clientWidth + 1
            )
          }),
          height: root.querySelector(".arena")?.clientHeight,
        }
      })
    const initial = await metrics()
    await expect(frame.locator(".duel-location .route-lives")).toBeVisible()
    expect(initial).toMatchObject({ buttons: 5, fit: true })
    await action("heavy").press("Enter")
    await expect(frame.locator(".duel-points .scored")).toHaveCount(1)
    await expect(action("attack")).toBeEnabled()
    expect(await metrics()).toEqual(initial)
    await page.screenshot({ path: info.outputPath("duel-" + width + ".png") })
  })
}

test("leaving mid-shot suspends Auto and restores the same exchange", async ({ page }) => {
  const { frame, action } = await enter(page, 0)
  const snapshot = () =>
    page.evaluate(async () => {
      const path = "/src/client/persistence/journey-store.ts"
      return (await (await import(path)).currentJourney()).trip
    })
  await action("auto").click()
  await expect.poll(async () => Boolean((await snapshot()).phase.duel.pending)).toBe(true)
  await page.locator("#map-button").click()
  await expect(frame.locator(".dueling")).toHaveCount(0)
  const paused = await snapshot()
  expect(paused.phase.duel.auto).toBe(true)
  await page.waitForTimeout(800)
  expect(await snapshot()).toEqual(paused)
  await page.locator('a[data-page="sidebar"]').click()
  await frame.locator("#adventure-toggle").click()
  await expect(action("auto")).toHaveAttribute("aria-pressed", "true")
  await action("auto").click()
  await expect.poll(async () => (await snapshot()).phase.duel.auto).toBe(false)
  await expect(action("attack")).toBeEnabled()
  expect((await snapshot()).phase.duel.last).toEqual(paused.phase.duel.pending.exchange)
})

test("one life saves the first defeat, a second ends the adventure even at zero XP", async ({ page }, info) => {
  test.setTimeout(80000)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  const { frame, action } = await enter(page, 2)
  const lives = frame.locator(".route-lives")
  const shot = async (name: string) => page.screenshot({ path: info.outputPath(name + ".png") })
  await expect(lives).toHaveAccessibleName("Vidas 1 / 2")
  await shot("duel")
  await action("auto").click()
  await expect(action("ack")).toBeVisible({ timeout: 35000 })
  await expect(lives).toHaveAccessibleName("Vidas 0 / 2")
  await expect(frame.locator(".route-count")).toHaveText("1 / 9")
  await shot("saved")
  await page.reload()
  await frame.locator("#adventure-toggle").click()
  await action("ack").click()
  await expect(frame.locator(".route-note")).toHaveText("Elige camino")
  await expect(lives).toHaveAccessibleName("Vidas 0 / 2")
  await shot("last")
  await action("choose-0").click()
  await action("skip").click()
  const checkEnd = async () => {
    await expect(action("home")).toBeVisible()
    await expect(frame.locator(".route-note")).toContainText("Fin de aventura")
    await expect(frame.locator(".route-count")).toHaveText("1 / 9")
    await expect(frame.locator(".route-choice, .route-row button, .route-landing")).toHaveCount(0)
    await expect(frame.locator(".route-defeated")).toContainText("Hiyarimon")
  }
  await checkEnd()
  await shot("end")
  await page.reload()
  await frame.locator("#adventure-toggle").click()
  await checkEnd()
  await action("home").click()
  await expect(frame.locator("#adventure-toggle")).toBeDisabled()
})
