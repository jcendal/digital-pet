import { REGION_BOSS_SLOTS } from "@jcendal/digital-pet-fields/data/bosses.ts"
import { expect, type Page, test } from "@playwright/test"

const setPrimary = async (page: Page, nodeId: string, cleared = 0) => {
  const wins = Object.entries(REGION_BOSS_SLOTS)
    .slice(0, cleared)
    .flatMap(([regionId, slots]) =>
      slots.map(({ nodeId }) => ({ regionId, nodeId, defeatedAt: new Date().toISOString() })),
    )
  await page.evaluate(
    async ({ id, wins }) => {
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const open = indexedDB.open("web-digital-pet")
        open.onerror = () => reject(open.error)
        open.onsuccess = () => resolve(open.result)
      })
      await new Promise<void>((resolve, reject) => {
        const transaction = db.transaction("pet", "readwrite")
        const store = transaction.objectStore("pet")
        const read = store.get("current")
        read.onsuccess = () => {
          const createdAt = new Date().toISOString()
          const pet = {
            partnerId: "principal",
            createdAt,
            currentNodeId: id,
            lastTickAt: Date.now(),
            gauge: 0,
            isTerminal: false,
            events: [{ createdAt, currentNodeId: id }],
          }
          store.put(
            {
              ...pet,
              worldVisit: read.result.worldVisit,
              bossVictories: wins,
              reserve: {
                ...pet,
                partnerId: "reserve",
                currentNodeId: "7-001",
                events: [{ createdAt, currentNodeId: "7-001" }],
                pausedAt: Date.now(),
              },
            },
            "current",
          )
        }
        transaction.oncomplete = () => resolve()
        transaction.onabort = () => reject(transaction.error)
      })
      db.close()
    },
    { id: nodeId, wins },
  )
  await page.reload()
  if (new URL(page.url()).hash !== "#map") await page.locator("#map-button").click()
  await expect(page.locator("#world-map-view")).toBeVisible()
  await expect(page.locator("#map-count")).toHaveText(`${cleared} / 10`)
  await expect(page.locator("#world-map-view")).toHaveAttribute("aria-busy", "false")
}

