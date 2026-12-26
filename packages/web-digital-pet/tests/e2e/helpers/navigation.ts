import type { Page } from "@playwright/test"

const openMore = async (page: Page) => {
  if (!(await page.locator("#more-menu").isVisible())) await page.locator("#more-button").click()
}

export const openOptions = async (page: Page) => {
  await openMore(page)
  await page.locator("#options-button").click()
}

export const openHistory = async (page: Page) => {
  if (!(await page.locator("#dex-view").isVisible())) await page.locator('a[data-page="dex"]').click()
  await page.locator("#dex-history-tab").click()
}

export const waitForServiceWorker = (page: Page) =>
  page.evaluate(async () => {
    await navigator.serviceWorker.ready
    if (!navigator.serviceWorker.controller)
      await new Promise<void>((resolve) =>
        navigator.serviceWorker.addEventListener("controllerchange", () => resolve(), { once: true }),
      )
  })
