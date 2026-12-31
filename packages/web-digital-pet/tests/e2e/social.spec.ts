import { expect, test } from "@playwright/test"
import { chooseAlias, linkSocialPeers, readPet, readSocialState, seedSocialPet } from "./helpers/social-peers.ts"
import { themeContextOptions } from "./helpers/theme.ts"

test("real social storage and transport: invitation, friendship, renaming, ration and settled exchange", async ({
  browser,
}, info) => {
  test.setTimeout(120000)
  const a = await browser.newContext({
    ...themeContextOptions,
    locale: "es-ES",
    ...(process.env.PLAYWRIGHT_CAPTURE_EXCHANGE === "1"
      ? { recordVideo: { dir: info.outputPath("video"), size: { width: 390, height: 844 } } }
      : {}),
  })
  const b = await browser.newContext({ ...themeContextOptions, locale: "es-ES" })
  const alice = await a.newPage()
  const bob = await b.newPage()
  const errors: string[] = []
  let largeResultReads = 0
  for (const p of [alice, bob]) {
    p.on("pageerror", (e) => errors.push(e.message))
    p.on("request", (request) => {
      if (request.method() === "GET" && /\/relationships\/[^/]+\/trades\/[^/]+$/.test(request.url())) largeResultReads++
    })
    await p.setViewportSize({ width: 390, height: 844 })
  }
  const network = await linkSocialPeers([alice, bob], true, true)
  try {
    await Promise.all([alice, bob].map((p) => p.goto("http://127.0.0.1:4177")))
    for (const p of [alice, bob]) await expect(p.locator("#social-current")).not.toBeEmpty()
    // Long histories require fragmented socket replies, including after a lost commit response.
    await seedSocialPet(alice, "alice", "3-001", 256)
    await seedSocialPet(bob, "bob", "4-001", 256)
    await chooseAlias(alice, "Alice")
    await chooseAlias(bob, "Bob")
    const code = network.accounts[0]!.profile.code
    await bob.goto(`http://127.0.0.1:4177/#invite?code=${code}&alias=Alice`)
    await expect(bob.locator("#social-dialog")).toBeVisible()
    expect(Object.values((await readSocialState(bob)).outbox)).toHaveLength(0)
    await bob.locator('[data-social-action="invite"]').click()
    await alice.locator("#battle-button").click()
    await alice.locator('[data-social-tab="activity"]').click()
    await expect(alice.locator('[data-social-action="accept"]')).toBeVisible()
    await alice.locator('[data-social-action="accept"]').click()
    await expect
      .poll(async () => Object.values((await readSocialState(alice)).friends).filter((f) => f.confirmed).length)
      .toBe(1)
    await expect
      .poll(async () => Object.values((await readSocialState(bob)).friends).filter((f) => f.confirmed).length)
      .toBe(1)
    await chooseAlias(alice, "AliceNew")
    await expect(alice.locator("#friend-dialog .social-own-code")).toHaveText(code.match(/.{1,4}/g)?.join("-") ?? "")
    await expect.poll(async () => (await readSocialState(bob)).friends[code]?.profile.alias).toBe("AliceNew")
    await alice.locator("#profile-friends").click()
    await alice.locator('[data-social-action="companion"]').click()
    await expect(alice.locator("#social-dialog-title")).toContainText("Bob")
    await alice.locator('[data-social-action="remove"]').click()
    await expect(alice.locator("#social-dialog-body")).toContainText("Bob")
    await alice.locator("#social-dialog .dialog-close").click()
    await alice.locator('#social-friends [data-social-action="challenge"]').click()
    await expect(alice.locator(".social-matchup .social-companion-card")).toHaveCount(2)
    expect(
      Object.values((await readSocialState(alice)).outbox).filter((r) => r.event.kind === "challenge"),
    ).toHaveLength(0)
    await alice.locator("#social-dialog .dialog-close").click()
    await expect(alice.locator('[data-social-action="gift"]')).toBeEnabled()
    await alice.locator('[data-social-action="gift"]').click()
    await expect(alice.locator('[data-social-action="send-gift"]')).toContainText("Bob")
    await alice.locator('[data-social-action="send-gift"]').click()
    await bob.locator('[data-social-tab="activity"]').click()
    await expect(bob.locator('[data-social-action="collect"]')).toBeVisible()
    await bob.locator('[data-social-action="collect"]').click()
    await expect.poll(async () => (await readPet(bob)).food?.kind).toBe("available")
    // Daily limit and receipt replay cannot award a second ration.
    const gift = Object.values((await readSocialState(bob)).inbox).find((r) => r.event.kind === "gift")
    expect(gift?.state).toBe("done")
    await expect(alice.locator('[data-social-action="gift"]')).toBeDisabled()
    await expect(alice.locator('[data-social-action="gift"]')).toContainText("Enviado")
    await alice.locator('[data-social-action="exchange"]').click()
    await alice.locator('[data-social-action="review-selected"]').click()
    await expect(alice.locator("#social-dialog-body")).toContainText("confirmación final")
    await alice.locator('[data-social-action="offer-trade"]').click()
    await expect(bob.locator('[data-social-action="review-trade"]')).toBeVisible()
    await bob.locator('[data-social-action="review-trade"]').click()
    await bob.locator('[data-social-action="review-selected-incoming"]').click()
    await expect(bob.locator(".social-matchup .social-companion-card")).toHaveCount(2)
    await expect(bob.locator(".social-history-note")).toContainText("terminará")
    await expect(bob.locator("#social-playback")).not.toBeVisible()
    await bob.locator('[data-social-action="change-selection"]').click()
    await expect(bob.locator('input[name="social-offer-slot"]:checked')).toHaveValue("principal")
    await bob.locator('[data-social-action="review-selected-incoming"]').click()
    expect(
      await bob
        .locator(".social-dialog-actions button")
        .evaluateAll((buttons) => buttons.every((button) => button.scrollWidth <= button.clientWidth)),
    ).toBe(true)
    await bob.locator('[data-social-action="ready-trade"]').click()
    await expect(bob.locator('[data-social-group="trades"] [data-pending-trade]')).toHaveCount(1)
    await expect(bob.locator("#social-count")).toHaveText("1")
    // The receiver can cancel its preparation before the coordinator decides.
    await bob.locator('[data-social-action="abort-pending"]').click()
    await expect.poll(async () => Object.values((await readSocialState(bob)).trades)[0]?.phase).toBe("aborted")
    await expect(alice.locator('[data-social-action="confirm-review"]')).toHaveCount(0)
    await alice.locator('[data-social-tab="friends"]').click()
    await alice.locator('[data-social-action="exchange"]').click()
    await alice.locator('[data-social-action="review-selected"]').click()
    await expect(alice.locator("#social-dialog-body")).toContainText("confirmación final")
    await alice.locator('[data-social-action="offer-trade"]').click()
    await expect(bob.locator('[data-social-action="review-trade"]')).toBeVisible()
    await bob.locator('[data-social-action="review-trade"]').click()
    await bob.locator('[data-social-action="review-selected-incoming"]').click()
    await expect(bob.locator(".social-matchup .social-companion-card")).toHaveCount(2)
    await expect(bob.locator(".social-history-note")).toContainText("terminará")
    await expect(bob.locator("#social-playback")).not.toBeVisible()
    await bob.locator('[data-social-action="change-selection"]').click()
    await expect(bob.locator('input[name="social-offer-slot"]:checked')).toHaveValue("principal")
    await bob.locator('[data-social-action="review-selected-incoming"]').click()
    expect(
      await bob
        .locator(".social-dialog-actions button")
        .evaluateAll((buttons) => buttons.every((button) => button.scrollWidth <= button.clientWidth)),
    ).toBe(true)
    await bob.locator('[data-social-action="ready-trade"]').click()
    await expect(bob.locator('[data-social-group="trades"] [data-pending-trade]')).toHaveCount(1)
    await expect(bob.locator("#social-count")).toHaveText("1")
    await expect(alice.locator('[data-social-action="confirm-review"]')).toBeVisible()
    await alice.locator('[data-social-action="confirm-review"]').click()
    // The server commits, but the sender loses its socket response and reloads.
    const lostResponse = network.loseResponseOnce(alice, /\/trades\/[^/]+\/confirm$/)
    await Promise.all([lostResponse, alice.locator('[data-social-action="confirm-trade"]').click()])
    await alice.reload()
    for (const p of [alice, bob]) await expect(p.locator("#social-playback")).toBeVisible({ timeout: 25000 })
    const sceneBounds = await alice.locator("#social-playback").boundingBox()
    // Animation no longer requires a connection: prevent all subsequent peer traffic.
    // Playback consumes only the local committed exchange.
    for (const p of [alice, bob]) await expect(p.locator("#social-exchange-result")).toBeVisible({ timeout: 15000 })
    const settledBounds = await alice.locator("#social-playback").boundingBox()
    expect(settledBounds?.height).toBe(sceneBounds?.height)
    expect(settledBounds?.y).toBe(sceneBounds?.y)
    const savedA = await readPet(alice)
    const savedB = await readPet(bob)
    expect(savedA.currentNodeId).toBe("4-001")
    expect(savedB.currentNodeId).toBe("3-001")
    expect(savedA.retiredPartners?.[0]?.partnerId).toBe("alice")
    expect(savedB.retiredPartners?.[0]?.partnerId).toBe("bob")
    expect(savedA.events).toHaveLength(1)
    expect(savedB.events).toHaveLength(1)
    expect(savedA.gauge).toBe(100)
    expect(savedB.gauge).toBe(100)
    const trade = Object.values((await readSocialState(alice)).trades).find((item) => item.phase === "resolved")
    expect(trade?.phase).toBe("resolved")
    expect((await readPet(alice)).retiredPartners).toHaveLength(1)
    await alice.locator("#social-exchange-done").click()
    await alice.locator('[data-social-tab="activity"]').click()
    await alice.locator(".social-scroll").evaluate((element) => {
      element.scrollTop = element.scrollHeight
    })
    await alice.locator("#more-button").click()
    await alice.locator("#profile-button").click()
    await expect.poll(() => alice.locator(".social-scroll").evaluate((element) => element.scrollTop)).toBe(0)
    await expect(alice.locator("#social-profile-companion .social-portrait")).toBeInViewport()
    await expect(alice.locator("#regional-badges li")).toHaveCount(9)
    expect(errors).toEqual([])
    expect(largeResultReads).toBe(0)
    expect(network.transport.chunkedResponses).toBeGreaterThan(0)
  } finally {
    await a.close()
    await b.close()
  }
})

