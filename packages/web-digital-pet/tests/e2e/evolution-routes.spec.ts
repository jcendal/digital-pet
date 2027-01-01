import { expect, type Page, test } from "@playwright/test"
import { ROUTE_VERSION } from "../../src/domain/pet/evolution-routes.ts"
import { openSavedGame } from "./helpers/saved-game.ts"

test.use({ locale: "es-ES" })
const seed = async (
  page: Page,
  opts: { modern?: boolean; full?: boolean; legacy?: boolean; node?: string; originEggId?: string } = {},
) => {
  const { full, legacy, node = "4-046" } = opts
  const now = Date.now()
  const createdAt = new Date(now).toISOString()
  await openSavedGame(
    page,
    {
      current: {
        partnerId: "route-test",
        ...(opts.originEggId ? { originEggId: opts.originEggId, food: { kind: "available" } } : {}),
        currentNodeId: node,
        createdAt,
        events: ["5-073", "5-091", "5-139", node].map((currentNodeId) => ({ currentNodeId, createdAt })),
        rules: 2,
        revision: 0,
        teamRevision: 0,
        bossVictories: [],
        retiredPartners: [],
        socialCredits: [],
        worldVisit: { regionId: "gear-savannah", locationId: "gear-savannah" },
        xp: {
          lastTickAt: now,
          combatVictories: 11,
          gauge: opts.originEggId ? 217 : full ? 480 : 300,
          passiveUsed: 0,
          held: 0,
          excess: full ? 19 : 0,
          mastery: 0,
          ...(full ? { completion: { source: "adventure", trial: "none" } } : {}),
        },
        ...(!legacy
          ? {
              routes: {
                version: opts.modern ? ROUTE_VERSION : 1,
                wins: ["gear-savannah", "digital-ocean"],
                finales: ["digital-ocean"],
                care: opts.modern ? 1 : 8,
                ...(!opts.modern && node === "4-046" ? { target: "5-139" } : {}),
              },
            }
          : {}),
      },
    },
    "/dex?selected=" + node,
  )
  const frame = page.frameLocator('iframe[data-page="dex"]')
  await expect(frame.locator(".guide .identity")).toBeVisible()
  return frame
}
test("switch and stop tracking without losing the saved evidence, including after reload", async ({ page }) => {
  const d = await seed(page)
  await d.locator(".record").filter({ hasText: "Mammon" }).click()
  await d.locator('[data-action="follow"]').click()
  await expect(d.locator(".summary")).toHaveCount(2)
  await d.locator('[data-action="cancel"]').click()
  await d.locator('[data-action="follow"]').click()
  await d.locator('[data-action="change"]').click()
  await expect(d.locator(".tracked")).toContainText("Mammon")
  await page.reload()
  await expect(d.locator(".tracked")).toContainText("2 / 3")
  await d.locator(".tracked").click()
  await d.locator('[data-action="stop"]').click()
  await expect(d.locator(".tracked")).toHaveCount(0)
  await expect(d.locator(".record").filter({ hasText: "WereGarurumon" })).toContainText("1 / 2")
})
test("full XP alternatives are explicit, secret up to confirmation and carry surplus exactly once", async ({
  page,
}) => {
  const d = await seed(page, { full: true })
  await d.locator('[data-action="review"]').click()
  await d.locator(".record.unknown").first().click()
  await expect(d.locator(".summary").last().locator("[data-monster-id]")).toHaveCount(0)
  await d.locator('[data-action="cancel"]').click()
  await d.locator(".record").filter({ hasText: "MetalMamemon" }).click()
  await d.locator('[data-action="evolve"]').click()
  await expect(page).toHaveURL(/\/$/)
  const state = await page.evaluate(async () => {
    const req = indexedDB.open("web-digital-pet")
    const db = await new Promise<IDBDatabase>((resolve) => {
      req.onsuccess = () => resolve(req.result)
    })
    const q = db.transaction("pet").objectStore("pet").get("current")
    const value = await new Promise((resolve) => {
      q.onsuccess = () => resolve(q.result)
    })
    db.close()
    return value
  })
  expect(state).toMatchObject({
    currentNodeId: "5-091",
    revision: 1,
    xp: { gauge: 19 },
    routes: { care: 0, wins: [], finales: [] },
  })
})
test("legacy opt-in requires confirmation and leaves the gauge untouched", async ({ page }) => {
  const d = await seed(page, { legacy: true })
  await d.locator(".record").filter({ hasText: "WereGarurumon" }).click()
  await d.locator('[data-action="follow"]').click()
  await expect(d.locator(".guide")).toContainText("Mantienes tu XP")
  await d.locator('[data-action="change"]').click()
  await d.locator(".tracked").click()
  await expect(d.locator(".xpbox")).toContainText("300 / 480")
})
test("secret route fits short screens and team stars open the correct map preview", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  const d = await seed(page, { node: "3-001" })
  await expect(d.locator(".record:visible")).toHaveCount(4)
  await d.locator(".more-routes summary").click()
  await expect(d.locator(".record:visible")).toHaveCount(16)
  await expect(d.locator(".record.unknown [data-monster-id]")).toHaveCount(0)
  await d.locator(".record").filter({ hasText: "Valor" }).click()
  await expect(d.locator(".guide [data-monster-id]")).toHaveCount(0)
  await expect(d.locator(".guide")).not.toContainText("7-041")
  await expect(d.locator('[data-action="follow"]')).toBeInViewport({ ratio: 1 })
  expect(await d.locator(".content").evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1)
  await seed(page, { node: "4-047" })
  await d.locator(".record").filter({ hasText: "Estrella regional" }).click()
  await expect(d.locator("img.zone")).toHaveJSProperty("complete", true)
  expect(await d.locator("img.zone").evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0)
  await d.locator('[data-action="view"]').click()
  await expect(page.locator("[data-map-zone][data-preview]")).toHaveAttribute("data-region-id", "upside-down-pyramid")
  await expect(page.locator("[data-map-zone][aria-pressed=true]")).toHaveAttribute("data-region-id", "gear-savannah")
})

