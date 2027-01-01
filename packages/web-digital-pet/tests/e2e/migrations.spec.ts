import { expect, type Page, test } from "@playwright/test"
import { DATABASE_VERSION } from "../../src/client/persistence/migrations/index.ts"

type Fixture = "futureTrip" | "undoTrip" | "collision" | "future" | "reserve" | "negative" | "missing" | "undo" | "half"
const seed = async (page: Page, version: number, fixture?: Fixture, dev = false) => {
  if (dev) {
    await page.route("**/__migration", (route) => route.fulfill({ contentType: "text/html", body: "<p>Storage</p>" }))
    await page.goto("http://127.0.0.1:4177/__migration")
  } else await page.goto("/__test")
  await page.evaluate(
    ({ version, fixture }) =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open("web-digital-pet", version)
        open.onupgradeneeded = () => {
          const store = open.result.createObjectStore("pet")
          const now = Date.now(),
            createdAt = new Date(now).toISOString()
          const current = {
            partnerId: "legacy",
            currentNodeId: "3-001",
            createdAt,
            lastTickAt: now,
            gauge: fixture === "half" ? 20_000_000 : 17,
            isTerminal: false,
            events: [{ createdAt, currentNodeId: "3-001" }],
          }
          const reserve = { ...current, partnerId: "reserve", pausedAt: now, adventureReadyAt: 42 }
          const owner = { ...current, reserve }
          const previous = { ...current, partnerId: "old" }
          const future = { rules: 3, unknownProgress: 42 }
          if (fixture === "future") Object.assign(owner, future)
          if (fixture === "reserve") Object.assign(reserve, future)
          if (fixture === "undo") Object.assign(previous, future)
          if (fixture === "negative") owner.gauge = -6_000_000
          if (fixture === "missing") Reflect.deleteProperty(owner, "gauge")
          if (fixture === "futureTrip" || fixture === "undoTrip") {
            const undo = fixture === "undoTrip"
            store.put(
              { partnerId: undo ? "old" : "legacy", state: { rules: 3, unknownTrip: 42 } },
              undo ? "previous-adventure" : "adventure",
            )
          }
          store.put(owner, "current")
          store.put(previous, "previous-save")
          store.put(now + 600000, "adventure-ready-at")
          store.put("sentinel", "device-code")
          if (fixture === "collision") store.put("original", "migration:before-v3")
        }
        open.onsuccess = () => {
          open.result.close()
          resolve()
        }
        open.onerror = () => reject(open.error)
      }),
    { version, fixture },
  )
}

const inspect = (page: Page) =>
  page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("web-digital-pet")
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
    const store = db.transaction("pet").objectStore("pet")
    const [active, previous, legacy, snapshot, device, beforeV4, adventure, previousAdventure] = await Promise.all(
      [
        "current",
        "previous-save",
        "adventure-ready-at",
        "migration:before-v3",
        "device-code",
        "migration:before-v4",
        "adventure",
        "previous-adventure",
      ].map(
        (key) =>
          new Promise<unknown>((resolve, reject) => {
            const r = store.get(key)
            r.onsuccess = () => resolve(r.result)
            r.onerror = () => reject(r.error)
          }),
      ),
    )
    db.close()
    return { version: db.version, active, previous, legacy, snapshot, device, beforeV4, adventure, previousAdventure }
  })

for (const version of [1, 2])
  test(`automatic upgrade from database v${version} preserves both saves and runs once`, async ({ page }) => {
    await seed(page, version)
    const before = await inspect(page)
    await page.goto("/")
    await expect(page.frameLocator('iframe[data-page="sidebar"]').locator("#name")).not.toBeEmpty()
    const after = await inspect(page)
    expect(after).toMatchObject({
      version: DATABASE_VERSION,
      active: {
        partnerId: "legacy",
        rules: 2,
        xp: { gauge: 0 },
        adventureReadyAt: before.legacy,
        reserve: { partner: { partnerId: "reserve", adventureReadyAt: 42 } },
      },
      previous: { partnerId: "old", adventureReadyAt: 0 },
      device: "sentinel",
    })
    expect(after.snapshot).toEqual({ current: before.active, previous: before.previous, legacy: before.legacy })
    expect(after.legacy).toBeUndefined()
    await page.reload()
    await expect(page.frameLocator('iframe[data-page="sidebar"]').locator("#name")).not.toBeEmpty()
    expect((await inspect(page)).snapshot).toEqual(after.snapshot)
    expect(
      await page.evaluate(
        () =>
          new Promise<string>((resolve) => {
            const old = indexedDB.open("web-digital-pet", 2)
            old.onerror = () => resolve(old.error?.name ?? "")
            old.onsuccess = () => {
              old.result.close()
              resolve("stale writer")
            }
          }),
      ),
    ).toBe("VersionError")
  })

