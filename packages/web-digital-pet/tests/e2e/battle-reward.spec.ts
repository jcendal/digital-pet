import { expect, test } from "@playwright/test"

test("battle completion rewards once, rejects early completion and preserves legacy awards", async ({ page }) => {
  await page.goto("http://127.0.0.1:4177/view/sidebar")
  await expect(page.locator("#name")).not.toHaveText("")
  const result = await page.evaluate(async () => {
    const url = "/src/client/persistence/pet-store.ts"
    const store = await import(url)
    const now = Date.now()
    const createdAt = new Date(now).toISOString()
    const state = {
      partnerId: "reward-test",
      currentNodeId: "3-001",
      gauge: 0,
      isTerminal: false,
      createdAt,
      lastTickAt: now,
      events: [{ currentNodeId: "3-001", createdAt }],
    }
    const battle = {
      version: 1,
      battleId: crypto.randomUUID(),
      seed: "a".repeat(64),
      challenger: { partnerId: state.partnerId, nodeId: state.currentNodeId },
      receiver: { partnerId: "opponent", nodeId: "4-001" },
      localSide: "player",
      plan: {
        outcome: "player",
        shots: [
          { shooter: "player", hit: true },
          { shooter: "opponent", hit: false },
          { shooter: "player", hit: true },
          { shooter: "opponent", hit: false },
          { shooter: "player", hit: true },
        ],
      },
    }
    await store.replaceLocalState(state)
    await Promise.all([store.settleBattle(battle, state), store.settleBattle(battle, state)])
    const before = (await store.peekLocalState()).gauge
    let premature = false
    try {
      await store.finishPendingBattle(battle.battleId)
    } catch {
      premature = true
    }
    const afterEarly = (await store.peekLocalState()).gauge
    await store.checkpointBattle(battle.battleId, battle.plan.shots.length)
    const completions = await Promise.all([
      store.finishPendingBattle(battle.battleId),
      store.finishPendingBattle(battle.battleId),
    ])
    const after = (await store.peekLocalState()).gauge
    const replay = await store.settleBattle(battle, state)
    const afterReplay = (await store.peekLocalState()).gauge

    // A result saved by the old release already awarded XP before playback.
    const legacyId = crypto.randomUUID()
    const legacy = {
      ...battle,
      battleId: legacyId,
      completedShots: battle.plan.shots.length,
      rewarded: true,
      agreedAt: now,
    }
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("web-digital-pet")
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction("pet", "readwrite")
      transaction.objectStore("pet").put(legacy, "pending-battle")
      transaction.objectStore("pet").put({ won: true, settledAt: now }, `battle:${legacyId}`)
      transaction.oncomplete = () => resolve()
      transaction.onerror = () => reject(transaction.error)
    })
    const legacyFinished = await store.finishPendingBattle(legacyId)
    const afterLegacy = (await store.peekLocalState()).gauge

    const clipped = { ...battle, battleId: crypto.randomUUID() }
    await store.replaceLocalState({ ...state, gauge: 39_200_000 })
    await store.settleBattle(clipped, state)
    await store.checkpointBattle(clipped.battleId, clipped.plan.shots.length)
    const clippedResult = await store.finishPendingBattle(clipped.battleId)
    const clippedGauge = (await store.peekLocalState()).gauge

    await store.replaceLocalState(state)
    const stale = { ...battle, battleId: crypto.randomUUID() }
    await store.settleBattle(stale, state)
    const replacement = { ...state, partnerId: "replacement" }
    const blocked = await store.replaceLocalState(replacement).then(
      () => false,
      (error: Error) => error.message === "social.busy",
    )
    const protectedPartner = (await store.peekLocalState()).partnerId
    // Older writers could replace the fighter before playback finished.
    await new Promise<void>((resolve, reject) => {
      const tx = database.transaction("pet", "readwrite")
      tx.objectStore("pet").put(replacement, "current")
      tx.oncomplete = () => resolve()
      tx.onabort = () => reject(tx.error)
    })
    database.close()
    await store.checkpointBattle(stale.battleId, stale.plan.shots.length)
    const staleFinished = await store.finishPendingBattle(stale.battleId)
    const afterReplacement = (await store.peekLocalState()).gauge
    return {
      before,
      premature,
      afterEarly,
      completions,
      after,
      replay,
      afterReplay,
      legacyFinished,
      afterLegacy,
      clippedResult,
      clippedGauge,
      blocked,
      protectedPartner,
      staleFinished,
      afterReplacement,
    }
  })
  expect(result.before).toBe(0)
  expect(result.premature).toBe(true)
  expect(result.afterEarly).toBe(0)
  expect(result.completions.filter(Boolean)).toEqual([{ rewarded: true, creditedFraction: 0.4 }])
  expect(result.after).toBe(16_000_000)
  expect(result.replay).toBeUndefined()
  expect(result.afterReplay).toBe(result.after)
  expect(result.legacyFinished).toEqual({ rewarded: true })
  expect(result.afterLegacy).toBe(result.after)
  expect(result.clippedResult).toEqual({ rewarded: true, creditedFraction: 0.02 })
  expect(result.clippedGauge).toBe(40_000_000)
  expect(result.blocked).toBe(true)
  expect(result.protectedPartner).toBe("reward-test")
  expect(result.staleFinished).toEqual({ rewarded: false })
  expect(result.afterReplacement).toBe(0)
})