test("a legacy full bar can keep the original rules or opt into an available result", async ({ page }) => {
  const d = await seed(page, { full: true, legacy: true })
  await expect(d.locator(".guide")).toContainText("Tu XP está completa")
  await d.locator('[data-action="review"]').click()
  await expect(d.locator(".record")).toHaveCount(4)
  await d.locator(".record").filter({ hasText: "MetalMamemon" }).click()
  await d.locator('[data-action="cancel"]').click()
  await page.reload()
  await expect(d.locator(".guide")).toContainText("Tu XP está completa")
  await d.locator('[data-action="review"]').click()
  await d.locator(".record").filter({ hasText: "MetalMamemon" }).click()
  await d.locator('[data-action="evolve"]').click()
  await expect(page).toHaveURL(/\/$/)
})

test("replacing a save while a choice is open cannot change the replacement's goal", async ({ page }) => {
  const d = await seed(page)
  await d.locator(".record").filter({ hasText: "Mammon" }).click()
  await d.locator('[data-action="follow"]').click()
  await page.evaluate(async () => {
    const req = indexedDB.open("web-digital-pet")
    const db = await new Promise<IDBDatabase>((resolve) => {
      req.onsuccess = () => resolve(req.result)
    })
    const tx = db.transaction("pet", "readwrite")
    const store = tx.objectStore("pet")
    const read = store.get("online:context")
    read.onsuccess = () => store.put({ ...read.result, saveId: crypto.randomUUID() }, "online:context")
    await new Promise<void>((resolve) => {
      tx.oncomplete = () => resolve()
    })
    db.close()
  })
  await d.locator('[data-action="change"]').click()
  await expect(d.getByRole("alert")).toBeVisible()
  await expect(d.locator(".tracked")).toContainText("WereGarurumon")
})

test("the regional route remains concealed through selection and reload", async ({ page }) => {
  const d = await seed(page, { node: "2-024", originEggId: "savannah" })
  const regional = d.locator(".record").filter({ hasText: "Huevo regional" })
  await expect(regional).not.toContainText("Lopmon")
  await expect(regional.locator("[data-monster-id]")).toHaveCount(0)
  await expect(regional.locator(".regional-medal.unearned")).toHaveCount(1)
  await regional.click()
  await expect(d.locator(".classification")).toHaveCount(0)
  await expect(d.locator(".guide")).not.toContainText("Lopmon")
  await d.locator('[data-action="follow"]').click()
  await expect(d.locator(".tracked")).toContainText("Huevo regional")
  await page.reload()
  await expect(d.locator(".tracked")).toContainText("Huevo regional")
  await expect(d.locator(".tracked [data-monster-id]")).toHaveCount(0)
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/")
  const sidebar = page.frameLocator('iframe[data-page="sidebar"]')
  await sidebar.locator(".pet-food").click()
  const notice = sidebar.locator(".breeding-notice")
  await expect(notice).toContainText("Sabana", { timeout: 10000 })
  await expect(notice.locator("svg")).toHaveCSS("width", "16px")
  await expect(notice.locator("svg")).toHaveCSS("height", "18px")
  await expect(notice).toHaveCount(0)
  await page.locator("#more-button").click()
  await page.locator("#profile-button").click()
  await expect(page.locator("#regional-badges .earned")).toHaveText("Sabana")
  await expect(page.locator("#regional-badges .social-eyebrow")).toHaveText("1 / 9")
})