test("a v3 player keeps the previous save and a single pre-conversion snapshot", async ({ page }) => {
  await seed(page, 3)
  const before = await inspect(page)
  await page.goto("/")
  const name = page.frameLocator('iframe[data-page="sidebar"]').locator("#name")
  await expect(name).toHaveText("Agumon")
  const after = await inspect(page)
  expect(after).toMatchObject({
    version: DATABASE_VERSION,
    active: {
      partnerId: "legacy",
      rules: 2,
      adventureReadyAt: before.legacy,
      reserve: { partner: { partnerId: "reserve" } },
    },
    previous: before.previous,
    beforeV4: { owner: { partnerId: "legacy", gauge: 17 }, previous: before.previous },
  })
  await page.reload()
  await expect(name).toHaveText("Agumon")
  expect((await inspect(page)).beforeV4).toEqual(after.beforeV4)
})

for (const version of [2, 99])
  test(`keeps all records after ${version === 2 ? "an aborted migration" : "a future version"}`, async ({ page }) => {
    await seed(page, version, "collision")
    const before = await inspect(page)
    await page.goto("/")
    await expect(page.frameLocator('iframe[data-page="sidebar"]').locator("#empty")).toContainText(
      version === 2 ? "Could not open" : "newer game version",
    )
    expect(await inspect(page)).toEqual(before)
  })

test("prepared exchanges keep their original payload until the owner unlocks", async ({ page }) => {
  await seed(page, 2)
  const before = await inspect(page)
  const setLock = (locked: boolean) =>
    page.evaluate(
      (locked) =>
        new Promise<void>((resolve, reject) => {
          const open = indexedDB.open("web-digital-pet")
          open.onerror = () => reject(open.error)
          open.onsuccess = () => {
            const db = open.result,
              tx = db.transaction("pet", "readwrite"),
              store = tx.objectStore("pet")
            if (locked) store.put("pending", "social:trade-lock")
            else store.delete("social:trade-lock")
            tx.oncomplete = () => {
              db.close()
              resolve()
            }
            tx.onabort = () => reject(tx.error)
          }
        }),
      locked,
    )
  await setLock(true)
  await page.goto("/")
  const ready = page.frameLocator('iframe[data-page="sidebar"]').locator("#name")
  await expect(ready).not.toBeEmpty()
  const pending = await inspect(page)
  expect(pending.active).toEqual(before.active)
  expect(pending.legacy).toEqual(before.legacy)
  await setLock(false)
  await page.reload()
  await expect(ready).not.toBeEmpty()
  const after = await inspect(page)
  expect(after.active).toMatchObject({ partnerId: "legacy", adventureReadyAt: before.legacy })
  expect(after.legacy).toBeUndefined()
  expect(after.snapshot).toEqual(pending.snapshot)
})

for (const [version, fixture] of [
  [2, "future"],
  [3, "undo"],
  [4, "reserve"],
  [4, "future"],
  [4, "futureTrip"],
  [4, "negative"],
  [4, "missing"],
  [5, "undo"],
  [5, "undoTrip"],
  [5, "futureTrip"],
] as const)
  test(`v${version} preserves every slot on invalid progress (${fixture})`, async ({ page }) => {
    await seed(page, version, fixture)
    const before = await inspect(page)
    await page.goto("/")
    await expect(page.frameLocator('iframe[data-page="sidebar"]').locator("#empty")).toContainText(
      fixture === "negative" || fixture === "missing" ? "invalid progress" : "newer game version",
    )
    expect(await inspect(page)).toEqual(before)
  })

for (const fixture of ["undo", "undoTrip"] as const)
  test(`undo rejects future data before rotating the save identity (${fixture})`, async ({ page }) => {
    await seed(page, DATABASE_VERSION, fixture, true)
    const before = await inspect(page)
    const result = await page.evaluate(async () => {
      const pet = "/src/client/persistence/pet-store.ts"
      const online = "/src/client/persistence/online-store.ts"
      const { readOnlineContext } = await import(online)
      const original = await readOnlineContext()
      const rejected = await (await import(pet)).restorePreviousSave().then(
        () => false,
        () => true,
      )
      return { rejected, same: (await readOnlineContext()).saveId === original.saveId }
    })
    expect(result).toEqual({ rejected: true, same: true })
    expect(await inspect(page)).toEqual(before)
  })

