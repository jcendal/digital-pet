import { expect, it } from "bun:test"
import { DIGIMON_CATALOG } from "@jcendal/digital-pet-core/data/catalog.ts"
import { FUSIONS, fusionFor, fusionOnly } from "@jcendal/digital-pet-core/domain/fusion.ts"
import { DEFAULT_WORLD_VISIT } from "@jcendal/digital-pet-fields/application/world.ts"
import { evolutionRoutes, freshRoutes } from "../../../src/domain/pet/evolution-routes.ts"
import type { JourneyOwner } from "../../../src/domain/pet/experience-upgrade.ts"
import { fuse } from "../../../src/domain/pet/fusion.ts"
import { applyPartnerAction } from "../../../src/domain/pet/web-experience.ts"
import { teamView } from "../../../src/domain/pet/web-team.ts"
import { journeySnapshot } from "../../../src/domain/transfer/journey-reader.ts"
import { parsePortableSave } from "../../../src/domain/transfer/protocol.ts"
import { node, now, partner } from "./lake-fixture.ts"

const sample = (id: string, gauge: number): JourneyOwner => {
  const other = fusionFor(id)?.other
  if (!other) throw new Error(id)
  const retired = partner(0, other)
  return {
    ...partner(gauge, id),
    worldVisit: DEFAULT_WORLD_VISIT,
    teamRevision: 5,
    bossVictories: [],
    socialCredits: [],
    retiredPartners: [
      { partnerId: "past", events: retired.events, createdAt: retired.createdAt, retiredAt: retired.createdAt },
    ],
  }
}

it("keeps all ten exclusive results out of solo routes", () => {
  const solo = new Set(
    DIGIMON_CATALOG.nodes.flatMap((n) =>
      ([1, 2, 3] as const).flatMap((version) => evolutionRoutes(n, { ...freshRoutes(), version }).map((r) => r.id)),
    ),
  )
  expect(FUSIONS.filter((p) => fusionOnly(p.result))).toHaveLength(10)
  for (const recipe of FUSIONS) expect(solo.has(recipe.result)).toBe(!recipe.exclusive)
})

it("requires the other Dex registration and 80% of the current gauge in both directions of all ten pairs", () => {
  for (const recipe of FUSIONS)
    for (const id of recipe.parents) {
      const threshold = node(id).stage === 4 ? 384 : 576
      const owner = sample(id, threshold)
      const intent = { ...owner, target: recipe.result }
      expect(fuse({ owner: sample(id, threshold - 1) }, intent, now)).toBeNull()
      expect(fuse({ owner: { ...owner, retiredPartners: [] } }, intent, now)).toBeNull()
      const next = fuse({ owner }, intent, now)
      if (!next) throw new Error(id)
      expect(next.owner.currentNodeId).toBe(recipe.result)
      expect(next.owner.partnerId).toBe(owner.partnerId)
      expect(next.owner.xp.gauge).toBe(0)
      expect(next.owner.events.at(-1)?.fusionPartner).toBe(fusionFor(id)?.other)
      expect(teamView(next, next.reveal)).toMatchObject({ currentNodeId: id, gauge: threshold, events: owner.events })
      expect(fuse(next, intent, now)).toBeNull()
      const snapshot = journeySnapshot(next)
      expect(parsePortableSave(JSON.parse(JSON.stringify(snapshot)))).toEqual(snapshot)
      expect(() => parsePortableSave({ ...snapshot, version: 6 })).toThrow()
    }
})

it("preserves the entire reserve and surplus, rejects stale, mismatched and pending trial commands", () => {
  const base = sample("6-028", 576)
  const owner = {
    ...base,
    retiredPartners: [],
    reserve: { partner: { ...partner(120, "6-038"), partnerId: "reserve" }, pausedAt: now },
    xp: { ...base.xp, held: 4 },
  }
  const intent = { ...owner, target: "7-033" }
  for (const patch of [{ revision: 3 }, { teamRevision: 1 }, { partnerId: "wrong" }, { target: "7-032" }])
    expect(fuse({ owner }, { ...intent, ...patch }, now)).toBeNull()
  expect(fuse({ owner: { ...owner, xp: { ...owner.xp, gauge: 575, mastery: 1 } } }, intent, now)).toBeNull()
  expect(
    fuse({ owner: { ...owner, xp: { ...owner.xp, completion: { source: "social", trial: "queued" } } } }, intent, now),
  ).toBeNull()
  const next = fuse({ owner }, intent, now)
  if (!next) throw new Error("Missing fusion")
  expect(next.owner.reserve).toEqual(owner.reserve)
  expect(next.owner.xp.gauge).toBe(4)
  const snapshot = JSON.parse(JSON.stringify(journeySnapshot(next)))
  expect(parsePortableSave(snapshot)).toEqual(snapshot)
  snapshot.state.events.at(-1).fusionPartner = "6-041"
  expect(() => parsePortableSave(snapshot)).toThrow()
})

