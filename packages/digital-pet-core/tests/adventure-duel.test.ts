import { expect, it } from "bun:test"
import {
  accuracy,
  autoOrder,
  type Duel,
  finishDuel,
  type Order,
  playRound,
  resolveRound,
  startDuel,
} from "../src/domain/adventure-duel.ts"
import { duelOdds } from "../src/domain/adventure-duel-odds.ts"

const stats = { strength: 50, evasion: 50 }
const fresh = (seed = 3) => startDuel(stats, stats, seed)
const round = (state: Duel, player: Order, opponent: Order) => {
  const exchange = resolveRound(state, { player, opponent })
  if (!exchange) throw new Error("Rejected round")
  return exchange
}
it("spends exactly two defenses and consumes aim even on a block or miss", () => {
  const both = round(fresh(), "guard", "guard")
  expect(both.strikes).toEqual([])
  expect(both.next).toMatchObject({ attempts: 0, round: 2 })
  const defended = round(both.next, "guard", "attack")
  expect(defended.strikes).toEqual([{ shooter: "opponent", result: "blocked" }])
  expect(defended.next.fighters.player).toEqual({ aim: 2, guards: 0, hits: 0 })
  expect(defended.next.fighters.opponent.aim).toBe(0)
  expect(playRound(defended.next, "guard")).toBeNull()
  expect(accuracy(0.88, 2, false)).toBe(0.95)
  expect(accuracy(0.88, 2, true)).toBe(0.76)
  expect(accuracy(0.05, 0, true)).toBe(0.05)
  expect(accuracy(0.5, 2, false)).toBeCloseTo(0.66)
  const blocked = round(defended.next, "attack", "guard")
  expect(blocked.next.fighters.player).toEqual({ aim: 0, guards: 0, hits: 0 })
  expect(blocked.next.attempts).toBe(2)
})
it("only a successful heavy pierces and orders do not influence opponent choices", () => {
  for (const seed of [3, 4]) {
    const start = fresh(seed)
    const rival = autoOrder(start, "opponent")
    expect(rival).toBe("guard")
    for (const order of ["guard", "heavy", "attack"] as const)
      expect(playRound(start, order)?.orders.opponent).toBe(rival)
    const result = round(start, "heavy", "guard")
    expect(result.strikes[0]?.result).toBe(seed === 3 ? "break" : "miss")
    expect(result.next.fighters.player.hits).toBe(Number(seed === 3))
    expect(result.next.fighters.opponent).toEqual({ aim: 1, hits: 0, guards: 1 })
  }
})
it("honors initiative and checks victory before the last-attempt draw", () => {
  const tied = {
    ...fresh(9),
    fighters: { player: { aim: 0, hits: 2, guards: 0 }, opponent: { aim: 0, hits: 2, guards: 0 } },
  }
  for (const first of ["opponent", "player"] as const) {
    for (const attempts of [22, 23]) {
      const exchange = round({ ...tied, first, attempts }, "attack", "attack")
      expect(exchange.next.outcome).toBe(first)
      expect(exchange.strikes).toHaveLength(1)
      expect(playRound(exchange.next, "auto")).toBeNull()
    }
  }
  expect(round({ ...fresh(0), attempts: 23 }, "attack", "attack").next.outcome).toBe("draw")
})
it("prices Auto by summing both initiatives and matches seeded gameplay", () => {
  for (const opponent of [stats, { strength: 68, evasion: 45 }, { strength: 0, evasion: 100 }]) {
    const odds = duelOdds(stats, opponent)
    expect(odds.win + odds.loss + odds.draw).toBeCloseTo(1, 11)
    expect(odds.loss).toBeCloseTo(duelOdds(opponent, stats).win, 11)
    const outcomes = { player: 0, opponent: 0, draw: 0 }
    for (let seed = 0; seed < 10000; seed++) outcomes[finishDuel(startDuel(stats, opponent, seed))]++
    expect(Math.abs(outcomes.player / 10000 - odds.win)).toBeLessThan(0.02)
    expect(Math.abs(outcomes.draw / 10000 - odds.draw)).toBeLessThan(0.02)
  }
})