test("a failed conversion rolls back the snapshot and clock, retries once and preserves both XP fractions", async ({
  page,
}) => {
  await seed(page, DATABASE_VERSION, "half", true)
  const before = await inspect(page)
  const failures = await page.evaluate(async () => {
    const pet = "/src/client/persistence/pet-store.ts"
    const { readLocalState } = await import(pet)
    const put = IDBObjectStore.prototype.put
    const failed = []
    try {
      for (const mode of ["quota", "mismatch"]) {
        IDBObjectStore.prototype.put = function (value, key) {
          if (key === "current" && value.rules === 2) {
            if (mode === "quota") throw new DOMException("Test", "QuotaExceededError")
            return put.call(this, { ...value, xp: { ...value.xp, gauge: 1 } }, key)
          }
          return put.call(this, value, key)
        }
        failed.push(
          await readLocalState().then(
            () => false,
            () => true,
          ),
        )
      }
    } finally {
      IDBObjectStore.prototype.put = put
    }
    return failed
  })
  expect(failures).toEqual([true, true])
  expect(await inspect(page)).toEqual(before)
  const retry = () =>
    page.evaluate(async () => {
      const pet = "/src/client/persistence/pet-store.ts"
      await (await import(pet)).readLocalState()
    })
  await retry()
  const after = await inspect(page)
  expect(after.active).toMatchObject({ rules: 2, xp: { gauge: 180 }, reserve: { partner: { xp: { gauge: 180 } } } })
  expect(after.beforeV4).toMatchObject({ owner: before.active, previous: before.previous, legacy: before.legacy })
  expect(after.legacy).toBeUndefined()
  await retry()
  expect(await inspect(page)).toEqual(after)
})

test("two tabs upgrading from v2 retain one original and one converted team", async ({ page, context }) => {
  await seed(page, 2, "half")
  const before = await inspect(page)
  const other = await context.newPage()
  await Promise.all(
    [page, other].map(async (tab) => {
      await tab.goto("/")
      await expect(tab.frameLocator('iframe[data-page="sidebar"]').locator("#name")).toHaveText("Agumon")
    }),
  )
  const after = await inspect(page)
  expect(after.snapshot).toMatchObject({ current: before.active, previous: before.previous, legacy: before.legacy })
  expect(after.beforeV4).toMatchObject({ owner: { gauge: 20_000_000 } })
  expect(after.active).toMatchObject({ rules: 2, xp: { gauge: 180 }, reserve: { partner: { xp: { gauge: 180 } } } })
})

test("every supported legacy file upgrades once on export and undo keeps the original timer", async ({ page }) => {
  await seed(page, DATABASE_VERSION, "half", true)
  const before = await inspect(page)
  const results = await page.evaluate(async () => {
    const url = "/src/client/persistence/pet-store.ts"
    const store = await import(url)
    const now = Date.now(),
      createdAt = new Date(now).toISOString()
    const base = {
      partnerId: "from-file",
      createdAt,
      currentNodeId: "3-001",
      lastTickAt: now,
      gauge: 20_000_000,
      isTerminal: false,
      events: [{ createdAt, currentNodeId: "3-001" }],
    }
    const results = []
    for (const version of [1, 2, 3, 4]) {
      const reserve = { ...base, partnerId: "from-file-reserve", pausedAt: now }
      const original = { version, state: version === 1 ? base : { ...base, reserve } }
      await store.replaceLocalState(original)
      const exported = await store.exportSave()
      const again = await store.exportSave()
      const undone = await store.restorePreviousSave()
      const restored = await store.exportSave()
      results.push({
        version: exported.version,
        principal: exported.state.xp.gauge,
        reserve: exported.state.reserve?.partner.xp.gauge ?? null,
        stable: JSON.stringify(again) === JSON.stringify(exported),
        undone,
        restored: restored.state.partnerId,
        timer: restored.state.adventureReadyAt,
      })
    }
    return results
  })
  for (const [index, result] of results.entries())
    expect(result).toEqual({
      version: 5,
      principal: 180,
      reserve: index ? 180 : null,
      stable: true,
      undone: true,
      restored: "legacy",
      timer: before.legacy,
    })
})

