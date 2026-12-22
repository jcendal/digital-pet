import { expect, test } from "bun:test"
import { migrationPath } from "../../../src/domain/migrations.ts"
import { migrateTransfer } from "../../../src/domain/transfer/migrations.ts"
import { parsePetTransfer } from "../../../src/domain/transfer/protocol.ts"

test("pending upgrades run in order even when releases are skipped", () => {
  const steps = [0, 1, 2, 3, 4].map((from) => ({ from }))
  expect(migrationPath(0, 5, steps)).toEqual(steps)
  expect(migrationPath(3, 5, steps)).toEqual([{ from: 3 }, { from: 4 }])
  expect(migrationPath(5, 5, steps)).toEqual([])
  for (const source of [-1, 0.1, 6, NaN]) expect(() => migrationPath(source, 5, steps)).toThrow()
  for (const order of [
    [0, 2],
    [0, 1, 1],
    [0, 2, 1],
    [0, 1],
  ]) {
    expect(() =>
      migrationPath(
        0,
        3,
        order.map((from) => ({ from })),
      ),
    ).toThrow()
  }
})

test("legacy transfers apply only missing fields without mutating either slot", () => {
  const state = Object.freeze({ reserve: Object.freeze({ partnerId: "r" }) })
  expect(migrateTransfer(2, state)).toEqual({ reserve: { partnerId: "r", combatVictories: 0, adventureReadyAt: 0 } })
  expect(migrateTransfer(3, state)).toEqual({ reserve: { partnerId: "r", adventureReadyAt: 0 } })
  expect(migrateTransfer(4, state)).toBe(state)
  expect(() => migrateTransfer(1, state)).toThrow()
  for (const source of [undefined, 0, "2", 2.5, NaN, 5]) expect(() => migrateTransfer(source, state)).toThrow()
})

test("all historical transfer revisions survive a second import and keep explicit clocks", () => {
  const createdAt = "2026-01-02T00:00:00Z"
  const partner = {
    partnerId: "pet",
    currentNodeId: "3-001",
    createdAt,
    lastTickAt: Date.parse(createdAt),
    gauge: 20,
    isTerminal: false,
    events: [{ createdAt, currentNodeId: "3-001" }],
  }
  const reserve = {
    ...partner,
    partnerId: "rest",
    pausedAt: partner.lastTickAt,
    combatVictories: 8,
    adventureReadyAt: 123,
  }
  for (const version of [1, 2, 3, 4]) {
    const state = version === 1 ? partner : { ...partner, reserve }
    const migrated = parsePetTransfer({ version, state })
    expect(migrated).toEqual({ version: 4, state })
    expect(parsePetTransfer(migrated)).toEqual(migrated)
    if (version > 1)
      expect(() =>
        parsePetTransfer({ version, state: { ...partner, reserve: { ...reserve, adventureReadyAt: -1 } } }),
      ).toThrow()
  }
})

test("a missing first step cannot be hidden by opening a later revision", () => {
  const steps = [{ from: 1 }, { from: 2 }]
  expect(() => migrationPath(2, 3, steps)).toThrow()
  expect(() => migrationPath(3, 3, [])).toThrow()
  expect(migrationPath(2, 3, steps, 1)).toEqual([{ from: 2 }])
})

test("legacy envelopes reject unknown rules and mixed XP units before any projection", () => {
  for (const version of [1, 2, 3, 4]) {
    for (const patch of [{ rules: 3 }, { rules: 2 }, { xp: { gauge: 20 } }, { webXP: {} }]) {
      expect(() => migrateTransfer(version, patch)).toThrow()
      expect(() => migrateTransfer(version, { reserve: patch })).toThrow()
    }
  }
})