test("a Social win at the XP threshold persists one trial and hides the new form until reveal", async ({ page }) => {
  await page.addInitScript(() => {
    Math.random = () => 0
  })
  await page.goto("http://127.0.0.1:4177/dex?tab=team")
  await expect(page.locator('[data-team-slot="principal"]')).toBeVisible()
  const first = await page.evaluate(async () => {
    const url = "/src/client/persistence/pet-store.ts"
    const sceneUrl = "/src/client/persistence/progress-store.ts"
    const store = await import(url)
    const scenes = await import(sceneUrl)
    const file = await store.exportSave()
    const state = {
      ...file.state,
      currentNodeId: "3-001",
      events: [{ createdAt: file.state.createdAt, currentNodeId: "3-001" }],
      xp: { ...file.state.xp, gauge: 359 },
    }
    await store.replaceLocalState({ ...file, state })
    const battle = {
      version: 1,
      battleId: crypto.randomUUID(),
      seed: "a".repeat(64),
      challenger: { partnerId: state.partnerId, nodeId: "3-001" },
      receiver: { partnerId: "opponent", nodeId: "4-001" },
      localSide: "player",
      plan: {
        outcome: "player",
        shots: Array.from({ length: 5 }, (_, i) => ({ shooter: i % 2 ? "opponent" : "player", hit: i % 2 === 0 })),
      },
    }
    const fighter = await store.readLocalState()
    await store.settleBattle(battle, fighter)
    await store.checkpointBattle(battle.battleId, 5)
    const { points } = await store.finishPendingBattle(battle.battleId)
    const { trial } = await scenes.readProgressScene()
    if (!(await scenes.checkpointTrial(trial, 1))) throw new Error("Missing first hit")
    return {
      points,
      trial,
      blocked: await store.exportSave().then(
        () => false,
        () => true,
      ),
    }
  })
  expect(first.points).toBeGreaterThan(0)
  expect(first.blocked).toBe(true)
  await page.reload()
  const result = await page.evaluate(async () => {
    const url = "/src/client/persistence/pet-store.ts"
    const sceneUrl = "/src/client/persistence/progress-store.ts"
    const store = await import(url)
    const scenes = await import(sceneUrl)
    const { trial } = await scenes.readProgressScene()
    for (let i = trial.shots + 1; i <= trial.plan.shots.length; i++)
      if (!(await scenes.checkpointTrial(trial, i))) throw new Error("Missing shot")
    if (!(await scenes.checkpointTrial(trial, null))) throw new Error("Trial did not finish")
    const hidden = await store.readLocalState()
    const { reveal } = await scenes.readProgressScene()
    await scenes.checkpointReveal(reveal, null)
    const visible = await store.readLocalState()
    return {
      trial,
      before: hidden.currentNodeId,
      history: hidden.events.at(-1).currentNodeId,
      after: visible.currentNodeId,
      xp: visible.gauge,
    }
  })
  expect(result.trial).toEqual({ ...first.trial, shots: 1 })
  expect(result.before).toBe("3-001")
  expect(result.history).toBe("3-001")
  expect(result.after).not.toBe("3-001")
  expect(result.xp).toBe(first.points - 1)
})

test("a drawn evolution trial waits through reload until the player retries", async ({ page }, info) => {
  await page.goto("http://127.0.0.1:4177/dex?tab=team")
  await expect(page.locator('[data-team-slot="principal"]')).toBeVisible()
  const draw = await page.evaluate(async () => {
    const storeUrl = "/src/client/persistence/pet-store.ts"
    const sceneUrl = "/src/client/persistence/progress-store.ts"
    const txUrl = "/src/client/persistence/online-store.ts"
    const { exportSave } = await import(storeUrl)
    const scenes = await import(sceneUrl)
    const { onlineTransaction } = await import(txUrl)
    const { state } = await exportSave()
    const xp = { ...state.xp, gauge: 360, completion: { source: "social", trial: "queued" } }
    await onlineTransaction(async (store: IDBObjectStore) => {
      store.put(
        { ...state, currentNodeId: "3-001", events: [{ createdAt: state.createdAt, currentNodeId: "3-001" }], xp },
        "current",
      )
    })
    Math.random = () => 0.99999
    const { trial } = await scenes.readProgressScene()
    for (let i = 1; i <= trial.plan.shots.length; i++)
      if (!(await scenes.checkpointTrial(trial, i))) throw new Error("Missing shot")
    await scenes.checkpointTrial(trial, null)
    return { outcome: trial.plan.outcome, automatic: Boolean(await scenes.readProgressScene()) }
  })
  expect(draw).toEqual({ outcome: "draw", automatic: false })
  await page.goto("http://127.0.0.1:4177/")
  const frame = page.frameLocator('iframe[data-page="sidebar"]')
  const retry = frame.locator("#trial-retry")
  await expect(retry).toBeVisible()
  await page.reload()
  await expect(retry).toBeVisible()
  await expect(frame.locator("#percent")).toHaveText("100%")
  await page.screenshot({ path: info.outputPath("draw.png") })
  await retry.click()
  await expect(retry).toHaveCount(0)
  await expect
    .poll(() =>
      page.evaluate(async () => {
        const url = "/src/client/persistence/pet-store.ts"
        return (await (await import(url)).peekLocalState()).webXP.xp.completion?.trial
      }),
    )
    .toBe("queued")
})
