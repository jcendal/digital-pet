import { expect, test } from "bun:test"
import { resolveRound, startDuel } from "@jcendal/digital-pet-core/domain/adventure-duel.ts"
import { planSeededCombat } from "@jcendal/digital-pet-core/domain/peer-combat.ts"
import { type Round, replayDuel, rollSeed } from "../../../src/domain/battle/peer-duel.ts"
import { battleNode } from "../../../src/domain/battle/protocol.ts"
import { parsePendingBattle } from "../../../src/domain/battle/saved-battle.ts"

const seed = "a".repeat(64)
const saved = {
  version: 1,
  battleId: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
  seed,
  challenger: { partnerId: "alice", nodeId: "3-001" },
  receiver: { partnerId: "bob", nodeId: "4-001" },
  localSide: "player",
  plan: planSeededCombat(battleNode("3-001").combatStats, battleNode("4-001").combatStats, seed),
  completedShots: 1,
  rewarded: false,
  agreedAt: Date.now(),
}
test("a saved plan and seed survive a round trip unchanged", () => {
  expect(parsePendingBattle(JSON.parse(JSON.stringify(saved)))).toEqual(saved)
})
test("saved battle recovery rejects impossible checkpoints and changed results", () => {
  for (const completedShots of [-1, 0.5, saved.plan.shots.length + 1])
    expect(() => parsePendingBattle({ ...saved, completedShots })).toThrow()
  expect(() => parsePendingBattle({ ...saved, seed: "random" })).toThrow()
  expect(() => parsePendingBattle({ ...saved, plan: { ...saved.plan, outcome: "draw" } })).toThrow()
})

test("deferred rewards preserve the agreed companion and level; legacy battles remain readable", () => {
  const rewardTarget = { partnerId: "alice", currentNodeId: "3-001", experienceLevel: "normal" }
  expect(parsePendingBattle({ ...saved, rewardTarget }).rewardTarget).toEqual(rewardTarget)
  expect(parsePendingBattle(saved).rewardTarget).toBeUndefined()
  for (const target of [
    { ...rewardTarget, partnerId: "replacement" },
    { ...rewardTarget, currentNodeId: "4-001" },
    { ...rewardTarget, experienceLevel: "invalid" },
    null,
  ])
    expect(() => parsePendingBattle({ ...saved, rewardTarget: target })).toThrow()
})

test("peer replay accepts consecutive strikes after guards and rejects an invalid transcript", () => {
  const stats = { player: battleNode("3-001").combatStats, opponent: battleNode("4-001").combatStats }
  let state = startDuel(stats.player, stats.opponent, rollSeed(seed))
  const rounds: Round[] = []
  while (!state.outcome) {
    const round: Round = {
      seed: state.round,
      orders: { player: "heavy", opponent: state.round <= 2 ? "guard" : "attack" },
    }
    rounds.push(round)
    const exchange = resolveRound({ ...state, seed: round.seed }, round.orders)
    if (!exchange) throw new Error("invalid fixture")
    state = exchange.next
  }
  const { plan, transcript, before } = replayDuel(seed, { stats, rounds })
  const entry = { ...saved, version: 2, plan, transcript, completedShots: before.attempts }
  expect(parsePendingBattle(JSON.parse(JSON.stringify(entry)))).toEqual(entry)
  expect(plan.shots[0]?.shooter).toBe(plan.shots[1]?.shooter)
  for (const changed of [
    rounds.slice(0, -1),
    [...rounds, rounds[0]],
    [rounds[0], rounds[0], rounds[0], ...rounds],
    [{ seed: -1, orders: rounds[0]?.orders }, ...rounds.slice(1)],
  ]) {
    expect(() => parsePendingBattle({ ...entry, transcript: { stats, rounds: changed } })).toThrow()
  }
  expect(() => parsePendingBattle({ ...entry, plan: { ...plan, shots: plan.shots.slice(1) } })).toThrow()
})