test("v4 active and rollback encounters retain their exact plans and checkpoints", async ({ page }) => {
  await seed(page, 4, undefined, true)
  const plan = {
    outcome: "player",
    shots: Array.from({ length: 5 }, (_, i) => ({ shooter: i % 2 ? "opponent" : "player", hit: true })),
  }
  const state = { rules: 2, phase: { kind: "battle", completedShots: 2, intro: true, plan } }
  await page.evaluate(async (state) => {
    const db = await new Promise<IDBDatabase>((resolve) => {
      const open = indexedDB.open("web-digital-pet")
      open.onsuccess = () => resolve(open.result)
    })
    const tx = db.transaction("pet", "readwrite")
    for (const key of ["adventure", "previous-adventure"])
      tx.objectStore("pet").put({ partnerId: "legacy", state }, key)
    await new Promise<void>((resolve) => {
      tx.oncomplete = () => resolve()
    })
    db.close()
    const module = "/src/client/persistence/database.ts"
    const upgraded = await (await import(module)).openDatabase()
    upgraded.close()
  }, state)
  const after = await inspect(page)
  expect(after.version).toBe(DATABASE_VERSION)
  for (const trip of [after.adventure, after.previousAdventure])
    expect(trip).toEqual({ partnerId: "legacy", state: { ...state, combat: 1 } })
})

const upgradeWithSlots = async (page: Page, keys: string[], saved: unknown) =>
  page.evaluate(
    async ({ keys, stored }) => {
      const db = await new Promise<IDBDatabase>((resolve) => {
        const req = indexedDB.open("web-digital-pet")
        req.onsuccess = () => resolve(req.result)
      })
      const tx = db.transaction("pet", "readwrite")
      for (const key of keys) tx.objectStore("pet").put(stored, key)
      await new Promise<void>((resolve) => {
        tx.oncomplete = () => resolve()
      })
      db.close()
      const module = "/src/client/persistence/database.ts"
      const upgraded = await (await import(module)).openDatabase()
      upgraded.close()
    },
    { keys, stored: saved },
  )

for (const previousVersion of [5, 6, 7, 8, 9, 10, 11, 12, 13])
  test(`v${previousVersion} retains shields or lives, partial rounds and rollback slots on a v${DATABASE_VERSION} upgrade`, async ({
    page,
  }) => {
    await seed(page, previousVersion, undefined, true)
    const state = {
      rules: 2,
      combat: previousVersion >= 9 ? 3 : 2,
      effects: { ...(previousVersion >= 6 ? { lives: 1 } : { shield: true }), boostRemaining: 1 },
      phase: { kind: "battle", duel: { pending: { cursor: 1 } } },
    }
    const saved = { partnerId: "legacy", state }
    await upgradeWithSlots(page, ["adventure", "previous-adventure"], saved)
    const after = await inspect(page)
    expect(after.version).toBe(DATABASE_VERSION)
    expect(after.adventure).toEqual(saved)
    expect(after.previousAdventure).toEqual(saved)
  })

test("v11 moves marked fusion routes in both teams to holds without changing XP or history", async ({ page }) => {
  await seed(page, 11, undefined, true)
  const createdAt = new Date().toISOString()
  const pet = (currentNodeId: string, target: string) => ({
    partnerId: currentNodeId,
    currentNodeId,
    createdAt,
    events: [{ createdAt, currentNodeId }],
    rules: 2,
    revision: 3,
    xp: {
      gauge: 410,
      passiveUsed: 0,
      excess: 0,
      held: 0,
      mastery: 0,
      combatVictories: 1,
      lastTickAt: Date.parse(createdAt),
    },
    routes: { version: 3, care: 3, wins: [], finales: [], target },
  })
  const owner = {
    ...pet("6-091", "7-032"),
    teamRevision: 4,
    bossVictories: [],
    retiredPartners: [],
    socialCredits: [],
    reserve: { partner: pet("4-038", "5-105"), pausedAt: Date.parse(createdAt) },
  }
  await upgradeWithSlots(page, ["current", "previous-save"], owner)
  const after = await inspect(page)
  const routes = { version: 3, care: 3, wins: [], finales: [], fusion: true }
  const expected = { ...owner, routes, reserve: { ...owner.reserve, partner: { ...owner.reserve.partner, routes } } }
  expect(after.active).toEqual(expected)
  expect(after.previous).toEqual(expected)
})
