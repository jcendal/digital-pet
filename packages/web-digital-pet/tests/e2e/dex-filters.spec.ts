import { expect, test } from "@playwright/test"
import { openSavedGame } from "./helpers/saved-game.ts"

test.use({ locale: "es-ES" })

test("owned companions include past generations, filters survive refreshing, and long labels stay in their space", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 760 })
  const now = Date.now()
  const createdAt = new Date(now).toISOString()
  await openSavedGame(page, {
    current: {
      partnerId: "current",
      currentNodeId: "3-001",
      createdAt,
      lastTickAt: now,
      gauge: 0,
      isTerminal: false,
      events: [{ currentNodeId: "3-001", createdAt }],
      retiredPartners: [
        {
          partnerId: "previous",
          createdAt,
          retiredAt: createdAt,
          events: [
            { currentNodeId: "1-001", createdAt },
            { currentNodeId: "2-001", createdAt },
          ],
        },
      ],
    },
  })
  await page.locator('.web-nav a[data-page="dex"]').click()
  await page.locator("#dex-dex-tab").click()
  const dex = page.frameLocator('iframe[data-page="dex"]')
  await dex.locator('#entries [data-id="3-001"]').click()
  await expect(dex.locator(".combat-stats dt")).toHaveText(["FUERZA", "EVASIÓN"])
  await expect(dex.locator(".combat-stats dd")).toHaveText([/^\d+$/, /^\d+$/])
  await dex.locator('[data-action="back"]').click()
  await dex.locator('[data-action="filters"]').click()
  await expect(dex.locator('#discovery option[value="registered"]')).toHaveText("Solo los que has tenido")
  await dex.locator("#discovery").selectOption("registered")
  await expect(dex.locator(".entry")).toHaveCount(3)
  expect(
    await dex.locator(".entry").evaluateAll((nodes) => nodes.map((node) => (node as HTMLElement).dataset.id)),
  ).toEqual(["1-001", "2-001", "3-001"])
  await dex.locator("#stage").selectOption("3")
  await expect(dex.locator(".entry")).toHaveCount(1)
  await dex.locator("#search").fill("no matching companion")
  await expect(dex.locator("#no-results")).toBeVisible()
  await dex.locator("#search").fill("")
  await expect(dex.locator(".entry")).toHaveCount(1)
  for (const text of [
    dex.locator("#entries .entry-name").first(),
    page.locator("#dex-view .masthead h1").first(),
    page.locator("#dex-view .footer > span:first-child").first(),
  ]) {
    await text.evaluate((node) => {
      node.textContent = "Nombre de Digimon extremadamente largo para comprobar el espacio disponible"
    })
    await expect(text).toHaveCSS("text-overflow", "ellipsis")
    await expect(text).toHaveCSS("white-space", "nowrap")
    expect(await text.evaluate((node) => node.scrollWidth > node.clientWidth)).toBe(true)
  }
  expect(await dex.locator("body").evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true)
  await dex.locator("#refresh").click()
  await expect(dex.locator("#entries .entry-name")).toHaveText("Agumon")
  await expect(dex.locator("#discovery")).toHaveValue("registered")
  await expect(dex.locator("#stage")).toHaveValue("3")
  await expect(dex.locator(".entry")).toHaveCount(1)
})