test("current Dex shows numeric care without listing regions and a named win in its own region", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  const d = await seed(page, { node: "3-001", modern: true })
  await expect(d.locator(".attribute")).toHaveText("Vacuna")
  await expect(d.locator(".species")).toHaveText("Reptil")
  await expect(d.locator(".attribute-icon")).toHaveCSS("width", "12px")
  await expect(d.locator(".attribute-icon")).toHaveCSS("height", "12px")
  await expect(d.locator(".record")).toHaveCount(4)
  await d.locator(".record").filter({ hasText: "Cuidados" }).click()
  await expect(d.locator(".guide")).toContainText("1 / 4")
  await expect(d.locator(".guide")).toContainText("Alimenta")
  await d.locator('[data-action="follow"]').click()
  await expect(d.locator(".tracked")).toContainText("Cuidados")
  await seed(page, { node: "3-042", modern: true })
  await d
    .locator(".record")
    .filter({ hasText: /Sabana/i })
    .click()
  await expect(d.locator("img.zone")).toBeVisible()
  await expect(d.locator(".guide")).toContainText("1 / 1")
})

test("a former terminal can follow the concealed Pyramid badge route and find Jesmon GX in the region", async ({
  page,
}) => {
  const d = await seed(page, { node: "6-079", legacy: true })
  await d.locator(".record").filter({ hasText: "Insignia de perfil" }).click()
  await expect(d.locator(".tile.objective")).toContainText("Pirámide invertida")
  await expect(d.locator(".guide")).not.toContainText("Lucemon X")
  await d.locator('[data-action="follow"]').click()
  await d.locator('[data-action="change"]').click()
  await expect(d.locator(".tracked")).toContainText("Insignia")
  await page.reload()
  await expect(d.locator(".tracked")).toContainText("Insignia")
  await page.locator("#map-button").click()
  await page.locator("#map-regions-tab").click()
  await page.locator('[data-region="upside-down-pyramid"]').click()
  await expect(page.locator(".world-bosses .resident-row strong")).toHaveText(["Jesmon GX", "Ogudomon X"])
  await expect(page.locator('.world-inhabitants [data-monster-id="7-043"]')).toHaveCount(1)
})

test("a missing profile badge stays secret and links to Profile after tracking", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  const d = await seed(page, { node: "3-033", modern: true })
  await d.locator(".record").filter({ hasText: "Insignia de perfil" }).click()
  await expect(d.locator(".tile.objective")).toContainText("Máquina")
  await expect(d.locator(".guide")).not.toContainText("Tankmon")
  await expect(d.locator(".guide")).toContainText("Otro compañero")
  await d.locator('[data-action="follow"]').click()
  await expect(d.locator(".tracked")).toContainText("Insignia")
  await page.reload()
  await expect(d.locator(".tracked")).toContainText("Insignia")
  await d.locator(".tracked").click()
  await d.locator('[data-action="profile"]').click()
  await expect(page.locator("#regional-badges")).toBeVisible()
})

const pendingRoute = async (page: Page, full = false, care = 0) => {
  const now = Date.now(),
    createdAt = new Date(now).toISOString()
  await page.addInitScript(() => {
    Math.random = () => 0.75
  })
  await page.setViewportSize({ width: 320, height: 640 })
  await openSavedGame(page, {
    current: {
      partnerId: "tracked",
      currentNodeId: "3-001",
      createdAt,
      events: [{ createdAt, currentNodeId: "3-001" }],
      rules: 2,
      revision: 0,
      teamRevision: 0,
      bossVictories: [],
      retiredPartners: [],
      socialCredits: [],
      worldVisit: { regionId: "digital-ocean", locationId: "digital-ocean" },
      xp: {
        lastTickAt: now,
        combatVictories: 0,
        gauge: full ? 360 : 359,
        ...(full ? { completion: { source: "adventure", trial: "none" } } : {}),
        passiveUsed: 0,
        held: 0,
        excess: 0,
        mastery: 0,
      },
      routes: { version: 4, wins: [], finales: [], care, target: "4-135" },
    },
  })
  return page.frameLocator('iframe[data-page="sidebar"]')
}

