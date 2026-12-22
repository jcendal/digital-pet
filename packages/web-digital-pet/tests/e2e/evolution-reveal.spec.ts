import { expect, test } from "@playwright/test"

for (const [theme, reduced] of [
  ["color", false],
  ["lcd", false],
  ["color", true],
] as const) {
  test(`evolution hides the destination until reveal in ${theme} (reduced ${reduced})`, async ({ page }, testInfo) => {
    const errors: string[] = []
    page.on("pageerror", (e) => errors.push(e.message))
    await page.emulateMedia({ reducedMotion: reduced ? "reduce" : "no-preference" })
    await page.setViewportSize(theme === "lcd" ? { width: 320, height: 568 } : { width: 390, height: 844 })
    await page.addInitScript((t) => localStorage.setItem("digital-pet:theme", t), theme)
    await page.goto("/")
    const sidebar = page.frameLocator('iframe[data-page="sidebar"]')
    await expect(sidebar.locator("#pet-egg")).toBeEnabled()
    await page.evaluate(
      () =>
        new Promise<void>((resolve, reject) => {
          const request = indexedDB.open("web-digital-pet")
          request.onerror = () => reject(request.error)
          request.onsuccess = () => {
            const db = request.result,
              tx = db.transaction("pet", "readwrite"),
              store = tx.objectStore("pet")
            const read = store.get("current")
            read.onsuccess = () =>
              store.put({ ...read.result, xp: { ...read.result.xp, gauge: 99, lastTickAt: Date.now() } }, "current")
            tx.oncomplete = () => {
              db.close()
              resolve()
            }
            tx.onabort = () => reject(tx.error)
          }
        }),
    )
    await page.reload()
    await expect(sidebar.locator("#percent")).toHaveText("99%")
    const source = await sidebar.locator("#name").textContent()
    const trace = await sidebar.locator("#artwork").evaluateHandle((svg) => {
      const log: { tick: number; id: string; name: string | null | undefined; paths: number; target: boolean }[] = []
      let leaked = false
      window.addEventListener("message", ({ data }) => {
        if (data?.state?.phase === "evolving" && data.state.toNodeId) leaked = true
        if (data?.visual?.kind === "web-reveal")
          log.push({
            tick: data.visual.tick,
            id: data.visual.nodeId,
            name: document.getElementById("name")?.textContent,
            paths: svg.childElementCount,
            target: leaked,
          })
      })
      return log
    })
    await sidebar.locator("#pet-egg").click()
    await expect(sidebar.locator("#artwork[data-reveal]")).toBeVisible()
    if (!reduced) {
      await expect(sidebar.locator(".arena")).toHaveCSS("background-image", "none")
      await expect(sidebar.locator("#egg-pet-feedback")).toBeHidden()
      await page.screenshot({ path: testInfo.outputPath("charge.png") })
    }
    await expect(sidebar.locator("#name")).not.toHaveText(source ?? "")
    await page.screenshot({ path: testInfo.outputPath("result.png") })
    await expect(sidebar.locator("#artwork[data-reveal]")).toHaveCount(0)
    const log = await trace.jsonValue()
    expect(log.map((f) => f.tick)).toEqual(reduced ? [0, 36] : Array.from({ length: 60 }, (_, i) => i))
    for (const f of log) {
      expect(f.target).toBe(false)
      expect(f.paths).toBeGreaterThan(1)
      expect(f.id === "0-001").toBe(f.tick < 36)
      expect(f.name === source).toBe(f.tick < 36)
    }
    expect(errors).toEqual([])
  })
}
