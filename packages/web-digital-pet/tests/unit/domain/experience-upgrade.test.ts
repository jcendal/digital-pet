import { expect, it } from "bun:test"
import { switchTravelers, upgradeExperience } from "../../../src/domain/pet/experience-upgrade.ts"
import { advanceLocalPet, EXPERIENCE_INTERVAL_MS } from "../../../src/domain/pet/progress.ts"
import { applyPartnerAction } from "../../../src/domain/pet/web-experience.ts"
import { parsePetTransfer } from "../../../src/domain/transfer/protocol.ts"
import { now, partner } from "./lake-fixture.ts"

const createdAt = new Date(now).toISOString()
const legacy = {
  createdAt,
  lastTickAt: now,
  partnerId: "a",
  currentNodeId: "3-001",
  events: [{ createdAt, currentNodeId: "3-001" }],
  isTerminal: false,
  combatVictories: 4,
  adventureReadyAt: now + 3600000,
}

it("P01 converts historical units once with the same setting for both slots", () => {
  for (const [version, experienceLevel, goal] of [
    [1, undefined, 40000000],
    [2, "low", 4000000],
    [3, "normal", 20000000],
    [4, "high", 40000000],
  ] as const) {
    const state = {
      ...legacy,
      gauge: goal / 2,
      ...(experienceLevel ? { experienceLevel } : {}),
      ...(version > 1 ? { reserve: { ...legacy, partnerId: "b", gauge: goal - 1, pausedAt: now } } : {}),
    }
    const owner = parsePetTransfer({ version, state }).state
    const result = upgradeExperience({ owner }, now, false)
    if (result.kind !== "ready") throw new Error("Missing upgrade")
    expect(result.save.owner.xp).toMatchObject({ gauge: 180, passiveUsed: 0, combatVictories: 4, lastTickAt: now })
    expect(result.save.owner.adventureReadyAt).toBe(legacy.adventureReadyAt)
    if (version > 1) expect(result.save.owner.reserve?.partner.xp.gauge).toBe(359)
    expect(upgradeExperience(result.save, now + 86400000, false)).toEqual(result)
    expect(owner.gauge).toBe(goal / 2)
    const armed = advanceLocalPet(owner, now + 25 * EXPERIENCE_INTERVAL_MS, () => 0)
    expect(armed.pendingEvolution?.opponentNodeId).toBeString()
    expect(parsePetTransfer({ version, state: armed }).state.pendingEvolution).toEqual(armed.pendingEvolution)
  }
})

it("P02 defers busy or completing saves, preserves old time and discards no earned bar", () => {
  const owner = { ...legacy, gauge: 39200000 }
  expect(upgradeExperience({ owner }, now, true).kind).toBe("deferred")
  expect(upgradeExperience({ owner }, now + 7200000, false)).toEqual({ kind: "deferred", reason: "evolution" })
  expect(upgradeExperience({ owner: { ...owner, gauge: 40000000 } }, now, false).kind).toBe("deferred")
  const trip = {
    id: "travel",
    nodeId: owner.currentNodeId,
    regionId: "digital-ocean",
    running: false,
    elapsedMs: 0,
    lastTickAt: now,
    nextEventAt: 42000,
    sequence: 1,
    collected: 0,
    victories: 0,
    status: "travel" as const,
  }
  expect(upgradeExperience({ owner, trip }, now, false)).toEqual({ kind: "deferred", reason: "travel" })
  expect(
    upgradeExperience(
      { owner: { ...owner, reserve: { ...owner, partnerId: "b", adventure: trip, pausedAt: now } } },
      now,
      false,
    ).kind,
  ).toBe("deferred")
  expect(upgradeExperience({ owner: { ...owner, gauge: 0 } }, now + 7200000, false)).toMatchObject({
    save: { owner: { xp: { gauge: 7, lastTickAt: now + 7200000 } } },
  })
  expect(upgradeExperience({ owner: { ...owner, gauge: 0, isTerminal: true } }, now + 86400000, false)).toMatchObject({
    save: { owner: { xp: { gauge: 0, lastTickAt: now + 86400000 } } },
  })
})

it("F12 activates a reserve crossing without charging rest time or replacing the principal", () => {
  const principal = upgradeExperience({ owner: { ...legacy, gauge: 0 } }, now, false)
  if (principal.kind !== "ready") throw new Error("Missing upgrade")
  const reserve = partner(359)
  const credit = applyPartnerAction(reserve, reserve, { kind: "social", amount: 5 }, now, () => 0)
  if (!credit) throw new Error("Missing award")
  const save = { owner: { ...principal.save.owner, reserve: { partner: credit.partner, pausedAt: now } } }
  const switched = switchTravelers(save, 0, now + 86400000)
  expect(switched?.owner.xp).toMatchObject({
    gauge: 360,
    passiveUsed: 0,
    lastTickAt: now + 86400000,
    completion: { trial: "queued" },
  })
  expect(switched?.owner.reserve?.partner.partnerId).toBe("a")
  expect(switched?.owner.reserve?.partner.xp.passiveUsed).toBe(60)
  expect(switchTravelers(save, 1, now)).toBeNull()
  if (switched) expect(switchTravelers(switched, 1, now + 86400001)).toBeNull()
})

it("protects the owner and reserve from malformed XP, mixed units and future rules", () => {
  const valid = { ...legacy, gauge: 20_000_000 }
  const reserve = { ...valid, partnerId: "reserve", pausedAt: now }
  for (const patch of [
    { rules: 3 },
    { rules: 2 },
    { xp: { gauge: 5 } },
    { lastTickAt: -1 },
    ...[undefined, NaN, Infinity, -1, 0.2, 300_000_001].map((gauge) => ({ gauge })),
  ]) {
    for (const owner of [
      { ...valid, ...patch },
      { ...valid, reserve: { ...reserve, ...patch } },
    ]) {
      const initial = structuredClone(owner)
      expect(() => upgradeExperience({ owner: owner as typeof valid }, now, false)).toThrow()
      expect(owner).toEqual(initial)
    }
  }
  const upgraded = upgradeExperience({ owner: { ...valid, reserve } }, now, false)
  if (upgraded.kind !== "ready" || !upgraded.save.owner.reserve) throw new Error("Missing team")
  const owner = upgraded.save.owner
  const rest = upgraded.save.owner.reserve
  for (const patch of [
    { rules: 3 },
    { gauge: 5 },
    { xp: { ...owner.xp, gauge: -1 } },
    { xp: { ...owner.xp, gauge: 361 } },
  ]) {
    for (const broken of [
      { ...owner, ...patch },
      { ...owner, reserve: { ...rest, partner: { ...rest.partner, ...patch } } },
    ]) {
      expect(() => upgradeExperience({ owner: broken as typeof owner }, now, false)).toThrow()
    }
  }
})

it("local conversion keeps long histories without the transfer cap", () => {
  const events = Array.from({ length: 300 }, () => ({ ...legacy.events[0] }))
  const owner = { ...legacy, gauge: 20_000_000, events }
  const result = upgradeExperience({ owner }, now, false)
  if (result.kind !== "ready") throw new Error("Missing upgrade")
  expect(result.save.owner.events).toEqual(events)
  expect(result.save.owner.xp.gauge).toBe(180)
  expect(() => parsePetTransfer({ version: 4, state: owner })).toThrow()
})