test("a completed objective keeps the same framed route card until XP fills", async ({ page }) => {
  const pet = await pendingRoute(page, false, 4)
  const shortcut = pet.locator("#evolution-guide")
  await expect(shortcut.locator("small")).toHaveText(/^Ruta [0-9]{2}$/)
  await expect(shortcut.locator("b")).toHaveText("Requisitos cumplidos")
  await expect(shortcut).toHaveCSS("border-top-width", "2px")
  await expect(pet.locator(".evolution-choice")).toHaveCount(0)
  const gauge = await pet.locator("#gauge").boundingBox()
  const meter = await pet.locator("#meter").boundingBox()
  const percent = await pet.locator("#percent").boundingBox()
  const link = await shortcut.boundingBox()
  if (!link || !gauge || !meter || !percent) throw new Error("Missing progress")
  expect(gauge.x).toBe(meter.x)
  expect(percent.x + percent.width).toBe(meter.x + meter.width)
  expect(link.y).toBeGreaterThanOrEqual(meter.y + meter.height)
  expect(link.height).toBe(54)
  await expect(shortcut.locator(".flag")).toBeVisible()
  await expect(shortcut.locator(".check")).toBeVisible()
  await expect(shortcut.locator(".next")).toHaveCount(0)
  await shortcut.click()
  await expect(page).toHaveURL(/dex\?selected=3-001/)
})

test("a companion can keep a route at home without opening the guide", async ({ page }) => {
  const pet = await pendingRoute(page, true)
  const panel = pet.locator("#content .evolution-choice")
  await expect(panel).toContainText("Cuidados")
  await expect(panel.locator(".evo-heading .flag")).toBeVisible()
  await expect(pet.locator("#evolution-guide")).toBeHidden()
  await panel.locator("[data-route-action=evolve]").click()
  await panel.locator("[data-route-action=back]").click()
  await panel.locator("[data-route-action=maintain]").click()
  await panel.locator("[data-route-action=retryRoute]").click()
  await expect(panel).toHaveCount(0)
  await expect(pet.locator("#evolution-guide")).toContainText("Cuidados")
  await expect(pet.locator("#evolution-guide .next")).toBeVisible()
  await expect(pet.locator("#evolution-guide .check")).toHaveCount(0)
  await page.reload()
  await expect(pet.locator("#gauge")).toContainText("180 / 360")
  await expect(page).toHaveURL(/\/$/)
})

for (const branch of ["retryRoute", "drawRoute"]) {
  test("full XP stays on the adventure map through " + branch, async ({ page }) => {
    const pet = await pendingRoute(page)
    await pet.locator("#adventure-toggle").click()
    for (const action of ["start", "choose-0", "skip"])
      await pet.locator('[data-route-action="' + action + '"]').click({ timeout: 6500 })
    const pick = (name: string) => pet.locator('[data-route-action="' + name + '"]')
    await expect(pick("maintain")).toContainText("180 XP")
    await expect(page).toHaveURL(/\/$/)
    const map = pet.locator(".route-track")
    // The landing animation overlays a temporary copy of the previous enemy.
    const rows = map.locator(".route-row:not(:has([data-here]))")
    const path = await rows.allTextContents()
    expect(path.length).toBeGreaterThan(1)
    await expect(map.locator("button")).toHaveCount(0)
    await pick("maintain").click()
    await expect(pet.locator(".evo-values")).toContainText("187 XP")
    await pick("back").click()
    await page.reload()
    await expect(pet.locator(".route-status")).toContainText("360 / 360")
    await pick(branch === "retryRoute" ? "maintain" : "evolve").click()
    await pick(branch).click()
    if (branch === "drawRoute") {
      await expect(pet.locator(".route-panel")).toHaveCount(0)
      // A visible WebKit document may have no focus after a reload until the next tap.
      await page.addInitScript(() => Object.defineProperty(document, "hasFocus", { value: () => false }))
      await page.reload()
    }
    await expect(pet.locator('.route-panel[data-phase="choice"] .route-status')).toContainText(
      branch === "retryRoute" ? "187 / 360" : "7 / 480",
      { timeout: 16000 },
    )
    await expect(pet.locator(".route-count")).toHaveText("1 / 9")
    await expect(rows).toHaveText(path)
    await expect(page).toHaveURL(/\/$/)
  })
}
