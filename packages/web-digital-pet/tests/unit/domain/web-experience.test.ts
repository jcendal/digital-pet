import { expect, it } from "bun:test"
import { retryTrial, settleClock } from "@jcendal/digital-pet-core/domain/experience.ts"
import { DIGIMON_STAGES } from "@jcendal/digital-pet-core/domain/stage.ts"
import {
  applyPartnerAction,
  WEB_EXPERIENCE as policy,
  quoteSocialWin,
  tickPartner,
  type WebPartner,
} from "../../../src/domain/pet/web-experience.ts"
import { now, partner } from "./lake-fixture.ts"

const act = (pet: WebPartner, action: Parameters<typeof applyPartnerAction>[2], at = now) => {
  const result = applyPartnerAction(pet, pet, action, at, () => 0.55)
  if (!result) throw new Error("Action rejected")
  return result
}
const tick = policy.intervalMs
const year = 365 * 24 * 3600000
it("X01–04 caps lifetime credit, consumes blocked intervals and ignores rollback", () => {
  const full = tickPartner(partner(), now + 15 * tick + 33)
  expect(full.xp).toMatchObject({ gauge: 72, passiveUsed: 72, lastTickAt: now + 15 * tick })
  const lost = act(full, { kind: "penalty", amount: 9 }, now + 15 * tick + 33).partner
  expect(tickPartner(structuredClone(lost), now + year).xp).toMatchObject({ gauge: 63, passiveUsed: 72 })
  expect(tickPartner(partner(354), now + tick).xp).toMatchObject({ gauge: 356, passiveUsed: 2 })
  expect(tickPartner(partner(359), now + tick).xp).toMatchObject({ gauge: 359, passiveUsed: 0 })
  for (const stage of DIGIMON_STAGES) {
    const goal = policy.goals[stage]
    const first = settleClock(partner().xp, stage, policy, now + tick + 123)
    expect(first.gauge).toBe(policy.ticks[stage])
    expect(settleClock(first, stage, policy, now)).toBe(first)
    expect(settleClock(first, stage, policy, now + 2 * tick - 1)).toBe(first)
    expect(settleClock(first, stage, policy, now + year).gauge).toBe(goal / 5)
    expect(settleClock(partner(Math.floor(goal * 0.99) - 1).xp, stage, policy, now + year).gauge).toBe(
      Math.floor(goal * 0.99),
    )
  }
})
it("X05–07 gates care by interaction revision, pile, origin and food availability", () => {
  const egg = { ...partner(99, "0-001"), originEggId: "aquatic" }
  const hatched = act(egg, { kind: "stroke" }, now + year)
  expect(hatched.partner).toMatchObject({
    currentNodeId: "1-016",
    xp: { gauge: 0, passiveUsed: 0, lastTickAt: now + year },
  })
  expect(applyPartnerAction(hatched.partner, egg, { kind: "stroke" }, now + year, () => 0)).toBeNull()
  const apple = { ...partner(354), food: { kind: "available" as const } }
  const fed = act(apple, { kind: "food" }, now + tick)
  expect(fed.receipt).toMatchObject({ passive: 2, applied: 3, after: 359 })
  expect(applyPartnerAction(fed.partner, fed.partner, { kind: "food" }, now + tick, () => 0)).toBeNull()
  expect(act(fed.partner, { kind: "data", amount: 4 }, now + tick).partner.xp.gauge).toBe(3)
  const dirty = { ...partner(), hygiene: { poops: [1], nextAt: null, happyUntil: 0 } }
  const clean = { kind: "clean" as const, pile: 1 }
  const cleaned = act(dirty, clean).partner
  expect(cleaned.xp.gauge).toBe(3)
  expect(applyPartnerAction(cleaned, cleaned, clean, now, () => 0)).toBeNull()
})
it("X08–12 carries once and permits another evolution on the same journey", () => {
  for (const [amount, carry] of [
    [12, 0],
    [32, 20],
    [48, 36],
  ] as const) {
    const before = partner(348)
    const evolved = act(before, { kind: "adventure", amount })
    expect(evolved.partner).toMatchObject({
      currentNodeId: "4-054",
      partnerId: before.partnerId,
      xp: { gauge: carry, combatVictories: 0, passiveUsed: 0 },
    })
    expect(evolved.receipt).toMatchObject({ applied: amount, spentGoals: 360, changes: [{ carried: carry }] })
    const next = act(evolved.partner, { kind: "data", amount: 480 - carry })
    expect(next.partner.events).toHaveLength(3)
    expect(next.partner.xp.gauge).toBe(0)
  }
})
it("X11 holds the bar and checks the actual care and victory predicates", () => {
  const initial = partner(479, "4-049")
  const dirty = {
    ...initial,
    xp: { ...initial.xp, combatVictories: 4 },
    hygiene: { poops: [1, 2, 3], nextAt: null, happyUntil: 0 },
  }
  const waiting = act(dirty, { kind: "data", amount: 4 }).partner
  expect(waiting.xp).toMatchObject({ gauge: 480, excess: 3, completion: { source: "data", trial: "none" } })
  expect(() => act(waiting, { kind: "penalty", amount: 4 })).toThrow()
  expect(act(waiting, { kind: "adventure", amount: 10 }).partner).toMatchObject({
    currentNodeId: "5-101",
    xp: { gauge: 13 },
  })
  expect(act(waiting, { kind: "clean", pile: 1 }).partner).toMatchObject({ currentNodeId: "5-121", xp: { gauge: 6 } })
})
it("F11 keeps trial excess on defeat, requires explicit draw retry and only gates a Social crossing", () => {
  const initial = partner(359)
  const queued = act({ ...initial, xp: { ...initial.xp, passiveUsed: 72 } }, { kind: "social", amount: 8 }).partner
  expect(queued.xp.completion?.trial).toBe("queued")
  const draw = act(queued, { kind: "trial", outcome: "draw" }).partner
  expect(draw.xp.completion?.trial).toBe("retry")
  expect(applyPartnerAction(draw, draw, { kind: "trial", outcome: "player" }, now, () => 0)).toBeNull()
  const lost = act({ ...draw, xp: retryTrial(draw.xp) }, { kind: "trial", outcome: "opponent" }).partner
  expect(lost.xp).toMatchObject({ gauge: 324, held: 7, passiveUsed: 72, excess: 0 })
  expect(act(lost, { kind: "adventure", amount: 40 }).partner.xp.gauge).toBe(11)
  const nearly = act(partner(350), { kind: "social", amount: 9 }).partner
  expect(act({ ...nearly, food: { kind: "available" } }, { kind: "food" }).partner.xp.gauge).toBe(2)
})
it("F13–14 distinguishes a won trial awaiting conditions from mastery", () => {
  const pet = partner(479, "4-049")
  const queued = act(
    { ...pet, xp: { ...pet.xp, combatVictories: 3 }, hygiene: { poops: [1, 2, 3], nextAt: null, happyUntil: 0 } },
    { kind: "social", amount: 2 },
  ).partner
  const won = act(queued, { kind: "trial", outcome: "player" }).partner
  expect(won.xp).toMatchObject({ combatVictories: 4, completion: { trial: "won" } })
  expect(act(structuredClone(won), { kind: "adventure", amount: 5 }).partner.currentNodeId).toBe("5-101")
  const final = partner(839, "7-001")
  expect(act(final, { kind: "social", amount: 5 }).partner.xp).toMatchObject({ gauge: 4, mastery: 1 })
})
it("applies a shared rolling cap and expires only the oldest win", () => {
  const one = quoteSocialWin(partner(), "5-082", [], now)
  const two = quoteSocialWin(partner(), "5-082", one.credits, now + 1)
  expect([one.amount, two.amount]).toEqual([10, 10])
  expect(quoteSocialWin(partner(), "5-082", two.credits, now + 2).amount).toBe(0)
  expect(quoteSocialWin(partner(), "5-082", two.credits, now + 86400000).amount).toBe(10)
})