test("an invitation opened while the alias is publishing is not silently discarded", async ({ page, browser }) => {
  const peer = await browser.newPage()
  const { accounts } = await linkSocialPeers([page, peer])
  await peer.close()
  let release!: () => void
  const held = new Promise<void>((resolve) => {
    release = resolve
  })
  let observed!: () => void
  const publishing = new Promise<void>((resolve) => {
    observed = resolve
  })
  let holding = false
  await page.routeWebSocket("ws://127.0.0.1:4178/socket*", (client) => {
    const server = client.connectToServer()
    const pending = new Set<string>()
    client.onMessage((raw) => {
      const message = JSON.parse(String(raw))
      if (holding && message.command?.type === "inbox.read") {
        pending.add(message.requestId)
        observed()
      }
      server.send(raw)
    })
    server.onMessage(async (raw) => {
      const message = JSON.parse(String(raw))
      if (pending.has(message.requestId)) await held
      client.send(raw)
    })
  })
  await page.goto("http://127.0.0.1:4177")
  await expect(page.locator("#battle-own-code")).toHaveText(/^\d{6}$/)
  holding = true
  try {
    // Deliberately continue before saving finishes; the normal helper waits for completion.
    await page.locator("#more-button").click()
    await page.locator("#profile-button").click()
    await page.locator("#social-alias").fill("Player")
    await page.locator('#social-alias-form button[type="submit"]').click()
    await publishing
    await page.evaluate((code) => {
      location.hash = "invite?code=" + code + "&alias=Noa"
    }, accounts[1]!.profile.code)
    const invite = page.locator('[data-social-action="invite"]')
    await expect(page.locator('[data-social-action="invite"]:enabled')).toHaveCount(0)
    expect(Object.values((await readSocialState(page)).outbox)).toHaveLength(0)
    release()
    await expect(invite).toBeEnabled()
    await invite.click()
    await expect(page.locator('[data-social-action="cancel-outgoing"]')).toBeVisible()
    await expect(page.locator('[data-social-action="retry"]')).toHaveCount(0)
    expect(Object.values((await readSocialState(page)).outbox)).toHaveLength(1)
  } finally {
    release()
  }
})

