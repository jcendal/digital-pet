import { expect, test } from "bun:test"
import type { BattlePlan } from "@jcendal/digital-pet-core/domain/combat.ts"
import type { WireFrame } from "@jcendal/digital-pet-online/contracts.ts"
import { OrderedChannel } from "@jcendal/digital-pet-online/ordered-channel.ts"
import { type BattleMessage, BattleNegotiation, parseBattleMessage } from "../../../src/domain/battle/protocol.ts"

const battleId = "11111111-1111-4111-8111-111111111111"
const challenger = { partnerId: "alice", nodeId: "3-001" }
const receiver = { partnerId: "bob", nodeId: "4-001" }
const hash = async (text: string): Promise<string> =>
  Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text))), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("")

const pair = () => {
  const toAlice: BattleMessage[] = []
  const toBob: BattleMessage[] = []
  const results: { side: string; plan: BattlePlan }[] = []
  let requests = 0
  const alice = new BattleNegotiation(true, "ab".repeat(32), {
    hash,
    started: async () => {},
    played: async () => {},
    send: (message) => toBob.push(message),
    requested: () => {},
    agreed: async (id, a, b, plan) => {
      expect([id, a, b]).toEqual([battleId, challenger, receiver])
      results.push({ side: "alice", plan })
    },
  })
  const bob = new BattleNegotiation(false, "cd".repeat(32), {
    hash,
    started: async () => {},
    played: async () => {},
    send: (message) => toAlice.push(message),
    requested: () => {
      requests++
    },
    agreed: async (id, a, b, plan) => {
      expect([id, a, b]).toEqual([battleId, challenger, receiver])
      results.push({ side: "bob", plan })
    },
  })
  const deliver = async (side: "alice" | "bob") => {
    const message = (side === "alice" ? toAlice : toBob).shift()
    if (!message) throw new Error("No queued message")
    await (side === "alice" ? alice : bob).receive(message)
  }
  return { alice, bob, toAlice, toBob, results, deliver, requests: () => requests }
}

const fight = async (p: ReturnType<typeof pair>) => {
  for (let n = 0; n < 25; n++) {
    await p.alice.choose(n < 2 ? "guard" : "attack", "ac".repeat(32))
    expect(p.toBob[0]).not.toHaveProperty("order")
    await p.deliver("bob")
    expect(p.toAlice).toHaveLength(0)
    await p.bob.choose(n === 0 ? "guard" : "heavy", "dd".repeat(32))
    await p.deliver("alice")
    await expect(p.alice.receive({ ...p.toAlice[0], order: "attack" })).rejects.toThrow()
    await p.deliver("alice")
    await p.deliver("bob")
    if (p.toAlice[0]?.type === "ready") return
    if (n === 1) await expect(p.alice.choose("guard", "ac".repeat(32))).rejects.toThrow()
  }
  throw new Error("No result")
}
test("each player locks an order before either reveals, then verifies the result once", async () => {
  const p = pair()
  await p.alice.start(battleId, challenger)
  await p.deliver("bob")
  expect(p.requests()).toBe(1)
  expect(p.toAlice).toHaveLength(0)
  expect(p.results).toHaveLength(0)
  await p.bob.accept(receiver)
  await p.deliver("alice") // acceptance
  await p.deliver("bob") // first reveal
  await p.deliver("alice") // second reveal
  expect(p.results).toHaveLength(0)
  await fight(p)
  const ready = p.toAlice[0]
  await p.deliver("alice") // receiver's digest
  await p.deliver("bob") // challenger's digest
  expect(p.results).toHaveLength(2)
  expect(p.results[0]?.plan).toEqual(p.results[1]?.plan)
  await p.alice.receive(ready)
  expect(p.results).toHaveLength(2)
})

test("a changed reveal, mismatched plan, wrong session and unsolicited acceptance cannot award a win", async () => {
  const p = pair()
  await p.alice.start(battleId, challenger)
  await p.deliver("bob")
  await p.bob.accept(receiver)
  await p.deliver("alice")
  await expect(p.bob.receive({ ...p.toBob[0], secret: "ef".repeat(32) })).rejects.toThrow("randomness")
  await p.deliver("bob")
  await p.deliver("alice")
  await fight(p)
  await expect(p.alice.receive({ ...p.toAlice[0], digest: "00".repeat(32) })).rejects.toThrow("do not match")
  await expect(p.alice.receive({ ...p.toAlice[0], battleId: "22222222-2222-4222-8222-222222222222" })).rejects.toThrow(
    "session",
  )
  expect(p.results).toHaveLength(0)
  await expect(pair().bob.accept(receiver)).rejects.toThrow("No battle")
})

test("decline cancels without combat; malformed, oversized and egg participants are rejected", async () => {
  const p = pair()
  await p.alice.start(battleId, challenger)
  await p.deliver("bob")
  p.bob.cancel()
  await expect(p.deliver("alice")).rejects.toThrow("cancelled")
  expect(p.results).toHaveLength(0)
  for (const fighter of [
    { ...challenger, nodeId: "0-001" },
    { ...challenger, nodeId: "unknown" },
  ])
    expect(() =>
      parseBattleMessage({ type: "request", version: 2, battleId, fighter, commitment: "ab".repeat(32) }),
    ).toThrow("hatched")
  expect(() => parseBattleMessage({ type: "cancel", version: 1, battleId })).toThrow("Unsupported")
  expect(() => parseBattleMessage({ type: "cancel", version: 2, battleId, excess: "x".repeat(2048) })).toThrow(
    "Unsupported",
  )
})

test("the Lambda relay ordering layer preserves the existing battle agreement under reversed and duplicate frames", async () => {
  const p = pair()
  const toAlice: WireFrame[] = [],
    toBob: WireFrame[] = []
  const alice = new OrderedChannel(
    "123456",
    (frame) => {
      toBob.push(frame)
    },
    (message) => p.alice.receive(message),
  )
  const bob = new OrderedChannel(
    "123456",
    (frame) => {
      toAlice.push(frame)
    },
    (message) => p.bob.receive(message),
  )
  let reversed = false
  const pump = async () => {
    for (let round = 0; round < 32; round++) {
      for (const message of p.toAlice.splice(0)) bob.send(message)
      for (const message of p.toBob.splice(0)) alice.send(message)
      if (!toAlice.length && !toBob.length) return
      for (const [queue, channel] of [
        [toAlice, alice],
        [toBob, bob],
      ] as const) {
        if (queue.filter((frame) => frame.kind === "data").length > 1) reversed = true
        for (const frame of queue.splice(0).reverse()) {
          await channel.receive(frame)
          await channel.receive(frame)
        }
      }
    }
    throw new Error("Negotiation did not settle")
  }
  await p.alice.start(battleId, challenger)
  await pump()
  expect(p.requests()).toBe(1)
  await p.bob.accept(receiver)
  await pump()
  for (let n = 0; n < 24 && !p.results.length; n++) {
    await p.alice.choose("attack", "fe".repeat(32))
    await pump()
    await p.bob.choose("attack", "aa".repeat(32))
    await pump()
  }
  expect(reversed).toBe(true)
  expect(p.results).toHaveLength(2)
  expect(p.results[0]?.plan).toEqual(p.results[1]?.plan)
})
