import { expect, it } from "bun:test"
import { DIGIMON_CATALOG } from "../src/data/catalog.ts"
import { autoOrder, finishDuel, playRound, resolveRound, startDuel } from "../src/domain/adventure-duel.ts"
import { duelOdds } from "../src/domain/adventure-duel-odds.ts"
import { orderRates, type Tactics, tacticsFor } from "../src/domain/adventure-tactics.ts"

const profiles: Tactics[] = []
for (const skill of ["simple", "normal", "smart"] as const)
  for (const style of ["offensive", "balanced", "defensive"] as const) profiles.push({ skill, style })
const fresh = { guards: 2, aim: 0 }
const charged = { guards: 1, aim: 1 }
const empty = { guards: 0, aim: 0 }
const stats = { strength: 50, evasion: 50 }

it("assigns stable species styles independently of the three stage bands", () => {
  const all = DIGIMON_CATALOG.nodes.filter((n) => n.stage).map(tacticsFor)
  for (const profile of profiles) expect(all).toContainEqual(profile)
  for (const stage of [1, 2, 3, 4, 5, 6, 7] as const) {
    const profile = tacticsFor({ id: stage + "-001", stage })
    expect(profile.skill).toBe(stage <= 2 ? "simple" : stage <= 4 ? "normal" : "smart")
  }
})

it("only uses the information available at the selected skill", () => {
  for (const profile of profiles) {
    const neutral = orderRates(profile, fresh, fresh, 0.5, 0.5, false)
    const aggressive = orderRates(profile, fresh, fresh, 0.9, 0.2, false)
    const repeat = orderRates(profile, fresh, fresh, 0.5, 0.5, true)
    expect(orderRates(profile, empty, fresh, 0.1, 0.9, true).guard).toBe(0)
    if (profile.skill === "smart") {
      expect(aggressive.guard).toBeLessThan(neutral.guard)
      expect(repeat.guard).toBeLessThan(neutral.guard)
    } else {
      expect(aggressive).toEqual(neutral)
      expect(repeat).toEqual(neutral)
    }
    if (profile.skill === "simple") {
      expect(orderRates(profile, fresh, empty, 0.5, 0.5, false)).toEqual(neutral)
      expect(orderRates(profile, charged, charged, 0.5, 0.5, false)).toEqual(neutral)
    } else {
      expect(orderRates(profile, fresh, empty, 0.5, 0.5, false).heavy).toBe(0)
      expect(orderRates(profile, charged, fresh, 0.5, 0.5, false).guard).toBeLessThan(neutral.guard)
      expect(orderRates(profile, fresh, charged, 0.5, 0.5, false)).not.toEqual(neutral)
    }
    for (const self of [fresh, charged, empty])
      for (const rival of [fresh, charged, empty, { guards: 0, aim: 2 }]) {
        const rates = orderRates(profile, self, rival, 0.05, 0.95, false)
        expect(rates.guard + rates.heavy).toBeLessThanOrEqual(1)
      }
  }
})

it("pierces in both directions only on a guarded heavy and never reads the current order", () => {
  const duel = startDuel(stats, stats, 4, { skill: "smart", style: "balanced" })
  const choice = autoOrder(duel, "opponent")
  for (const player of ["guard", "attack", "heavy"] as const)
    expect(playRound(duel, player)?.orders.opponent).toBe(choice)
  expect(resolveRound(duel, { player: "heavy", opponent: "attack" })?.strikes[0]?.result).toBe("miss")
  for (const shooter of ["player", "opponent"] as const) {
    const rival = shooter === "player" ? "opponent" : "player"
    const result = resolveRound(
      duel,
      shooter === "player" ? { player: "heavy", opponent: "guard" } : { player: "guard", opponent: "heavy" },
    )
    expect(result?.strikes).toEqual([{ shooter, result: "break" }])
    expect(result?.next.fighters[shooter].hits).toBe(1)
    expect(result?.next.fighters[rival]).toEqual({ aim: 1, guards: 1, hits: 0 })
    expect(result?.next.lastHeavy).toBe(shooter === "player")
  }
})

it("matches exact Auto odds against seeded play for every policy and style", () => {
  const opponent = { strength: 58, evasion: 54 }
  for (const profile of profiles) {
    const odds = duelOdds(stats, opponent, profile)
    expect(odds.win + odds.draw + odds.loss).toBeCloseTo(1, 10)
    const actual = { player: 0, opponent: 0, draw: 0 }
    for (let seed = 0; seed < 10000; seed++) actual[finishDuel(startDuel(stats, opponent, seed, profile))]++
    expect(Math.abs(odds.win - actual.player / 10000)).toBeLessThan(0.02)
    expect(Math.abs(odds.draw - actual.draw / 10000)).toBeLessThan(0.01)
  }
})
