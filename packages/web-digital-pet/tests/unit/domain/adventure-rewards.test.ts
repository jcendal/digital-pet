import { expect, it } from "bun:test"
import {
  battlePrice,
  quoteEncounter,
  resolveEncounter,
  type TripEffects,
} from "@jcendal/digital-pet-core/domain/adventure-rewards.ts"
import { combatOdds } from "@jcendal/digital-pet-core/domain/combat-odds.ts"
import { node } from "./lake-fixture.ts"

const odds = (a: string, b: string) => combatOdds(node(a).combatStats, node(b).combatStats)
const boss = battlePrice(odds("3-001", "5-082"), true)
const empty: TripEffects = { shield: false, boostRemaining: 0 }
const progress = { startingXP: 160, balance: 190, spendable: 190, spentGoals: 0 }

it("X09–10 reprices unresolved encounters using the exact three-hit probabilities", () => {
  for (const [id, wins] of [
    ["1-016", 45509],
    ["3-007", 26412],
    ["4-060", 20547],
    ["5-082", 13550],
  ] as const) {
    const duel = odds("3-001", id)
    expect(duel.win + duel.loss + duel.draw).toBeCloseTo(1, 12)
    expect(Math.abs(duel.win - wins / 50000)).toBeLessThan(0.005)
    expect(duel.win).toBeCloseTo(odds(id, "3-001").loss, 12)
  }
  expect(odds("3-001", "5-082").win).toBeCloseTo(0.2665, 4)
  expect(boss).toMatchObject({ win: 77, loss: 9 })
  expect(odds("4-054", "5-082").win).toBeCloseTo(0.3989, 4)
  expect(battlePrice(odds("4-054", "5-082"), true)).toMatchObject({ win: 44, loss: 8 })
  const boosted = { shield: true, boostRemaining: 2 } as const
  const price = quoteEncounter(battlePrice(odds("3-001", "4-001")), boosted, progress)
  expect(resolveEncounter(price, boosted, "player")).toMatchObject({
    delta: 48,
    effects: { shield: true, boostRemaining: 1 },
  })
})
it("X13 tracks the original floor across losses and spent thresholds", () => {
  let balance = 160
  const values = []
  for (const amount of [-9, -9, 20, -9]) {
    balance += amount > 0 ? amount : -quoteEncounter(boss, empty, { ...progress, balance, spendable: balance }).loss
    values.push(balance)
  }
  expect(values).toEqual([151, 148, 168, 159])
  expect(quoteEncounter(boss, empty, { startingXP: 348, spentGoals: 360, balance: 2, spendable: 2 }).loss).toBe(2)
  expect(quoteEncounter(boss, empty, { startingXP: 348, spentGoals: 360, balance: 0, spendable: 0 }).loss).toBe(0)
})
it("X14–15 consumes one shield on defeat and one boost charge per resolved fight", () => {
  let effects: TripEffects = { shield: true, boostRemaining: 2 }
  const amounts = []
  for (const outcome of ["player", "draw", "opponent", "opponent", "player"] as const) {
    const result = resolveEncounter(quoteEncounter(boss, effects, progress), effects, outcome)
    amounts.push(result.delta)
    effects = result.effects
  }
  expect(amounts).toEqual([116, 0, 0, -9, 77])
  expect(effects).toEqual(empty)
})