for (const theme of ["color", "lcd"]) {
  test(`region risk follows the primary companion on both travel paths in ${theme}`, async ({ browser }, info) => {
    const context = await browser.newContext({
      locale: "es-ES",
      viewport: { width: 390, height: 844 },
      reducedMotion: "reduce",
    })
    const page = await context.newPage()
    await page.goto("http://127.0.0.1:4175")
    await expect(page.frameLocator('iframe[data-page="sidebar"]').locator("#name")).not.toBeEmpty()
    await page.evaluate((value) => localStorage.setItem("digital-pet:theme", value), theme)
    await setPrimary(page, "1-016", 3)
    const castle = page.locator('[data-map-zone="vamdemon-castle"]')
    const dialog = page.locator("#map-warning")
    await expect(castle).toHaveAttribute("data-risk", "")
    await expect(castle).toHaveAccessibleName(/Difícil.*Riesgo alto/i)
    await expect(page.locator("#map-current-level")).toHaveText("Fácil")
    await expect(page.locator(".map-place .map-pin")).toHaveCount(10)
    await expect(page.locator(".map-place .map-face")).toHaveCount(0)
    await expect(page.locator("#map-current-level use")).toHaveAttribute("href", "#map-face-easy")
    await page.locator("#map-prev").click()
    await expect(page.locator("#map-current-level use")).toHaveAttribute("href", "#map-face-medium")
    await page.locator("#map-next").click()
    await expect(page.locator("#map-location-name")).toHaveText("Lago Ojo de Dragón")
    await page.screenshot({ path: info.outputPath(`atlas-${theme}.png`) })
    await expect(page.locator("#map-count")).toHaveText("3 / 10")
    await expect(page.locator("#map-cleared")).toBeVisible()
    await castle.click()
    await expect(page.locator("#map-location-picker")).toBeHidden()
    await expect(page.locator("#map-current-level use")).toHaveAttribute("href", "#map-face-hard")
    await expect(page.locator('[data-map-zone="digital-ocean"]')).toHaveAttribute("aria-pressed", "true")
    await page.screenshot({ path: info.outputPath(`castle-${theme}.png`) })
    await page.locator("#map-progress").click()
    await expect(page.locator(".map-place[data-star]")).toHaveCount(3)
    await expect(page.locator(".map-boss-star:visible")).toHaveCount(3)
    await expect(page.locator(".map-pin path:last-child:visible")).toHaveCount(7)
    await expect(castle).toHaveAttribute("data-preview", "")
    await page.screenshot({ path: info.outputPath(`progress-${theme}.png`) })
    await page.locator("#map-progress").click()
    await expect(page.locator(".map-boss-star:visible")).toHaveCount(0)
    await page.locator("#map-choose").click()
    await expect(page.locator("#map-picker-level")).toHaveText("Difícil")
    await expect(page.locator("#map-picker-level use")).toHaveAttribute("href", "#map-face-hard")
    await expect(page.locator("#map-picker-risk")).toBeVisible()
    await page.screenshot({ path: info.outputPath(`picker-${theme}.png`) })
    await page.locator('[data-map-location="dark-terminal"]').click()
    await expect(dialog).toBeVisible()
    await expect(dialog).toContainText("Pichimon")
    await expect(dialog).toContainText("pierda")
    await expect(dialog.locator('[value="cancel"]')).toBeFocused()
    await page.screenshot({ path: info.outputPath(`warning-${theme}.png`) })
    await page.keyboard.press("Escape")
    await expect(dialog).toBeHidden()
    await expect(page.locator('[data-map-zone="digital-ocean"]')).toHaveAttribute("aria-pressed", "true")
    await page.locator('[data-map-zone="wasteland"]').click()
    await page.locator("#map-choose").click()
    await page.setViewportSize({ width: 320, height: 568 })
    await expect(page.locator("#map-picker-cleared")).toBeVisible()
    const level = await page.locator("#map-picker-level").boundingBox()
    const risk = await page.locator("#map-picker-risk").boundingBox()
    if (!level || !risk) throw new Error("Missing difficulty or risk label")
    expect(risk.x).toBeGreaterThan(level.x + level.width)
    expect(risk.y + risk.height / 2).toBeCloseTo(level.y + level.height / 2, 0)
    await page.screenshot({ path: info.outputPath(`picker-cleared-${theme}.png`) })
    await page.locator('[data-map-location="wasteland"]').click()
    await expect(dialog).toContainText("jefes")
    await dialog.locator('[value="cancel"]').click()
    await page.locator("#map-regions-tab").click()
    await expect(page.locator('[data-region="vamdemon-castle"] .map-risk')).toBeVisible()
    await page.locator('[data-region="vamdemon-castle"]').scrollIntoViewIfNeeded()
    await page.screenshot({ path: info.outputPath(`regions-${theme}.png`) })
    await page.locator('[data-region="vamdemon-castle"]').click()
    await expect(page.locator(".map-region-info .map-risk")).toBeVisible()
    await expect(page.locator(".map-region-info use")).toHaveAttribute("href", "#map-face-hard")
    await page.screenshot({ path: info.outputPath(`region-${theme}.png`) })
    await page.locator("#world-travel").click()
    await expect(dialog).toBeVisible()
    await page.screenshot({ path: info.outputPath(`warning-small-${theme}.png`) })
    await dialog.locator('[value="cancel"]').click()
    await expect(dialog).toBeHidden()
    await page.locator("#world-travel").click()
    await expect(dialog).toBeVisible()
    await page.evaluate(() => window.dispatchEvent(new Event("digital-pet:save-updated")))
    await dialog.locator('[value="travel"]').click()
    await expect(page.locator("#world-map-view")).toBeHidden()
    await page.locator("#map-button").click()
    await page.locator("#map-atlas-tab").click()
    await expect(castle).toHaveAttribute("aria-pressed", "true")
    await castle.click()
    await page.locator('[data-map-location="dark-terminal"]').click()
    await expect(page.locator('[data-map-location="dark-terminal"]')).toHaveAttribute("aria-pressed", "true")
    await expect(dialog).toBeHidden()
    await setPrimary(page, "7-001", 10)
    await expect(page.locator("#map-count")).toHaveText("10 / 10")
    await page.locator("#map-progress").click()
    await expect(page.locator(".map-boss-star:visible")).toHaveCount(10)
    await page.screenshot({ path: info.outputPath(`complete-${theme}.png`) })
    await expect(page.locator(".map-place[data-risk]")).toHaveCount(0)
    await page.locator('[data-map-zone="wasteland"]').click()
    await page.locator("#map-choose").click()
    await page.locator('[data-map-location="wasteland"]').click()
    await expect(page.locator('[data-map-zone="wasteland"]')).toHaveAttribute("aria-pressed", "true")
    await expect(dialog).toBeHidden()
    await context.close()
  })
}
