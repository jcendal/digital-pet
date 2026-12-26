import { expect, type Page, test } from "@playwright/test"
import { openHistory, openOptions } from "./helpers/navigation.ts"
import { linkSocialPeers } from "./helpers/social-peers.ts"
import { themeContextOptions } from "./helpers/theme.ts"

test("two isolated browser saves decline, accept, agree on a winner and persist only one reward", async ({
  browser,
}) => {
  test.setTimeout(90_000)
  const contexts = await Promise.all([browser.newContext(themeContextOptions), browser.newContext(themeContextOptions)])
  const pages = await Promise.all(contexts.map((context) => context.newPage()))
  const [alice, bob] = pages
  if (!alice || !bob) throw new Error("Missing test pages")
  const errors: string[] = []
  await linkSocialPeers(pages)
  try {
    for (const page of pages) {
      await page.setViewportSize({ width: 320, height: 760 })
      page.on("pageerror", (error) => errors.push(error.message))
    }
    await Promise.all(pages.map((page) => page.goto("http://127.0.0.1:4177")))
    await expect(alice.locator("#battle-own-code")).toHaveText(/^\d{6}$/)
    await alice.evaluate(() => {
      window.dispatchEvent(new PageTransitionEvent("pagehide", { persisted: true }))
      window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }))
    })
    await expect(alice.locator("#battle-request")).toBeEnabled()
    for (const [page, nodeId, partnerId] of [
      [alice, "3-001", "alice"],
      [bob, "4-001", "bob"],
    ] as const) {
      await expect(page.locator("#battle-own-code")).toHaveText(/^\d{6}$/)
      await page.evaluate(
        async ({ nodeId, partnerId }) => {
          const now = Date.now()
          const createdAt = new Date(now).toISOString()
          await new Promise<void>((resolve, reject) => {
            const open = indexedDB.open("web-digital-pet")
            open.onsuccess = () => {
              const database = open.result
              const transaction = database.transaction("pet", "readwrite")
              transaction.objectStore("pet").put(
                {
                  partnerId,
                  currentNodeId: nodeId,
                  createdAt,
                  lastTickAt: now,
                  gauge: 0,
                  isTerminal: false,
                  events: [{ currentNodeId: nodeId, createdAt }],
                },
                "current",
              )
              transaction.oncomplete = () => {
                database.close()
                resolve()
              }
              transaction.onerror = () => reject(transaction.error)
            }
            open.onerror = () => reject(open.error)
          })
        },
        { nodeId, partnerId },
      )
      if (page === alice) await page.locator('a[data-page="dex"]').click()
      await page.locator("#battle-button").click()
      await page.locator("#social-code-battle summary").click()
    }
    const code = await bob.locator("#battle-own-code").textContent()
    if (!code) throw new Error("No battle code")
    await alice.locator("#battle-target").fill(code)
    await alice.locator("#battle-request").click()
    await expect(bob.locator("#battle-incoming")).toBeVisible()
    await bob.locator("#battle-decline").click()
    await expect(alice.locator("#battle-status")).toContainText(/cancelled|disconnected/)
    await expect(bob.locator("#battle-dialog")).toBeHidden()
    await openOptions(bob)
    await expect(bob.locator("#options-dialog")).toBeVisible()
    await alice.locator("#battle-request").click()
    await expect(bob.locator("#battle-incoming")).toBeVisible()
    await bob.locator("#battle-accept").click()
    await expect(alice.locator("#battle-status")).toContainText(/Battle started|wins|Draw/)
    await expect(bob.locator("#battle-status")).toContainText(/Battle started|wins|Draw/)
    for (const page of pages) {
      await expect(page.locator("#battle-dialog")).not.toBeVisible()
      await expect(page.locator("dialog[open]")).toHaveCount(0)
      await expect(page.locator('iframe[data-page="sidebar"]')).toHaveClass(/active/)
      const pet = page.frameLocator('iframe[data-page="sidebar"]')
      await expect(pet.locator("#phase")).toHaveText("BATTLE")
      await expect(
        pet.locator(process.env.PLAYWRIGHT_THEME === "color" ? '#artwork path[fill^="#"]' : "#artwork rect").first(),
      ).toBeVisible()
      await expect(pet.locator(".duel-lineup")).toBeVisible()
      const music = page.locator("#background-music")
      await expect(music).toHaveAttribute("src", /brave-heart.*\.mp3$/)
      await expect.poll(() => music.evaluate((audio: HTMLAudioElement) => audio.currentTime)).toBeGreaterThan(0.2)
      await expect(music).toHaveJSProperty("error", null)
      await expect(pet.locator("#name")).toHaveText(page === alice ? "Agumon" : "Agnimon")
      await expect(pet.locator("#stage")).toHaveText(page === alice ? "Agunimon" : "Agumon")
      await expect(page.locator("#battle-artwork")).toHaveCount(0)
    }
    const readSave = (page: Page) =>
      page.evaluate(
        () =>
          new Promise<{
            gauge: number
            receipt: { won: boolean }
            battleId: string
          }>((resolve, reject) => {
            const open = indexedDB.open("web-digital-pet")
            open.onsuccess = () => {
              const database = open.result
              const transaction = database.transaction("pet")
              const store = transaction.objectStore("pet")
              const keys = store.getAllKeys()
              const state = store.get("current")
              const values = store.getAll()
              transaction.oncomplete = () => {
                database.close()
                const index = keys.result.findIndex((key) => String(key).startsWith("battle:"))
                resolve({
                  gauge: state.result.xp.gauge,
                  receipt: { won: values.result[index].won },
                  battleId: String(keys.result[index]).slice(7),
                })
              }
              transaction.onerror = () => reject(transaction.error)
            }
            open.onerror = () => reject(open.error)
          }),
      )
    const pendingFor = (page: Page) =>
      page.evaluate(async () => {
        const url = "/src/client/persistence/pet-store.ts"
        return (await import(url)).readPendingBattle()
      })

    const pet = (page: Page) => page.frameLocator('iframe[data-page="sidebar"]')
    const command = (page: Page, order: string) => pet(page).locator('[data-route-action="' + order + '"]')
    await expect(command(alice, "skip")).toHaveCount(0)
    await command(alice, "guard").click()
    await expect(command(alice, "attack")).toBeDisabled()
    await expect(pet(alice).locator(".duel-turn")).toContainText("Waiting")
    await expect(command(bob, "attack")).toBeEnabled()
    await expect(command(alice, "exit")).toBeVisible()
    expect(await pendingFor(alice)).toBeUndefined()
    await command(bob, "guard").click()
    await command(alice, "guard").click()
    await command(bob, "attack").click()
    await expect(command(alice, "heavy")).toBeEnabled()
    await expect(command(alice, "guard")).toBeDisabled()
    await expect(pet(alice).locator(".duel-lineup > div:first-child .spent")).toHaveCount(2)
    await expect(pet(bob).locator(".duel-lineup > div:last-child .spent")).toHaveCount(2)
    await command(alice, "heavy").click()
    await command(bob, "guard").click()
    await Promise.all(pages.map((page) => command(page, "auto").click()))
    await Promise.all(
      pages.map(async (page) => {
        await expect
          .poll(async () => (await pendingFor(page))?.completedShots ?? 0, { timeout: 60000 })
          .toBeGreaterThan(0)
        await openHistory(page)
      }),
    )
    const first = await Promise.all(pages.map(readSave))
    expect(first[0]?.battleId).toBe(first[1]?.battleId)
    expect(first.filter((save) => save.receipt.won).length).toBeLessThanOrEqual(1)
    expect(first[0]?.gauge).toBe(0)
    expect(first[1]?.gauge).toBe(0)
    for (const page of pages)
      await expect(page.frameLocator('iframe[data-page="sidebar"]').locator("#percent")).toHaveText("0%")
    // Retry the persisted receipt concurrently through the actual browser storage adapter.
    for (const page of pages) {
      await page.evaluate(async () => {
        const url = "/src/client/persistence/pet-store.ts"
        const store = await import(url)
        const state = await store.peekLocalState()
        const pending = await store.readPendingBattle()
        await Promise.all([store.settleBattle(pending, state), store.settleBattle(pending, state)])
      })
    }
    expect(await Promise.all(pages.map(readSave))).toEqual(first)
    const paused = await Promise.all(pages.map(pendingFor))
    expect(paused[0]?.transcript).toEqual(paused[1]?.transcript)
    expect(paused[0]?.seed).toBe(paused[1]?.seed)
    expect(paused[0]?.plan).toEqual(paused[1]?.plan)
    await Promise.all(pages.map((page) => page.reload()))
    for (const page of pages) {
      await expect(page.locator("#battle-dialog")).not.toBeVisible()
      await expect(page.locator('iframe[data-page="sidebar"]')).toHaveClass(/active/)
      await expect(page.frameLocator('iframe[data-page="sidebar"]').locator("#phase")).toHaveText("BATTLE")
    }
    for (const [index, page] of pages.entries()) {
      const recovered = await pendingFor(page)
      expect(recovered?.seed).toBe(paused[index]?.seed)
      expect(recovered?.plan).toEqual(paused[index]?.plan)
      expect(recovered?.completedShots).toBeGreaterThanOrEqual(paused[index]?.completedShots ?? 0)
    }
    expect(await Promise.all(pages.map(readSave))).toEqual(first)
    // The agreed animation finishes with network access disabled, without another prize.
    await Promise.all(contexts.map((context) => context.setOffline(true)))
    for (const page of pages)
      await expect(page.locator("#battle-status")).toContainText(/wins|Draw/, { timeout: 60_000 })
    for (const page of pages) expect(await pendingFor(page)).toBeUndefined()
    for (const page of pages) {
      await expect(page.locator("#battle-dialog")).not.toBeVisible()
      await expect(page.frameLocator('iframe[data-page="sidebar"]').locator("#phase")).toHaveText("ACTIVE")
      await expect(page.frameLocator('iframe[data-page="sidebar"]').locator("#battle-scores")).toBeHidden()
    }
    const finished = await Promise.all(pages.map(readSave))
    for (const [index, pet] of finished.entries()) {
      expect(pet?.gauge).toBeLessThanOrEqual(10)
      if (first[index]?.receipt.won) expect(pet?.gauge).toBeGreaterThan(0)
      else expect(pet?.gauge).toBe(0)
    }
    for (const [index, page] of pages.entries()) {
      await page.evaluate(async (battleId) => {
        const url = "/src/client/persistence/pet-store.ts"
        const store = await import(url)
        await Promise.all([store.finishPendingBattle(battleId), store.finishPendingBattle(battleId)])
      }, first[index]?.battleId)
    }
    expect(await Promise.all(pages.map(readSave))).toEqual(finished)
    expect(errors).toEqual([])
  } finally {
    await Promise.all(contexts.map((context) => context.close()))
  }
})
