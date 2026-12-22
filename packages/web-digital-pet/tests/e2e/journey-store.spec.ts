import { resolve } from "node:path"
import { expect, type Page, test } from "@playwright/test"
import { buildSync } from "esbuild"

declare const lake: typeof import("./helpers/journey.ts")

const load = async (page: Page) => {
  await page.goto("/__test")
  const bundle = buildSync({
    entryPoints: [resolve(import.meta.dirname, "helpers/journey.ts")],
    bundle: true,
    format: "iife",
    globalName: "lake",
    platform: "browser",
    write: false,
    target: "es2022",
  })
  const output = bundle.outputFiles[0]
  if (!output) throw new Error("Missing journey fixture")
  await page.addScriptTag({ content: output.text })
}

test("two tabs commit one route, resume confirmed shots and roll back failed settlement", async ({ page, context }) => {
  const other = await context.newPage()
  await Promise.all([load(page), load(other)])
  const starts = await Promise.all([page.evaluate(() => lake.start()), other.evaluate(() => lake.start())])
  expect(starts.sort()).toEqual([false, true])
  expect(await page.evaluate(() => lake.choose())).toBe(true)
  for (let i = 0; i < 4; i++) expect(await page.evaluate(() => lake.checkpoint())).toBe(true)
  const before = await page.evaluate(() => lake.inspect())
  expect(before.trip?.phase).toMatchObject({ kind: "battle", intro: true, completedShots: 3 })
  await load(page)
  expect(await page.evaluate(() => lake.inspect())).toEqual(before)
  for (let i = 0; i < 2; i++) expect(await page.evaluate(() => lake.checkpoint())).toBe(true)
  const last = await page.evaluate(() => lake.inspect())
  const key = last.trip
  if (!key) throw new Error("Missing active battle")
  expect(
    await page.evaluate(async (key) => {
      try {
        await lake.finish(key, true)
        return false
      } catch {
        return true
      }
    }, key),
  ).toBe(true)
  expect(await other.evaluate(() => lake.inspect())).toEqual(last)
  const finished = await Promise.all([
    page.evaluate((key) => lake.finish(key), key),
    other.evaluate((key) => lake.finish(key), key),
  ])
  expect(finished.sort()).toEqual([false, true])
  const settled = await page.evaluate(() => lake.inspect())
  expect(settled.trip?.history).toHaveLength(1)
  expect(settled.owner.events).toHaveLength(2)
  expect(settled.trip?.nodeId).toBe(settled.owner.currentNodeId)
  expect(settled.trip?.phase.kind).toBe("result")
  expect(settled.owner.adventureReadyAt).toBe(before.owner.adventureReadyAt)
})
