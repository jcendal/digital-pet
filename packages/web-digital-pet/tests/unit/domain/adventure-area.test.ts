import { expect, it } from "bun:test"
import { accuracy, playRound, startDuel } from "@jcendal/digital-pet-core/domain/adventure-duel.ts"
import { duelOdds } from "@jcendal/digital-pet-core/domain/adventure-duel-odds.ts"
import { drawAreas, duelBonus, precision } from "../../../src/domain/adventure/area.ts"
import { checkRoundState } from "../../../src/domain/adventure/round-state.ts"

it("offers each of the twelve ordered pairs without replacement", () => {
  const pairs = new Set<string>()
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 3; j++) {
      const rolls = [(i + 0.5) / 4, (j + 0.5) / 3]
      const [a, b] = drawAreas(() => rolls.shift() ?? -1)
      expect(a).not.toBe(b)
      pairs.add([a, b].join("/"))
    }
  expect(pairs.size).toBe(12)
})
it("applies the attribute cycle independently of the field and the fighter's side", () => {
  const vaccine = "3-001",
    virus = "3-002",
    data = "3-009"
  for (const [a, b] of [
    [vaccine, virus],
    [virus, data],
    [data, vaccine],
  ] as const) {
    expect(duelBonus(a, b)).toBeUndefined()
    expect(duelBonus(a, b, "neutral")).toEqual({ player: 4, opponent: 0 })
    expect(duelBonus(b, a, "neutral")).toEqual({ player: 0, opponent: 4 })
  }
  expect(duelBonus(vaccine, virus, "virus")).toEqual({ player: 4, opponent: 2 })
  expect(duelBonus(vaccine, "3-003", "vaccine")).toEqual({ player: 2, opponent: 2 })
  expect(duelBonus("1-001", "3-006", "neutral")).toEqual({ player: 0, opponent: 0 })
  expect(precision(vaccine, virus, "vaccine", 2)).toEqual({ advantage: 4, field: 2, defense: 16, total: 22 })
})
it("keeps the prices, saved rounds and guard stacks consistent with the boosted duel", () => {
  const stats = { strength: 50, evasion: 50 }
  const bonus = duelBonus("3-001", "3-002", "vaccine")
  const base = duelOdds(stats, stats)
  const boosted = duelOdds(stats, stats, undefined, bonus)
  expect(boosted.win).toBeGreaterThan(base.win)
  expect(duelOdds(stats, stats)).toEqual(base)
  const duel = startDuel(stats, stats, 42, undefined, bonus)
  expect(duel.chance.player).toBeCloseTo(0.56)
  const step = playRound(duel, "guard")
  if (!step) throw new Error("Missing guard")
  const saved = { state: step.next, history: ["guard"] as const, last: step, auto: false }
  checkRoundState(saved, stats, stats, undefined, bonus)
  expect(() => checkRoundState(saved, stats, stats)).toThrow()
  expect(accuracy(duel.chance.player, step.next.fighters.player.aim, false)).toBeCloseTo(0.64)
  expect(playRound(step.next, "attack")?.next.fighters.player.aim).toBe(0)
  const capped = startDuel({ ...stats, strength: 100 }, { ...stats, evasion: 40 }, 42, undefined, bonus)
  expect(capped.chance.player).toBe(0.95)
  expect(accuracy(capped.chance.player, 2, true)).toBeCloseTo(0.76)
})