it("reserves either a branching form or a terminal, keeping the overflow exactly once", () => {
  for (const id of ["4-038", "6-030"]) {
    const owner = { ...sample(id, id === "4-038" ? 479 : 719), routes: freshRoutes() }
    const reserved = applyPartnerAction(owner, owner, { kind: "reserveFusion" }, now, Math.random)?.partner
    if (!reserved) throw new Error(id)
    const full = applyPartnerAction(reserved, reserved, { kind: "data", amount: 12 }, now, Math.random)?.partner
    if (!full) throw new Error(id)
    expect(full.currentNodeId).toBe(id)
    expect(full.xp.excess).toBe(11)
    const saved = { owner: { ...owner, ...full } }
    const file = journeySnapshot(saved)
    expect(parsePortableSave(file)).toEqual(file)
    const target = fusionFor(id)?.result
    if (!target) throw new Error(id)
    const result = fuse(saved, { ...saved.owner, target }, now)
    expect(result?.owner.xp.gauge).toBe(11)
    expect(result?.owner.routes).toEqual(freshRoutes())
    const released = applyPartnerAction(full, full, { kind: "releaseFusion" }, now, () => 0)?.partner
    expect(released?.xp.gauge).toBe(11)
    expect(released?.xp.completion).toBeUndefined()
    expect(released?.xp.mastery).toBe(id === "4-038" ? 0 : 1)
  }
})

it("never loses a reserved fusion to a full second gauge", () => {
  for (const id of ["4-038", "6-030"]) {
    const base = sample(id, id === "4-038" ? 480 : 720)
    const owner = {
      ...base,
      routes: { ...freshRoutes(), fusion: true as const },
      xp: { ...base.xp, completion: { source: "adventure" as const, trial: "none" as const }, excess: 855 },
    }
    const target = fusionFor(id)?.result
    if (!target) throw new Error(id)
    const result = fuse({ owner }, { ...owner, target }, now)
    if (!result) throw new Error(id)
    const file = journeySnapshot(result)
    expect(parsePortableSave(file)).toEqual(file)
    expect(result.owner.xp).toMatchObject(
      id === "4-038" ? { gauge: 600, excess: 255, completion: { source: "carry" } } : { gauge: 15, mastery: 1 },
    )
  }
})

it("never rolls an exclusive result from legacy XP or a tracked route, including the last point", () => {
  for (const id of ["6-091", "6-143", "4-038", "4-116", "4-005", "4-059", "4-118"]) {
    const goal = node(id).stage === 4 ? 480 : 720
    for (const version of [undefined, 1, 2, 3] as const) {
      const pet = { ...partner(goal - 1, id), ...(version ? { routes: { ...freshRoutes(), version } } : {}) }
      const target = goal === 480 ? "5-105" : "7-032"
      expect(applyPartnerAction(pet, pet, { kind: "follow", target }, now, Math.random)).toBeNull()
      for (const draw of [0, 0.5, 0.99999]) {
        const next = applyPartnerAction(pet, pet, { kind: "data", amount: 2 }, now, () => draw)?.partner
        if (!next) throw new Error(id)
        expect(fusionOnly(next.currentNodeId)).toBe(false)
        if (goal === 720) expect(next.xp).toMatchObject({ mastery: 1, gauge: 1 })
      }
    }
  }
})

it("converts old marked routes to releasable holds without granting a missing registration", () => {
  for (const id of ["4-038", "4-116", "6-091", "6-143"]) {
    const target = fusionFor(id)?.result
    if (!target) throw new Error(id)
    for (const version of [1, 2, 3] as const) {
      const owner = { ...sample(id, 400), retiredPartners: [], routes: { ...freshRoutes(), version, target } }
      const saved = parsePortableSave({ version: version + 5, state: owner })
      expect(saved).toEqual({ version: 8, state: { ...owner, routes: { ...freshRoutes(), version, fusion: true } } })
      expect(parsePortableSave(saved)).toEqual(saved)
      if (saved.version !== 8) throw new Error(id)
      const held = saved.state
      expect(fuse({ owner: held }, { ...held, target }, now)).toBeNull()
      expect(applyPartnerAction(held, held, { kind: "releaseFusion" }, now, Math.random)?.partner.routes).toEqual({
        ...freshRoutes(),
        version,
      })
    }
  }
})

it("drops only obsolete non-parent targets and refuses unrelated targets", () => {
  for (const id of ["4-005", "4-059", "4-118"]) {
    const routes = { ...freshRoutes(), version: 2 as const, care: 4 }
    const owner = { ...sample("4-038", 200), ...partner(200, id), routes }
    const input = { version: 7, state: { ...owner, routes: { ...routes, target: "5-105" } } }
    expect(parsePortableSave(input)).toEqual({ version: 7, state: owner })
    expect(() =>
      parsePortableSave({ ...input, state: { ...input.state, routes: { ...routes, target: "7-032" } } }),
    ).toThrow()
  }
})

it("preserves a full gauge awaiting the old Omegamon goals, then settles surplus once on release", () => {
  const base = sample("6-143", 720)
  const state = {
    ...base,
    routes: freshRoutes(),
    xp: { ...base.xp, excess: 11, completion: { source: "adventure", trial: "none" } },
  }
  const save = parsePortableSave({ version: 8, state })
  if (save.version !== 8) throw new Error("Missing hold")
  expect(save.state.routes?.fusion).toBe(true)
  expect(save.state.xp).toEqual(state.xp)
  const released = applyPartnerAction(save.state, save.state, { kind: "releaseFusion" }, now, Math.random)?.partner
  expect(released?.xp).toMatchObject({ mastery: 1, gauge: 11, excess: 0 })
})
