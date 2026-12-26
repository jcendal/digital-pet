import { expect, test } from "@playwright/test"
import { chooseAlias, linkSocialPeers, readSocialState, seedSocialPet } from "./helpers/social-peers.ts"

test("one friendship acceptance enables a friend battle with one recipient acceptance and sender cancellation", async ({
  browser,
}) => {
  const contexts = await Promise.all([browser.newContext(), browser.newContext()])
  const alice = await contexts[0]!.newPage(),
    bob = await contexts[1]!.newPage()
  await alice.clock.install()
  const { accounts } = await linkSocialPeers([alice, bob])
  try {
    await Promise.all([alice, bob].map((page) => page.goto("http://127.0.0.1:4177")))
    await seedSocialPet(alice, "alice", "3-001")
    await seedSocialPet(bob, "bob", "4-001")
    await chooseAlias(alice, "Alice")
    await chooseAlias(bob, "Bob")
    await alice.goto(`http://127.0.0.1:4177/#invite?code=${accounts[1]!.profile.code}&alias=Bob`)
    await alice.locator('[data-social-action="invite"]').click()
    await bob.locator("#profile-friends").click()
    await bob.locator('[data-social-tab="activity"]').click()
    await bob.locator('[data-social-action="accept"]').click()
    for (const page of [alice, bob]) {
      await expect
        .poll(
          async () => Object.values((await readSocialState(page)).friends).filter((friend) => friend.confirmed).length,
        )
        .toBe(1)
      await expect(page.locator('[data-social-action="accept"]')).toHaveCount(0)
    }
    const challenge = async () => {
      await alice.locator("#battle-button").click()
      await alice.locator('[data-social-tab="friends"]').click()
      await expect(alice.locator('#social-friends [data-social-action="challenge"]')).toBeEnabled()
      await alice.locator('#social-friends [data-social-action="challenge"]').click()
      await alice.locator('[data-social-action="send-challenge"]').click()
      await expect(bob.locator("#battle-incoming")).toBeVisible()
      for (const [page, own, rival] of [
        [alice, "3-001", "4-001"],
        [bob, "4-001", "3-001"],
      ] as const) {
        const portraits = page.locator("#battle-matchup .social-portrait")
        await expect(portraits.first()).toHaveAttribute("data-monster-id", own)
        await expect(portraits.last()).toHaveAttribute("data-monster-id", rival)
      }
      await expect(alice.locator("#battle-incoming")).toBeHidden()
      await expect(bob.locator("#battle-incoming-text")).toContainText("Alice")
      await expect(alice.locator("#battle-time")).toHaveText(/^\d:\d{2}$/)
    }
    await challenge()
    await alice.locator("#battle-cancel").click()
    await expect(bob.locator("#battle-incoming")).toBeHidden()
    await expect(bob.locator("#battle-status")).toContainText(/cancel|disconnect/i)
    if (await bob.locator("#battle-dialog").isVisible()) await bob.locator("#battle-dialog .dialog-close").click()
    await challenge()
    await bob.locator("#battle-accept").click()
    for (const page of [alice, bob]) {
      await expect(page.locator("#battle-status")).toContainText(/Battle started|wins|Draw/)
      await expect(page.locator("#battle-dialog")).toBeHidden()
      await expect(page.frameLocator('iframe[data-page="sidebar"]').locator("#phase")).toHaveText("BATTLE")
      await expect(
        page.frameLocator('iframe[data-page="sidebar"]').locator('[data-route-action="guard"]'),
      ).toBeEnabled()
    }
    const turn = alice.frameLocator('iframe[data-page="sidebar"]').locator(".duel-turn time")
    await expect(turn).toBeVisible()
    await alice.clock.fastForward(20_000)
    await expect(turn).toHaveCount(0)
    await expect(alice.frameLocator('iframe[data-page="sidebar"]').locator('[data-route-action="exit"]')).toBeVisible()
    await alice.frameLocator('iframe[data-page="sidebar"]').locator('[data-route-action="exit"]').click()
    await expect(bob.frameLocator('iframe[data-page="sidebar"]').locator(".duel-console")).toHaveCount(0)
    await expect(bob.locator("#battle-interrupted")).toBeVisible()
    await expect(alice.frameLocator('iframe[data-page="sidebar"]').locator(".duel-console")).toHaveCount(0)
    await challenge()
    await bob.locator("#battle-accept").click()
    await alice.frameLocator('iframe[data-page="sidebar"]').locator('[data-route-action="attack"]').click()
    await bob.reload()
    // A browser can discard the last WebSocket frame on reload. The surviving side has a local deadline.
    await alice.clock.fastForward(34_000)
    await expect(alice.frameLocator('iframe[data-page="sidebar"]').locator(".duel-console")).toHaveCount(0)
    for (const page of [alice, bob]) {
      await expect
        .poll(() =>
          page.evaluate(async () => {
            const path = "/src/client/persistence/online-store.ts"
            const { onlineTransaction } = await import(path)
            return onlineTransaction(
              async (store: IDBObjectStore) =>
                new Promise<boolean>((resolve) => {
                  const keys = store.getAllKeys()
                  keys.onsuccess = () =>
                    resolve(
                      keys.result.some(
                        (k) =>
                          k === "online:battle-intent" || k === "pending-battle" || String(k).startsWith("battle:"),
                      ),
                    )
                }),
            )
          }),
        )
        .toBe(false)
    }
  } finally {
    await Promise.all(contexts.map((context) => context.close()))
  }
})
