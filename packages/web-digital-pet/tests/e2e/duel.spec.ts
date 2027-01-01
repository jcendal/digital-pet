import { expect, type Page, test } from "@playwright/test"
import { openAdventure } from "./helpers/adventure.ts"

const enter = async (page: Page, seed: number, theme = "color", language = "es") => {
  await page.addInitScript(
    ({ theme, language, seed }) => {
      localStorage.setItem("digital-pet:theme", theme)
      localStorage.setItem("digital-pet:language", language)
      Math.random = () => seed / 4294967296
    },
    { theme, language, seed },
  )
  await openAdventure(page, { path: "http://127.0.0.1:4177/" })
  const frame = page.frameLocator('iframe[data-page="sidebar"]')
  const action = (key: string) => frame.locator('[data-route-action="' + key + '"]')
  await frame.locator("#adventure-toggle").click()
  await expect(action("area-vaccine").locator(".area-tag")).toHaveText("+2")
  await expect(action("area-virus").locator(".area-tag")).toHaveCount(0)
  await action("start").click()
  await action("choose-0").click()
  await expect(action("attack")).toBeEnabled()
  return { frame, action }
}

test("two guards, interrupted heavy and Auto stop preserve the round", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const { frame, action } = await enter(page, 0)
  await expect(frame.locator(".duel-location")).toContainText("Área Vacuna")
  const bonus = frame.locator(".duel-lineup > div").first().locator(".duel-bonus")
  const start = Number(await bonus.textContent())
  await action("guard").click()
  await expect(frame.locator("#artwork [data-duel-effect]")).toBeAttached()
  await expect(frame.locator(".duel-turn")).toContainText("Ronda 2")
  await action("guard").click()
  await expect(frame.locator(".duel-turn")).toContainText("Ronda 3")
  await expect(action("guard")).toBeDisabled()
  await expect(bonus).toHaveText("+" + (start + 16))
  await action("bonuses").click()
  await expect(frame.locator(".area-defense")).toContainText("+16")
  await expect(frame.locator(".area-field")).toContainText("+2")
  const centers = await frame.locator(".area-dialog .area-grid").evaluateAll((rows) =>
    rows.map((row) =>
      [row.firstElementChild, row.lastElementChild].map((cell) => {
        if (!cell) throw new Error("Missing bonus column")
        const rect = cell.getBoundingClientRect()
        return Math.round(rect.left + rect.width / 2)
      }),
    ),
  )
  for (const columns of centers.slice(1)) expect(columns).toEqual(centers[0])
  await action("close-bonuses").click()
  await expect(frame.locator(".duel-orders")).not.toContainText("%")
  await action("heavy").click()
  await expect(frame.locator("#artwork [data-duel-effect]")).toBeAttached()
  await page.reload()
  await frame.locator("#adventure-toggle").click()
  await expect(frame.locator(".duel-turn")).toContainText("Ronda 4")
  await expect(action("guard")).toBeDisabled()
  await expect(bonus).toHaveText("+" + start)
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

test("piercing uses the guard and only one hit", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  const { frame, action } = await enter(page, 6)
  await action("heavy").click()
  await expect(frame.locator("#battle-caption")).toHaveText("Escudo roto")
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
  test("manual round fits " + width + " " + theme + " " + language, async ({ page }) => {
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
    expect(initial).toMatchObject({ buttons: 6, fit: true })
    await action("heavy").press("Enter")
    await expect(frame.locator(".duel-points .scored")).toHaveCount(1)
    await expect(action("attack")).toBeEnabled()
    expect(await metrics()).toEqual(initial)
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

test("the first defeat ends a one-heart adventure even at zero XP", async ({ page }) => {
  test.setTimeout(80000)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  // Seed 18 loses the opening fight even with the Vaccine field bonus.
  const { frame, action } = await enter(page, 18)
  const lives = frame.locator(".route-lives")
  await expect(lives).toHaveAccessibleName("Vidas 1 / 2")
  await action("auto").click()
  await expect(action("home")).toBeVisible({ timeout: 35000 })
  await expect(lives).toHaveAccessibleName("Vidas 0 / 2")
  const checkEnd = async () => {
    await expect(action("home")).toBeVisible()
    await expect(frame.locator(".route-note")).toContainText("Fin de aventura")
    await expect(frame.locator(".route-count")).toHaveText("0 / 9")
    await expect(frame.locator(".route-choice, .route-row button, .route-landing")).toHaveCount(0)
    await expect(frame.locator(".route-defeated")).toBeVisible()
  }
  await checkEnd()
  await page.reload()
  await frame.locator("#adventure-toggle").click()
  await checkEnd()
  await action("home").click()
  await expect(frame.locator("#adventure-toggle")).toBeDisabled()
})