test("unknown profiles and battle codes never create friend requests", async ({ page }) => {
  await linkSocialPeers([page])
  await page.goto("http://127.0.0.1:4177")
  await chooseAlias(page, "Player")
  await page.goto("http://127.0.0.1:4177/#invite?code=Y8KC4TNB7RWA2VDF&alias=Noa")
  await expect(page.locator("#social-add-status")).toContainText("Player not found")
  await expect(page.locator('[data-social-action="invite"]')).toHaveCount(0)
  await page.locator("#social-target").fill("123456")
  await page.locator("#social-connect").click()
  await expect(page.locator("#social-add-status")).toContainText("Arena")
  await page.reload()
  await expect(page.locator("#friend-dialog")).toBeHidden()
  expect(Object.values((await readSocialState(page)).outbox)).toHaveLength(0)
})

test("editing a friend code or leaving Friends cancels the previous lookup", async ({ page }) => {
  await linkSocialPeers([page])
  await page.goto("http://127.0.0.1:4177")
  await chooseAlias(page, "Alice")
  await page.locator("#profile-friends").click()
  await page.locator("#social-add").click()
  const field = page.locator("#social-target")
  const add = page.locator("#social-connect")
  const status = page.locator("#social-add-status")
  await field.fill("Y8KC4TNB7RWA2VDF")
  await add.click()
  await expect(status).not.toBeEmpty()
  await field.fill("Y8KC4TNB7RWA2VDG")
  await expect(add).toBeEnabled({ timeout: 3000 })
  await expect(status).toBeEmpty()
  await add.click()
  await expect(status).not.toBeEmpty()
  await page.locator("#friend-dialog .dialog-close").click()
  await page.locator("#map-button").click()
  await expect(add).toBeEnabled({ timeout: 3000 })
  await expect(status).toBeEmpty()
  await expect(page.locator("#world-map-view")).toBeVisible()
  expect(Object.values((await readSocialState(page)).outbox)).toHaveLength(0)
})

