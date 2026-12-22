import { describe, expect, it } from "bun:test"
import { COMBAT_POLICY, planCombat } from "@jcendal/digital-pet-core/domain/combat.ts"
import { rewardBattleWinner } from "../../../src/domain/battle/reward.ts"
import { advanceLocalPet, EXPERIENCE_INTERVAL_MS, experienceThresholds } from "../../../src/domain/pet/progress.ts"
import { parsePetTransfer } from "../../../src/domain/transfer/protocol.ts"
import { node, seeded } from "./lake-fixture.ts"

const createdAt = "2026-10-07T00:00:00.000Z"
const now = Date.parse(createdAt)
const partner = {
  partnerId: "lake",
  currentNodeId: "3-001",
  createdAt,
  lastTickAt: now,
  gauge: 0,
  isTerminal: false,
  events: [{ createdAt, currentNodeId: "3-001" }],
}

describe("legacy browser saves before XP conversion", () => {
  it("preserves old units and the committed trial in every supported envelope", () => {
    for (const [version, experienceLevel, goal] of [
      [1, undefined, 40000000],
      [2, "low", 4000000],
      [3, "normal", 20000000],
      [4, "high", 40000000],
    ] as const) {
      const state = { ...partner, gauge: goal / 2, ...(experienceLevel ? { experienceLevel } : {}) }
      const restored = parsePetTransfer({ version, state }).state
      expect(restored.gauge).toBe(goal / 2)
      expect(experienceThresholds(restored.experienceLevel)[3]).toBe(goal)
      const armed = advanceLocalPet(restored, now + 25 * EXPERIENCE_INTERVAL_MS, () => 0)
      expect(armed.pendingEvolution?.opponentNodeId).toBeString()
      expect(parsePetTransfer({ version, state: armed }).state.pendingEvolution).toEqual(armed.pendingEvolution)
    }
  })
  it("captures legacy multiplier drift and clipped peer rewards", () => {
    const half = { ...partner, gauge: 2000000, experienceLevel: "low" as const }
    expect(half.gauge / experienceThresholds("low")[3]).toBe(0.5)
    expect(half.gauge / experienceThresholds("high")[3]).toBe(0.05)
    expect(advanceLocalPet({ ...half, gauge: 20000000 }, now, () => 0).pendingEvolution).toBeDefined()
    const almost = { ...partner, gauge: 39200000 }
    expect(rewardBattleWinner(almost, almost, "3-007", now).gauge - almost.gauge).toBe(800000)
  })
})

it("keeps the existing hit count, starter and seeded lake results", () => {
  const stats = (id: string) => node(id).combatStats
  const player = stats("3-001")
  expect(COMBAT_POLICY).toMatchObject({ hitsToWin: 3, maxShots: 24 })
  expect(planCombat(player, player, () => 0).shots.map((s) => s.shooter)).toEqual([
    "player",
    "opponent",
    "player",
    "opponent",
    "player",
  ])
  const draw = planCombat(player, player, () => 0.999)
  expect(draw.shots).toHaveLength(24)
  expect(draw.outcome).toBe("draw")
  const random = seeded(12345678)
  for (const [id, count] of [
    ["1-016", 45509],
    ["3-007", 26412],
    ["4-060", 20547],
    ["5-082", 13550],
  ] as const) {
    const opponent = stats(id)
    let wins = 0
    for (let attempt = 0; attempt < 50000; attempt++)
      if (planCombat(player, opponent, random).outcome === "player") wins++
    expect(wins).toBe(count)
  }
})