test("friend dialog lookup verifies the connected identity before sending a request", async ({ browser }) => {
  const a = await browser.newContext({ ...themeContextOptions, locale: "es-ES", viewport: { width: 320, height: 740 } })
  const b = await browser.newContext({ ...themeContextOptions, locale: "es-ES" })
  const alice = await a.newPage()
  const bob = await b.newPage()
  await linkSocialPeers([alice, bob])
  try {
    for (const page of [alice, bob]) {
      await page.goto("http://127.0.0.1:4177")
      await expect(page.locator("#social-current")).not.toBeEmpty()
    }
    await chooseAlias(alice, "Alice")
    await chooseAlias(bob, "Bob")
    const code = (await bob.locator("#friend-dialog .social-own-code").textContent())!
    await alice.locator("#profile-friends").click()
    await alice.locator("#social-add").click()
    await expect(alice.locator("#social-add-form")).toBeVisible()
    await expect(alice.locator("#social-dialog")).not.toBeVisible()
    const inputBounds = await alice.locator("#social-target").boundingBox()
    const buttonBounds = await alice.locator("#social-connect").boundingBox()
    expect(inputBounds?.width).toBe(buttonBounds?.width)
    await alice.locator("#social-target").fill(code)
    for (const selector of ["#social-target", "#social-tab-activity"]) {
      expect(await alice.locator(selector).evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true)
    }
    expect(
      await alice.locator(".social-scroll").evaluate((element) => element.scrollWidth <= element.clientWidth),
    ).toBe(true)
    await alice.locator("#social-target").fill(`http://127.0.0.1:4177/#invite?code=${code}&alias=Fake`)
    await alice.locator("#social-connect").click()
    await expect(alice.locator("#social-dialog-body")).toContainText("Bob")
    await expect(alice.locator("#social-dialog-body")).not.toContainText("Fake")
    await expect(alice.locator("#social-dialog-body")).toContainText(code)
    expect(Object.values((await readSocialState(alice)).outbox)).toHaveLength(0)
    await alice.locator('[data-social-action="invite"]').click()
    await expect(alice.locator("#social-activity")).toBeVisible()
    await bob.locator("#battle-button").click()
    await bob.locator('[data-social-tab="activity"]').click()
    await expect(bob.locator('[data-social-action="accept"]')).toBeVisible()
  } finally {
    await a.close()
    await b.close()
  }
})
