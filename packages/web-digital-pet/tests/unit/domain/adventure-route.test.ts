import { expect, it } from "bun:test"
import { DIGIMON_CATALOG } from "@jcendal/digital-pet-core/data/catalog.ts"
import { battlePrice } from "@jcendal/digital-pet-core/domain/adventure-rewards.ts"
import {
  availableOptions,
  proposeRoute,
  type RouteInput,
  type RoutePlan,
} from "@jcendal/digital-pet-core/domain/adventure-route.ts"
import { combatOdds } from "@jcendal/digital-pet-core/domain/combat-odds.ts"
import { DEFAULT_WORLD_VISIT } from "@jcendal/digital-pet-fields/application/world.ts"
import { REGIONS } from "@jcendal/digital-pet-fields/data/regions.ts"
import { previewTrip, regionalSlots, regionInput } from "../../../src/domain/adventure/preview.ts"
import { node, partner, seeded } from "./lake-fixture.ts"

const audit = (input: RouteInput, plan: RoutePlan) => {
  const { stops } = plan
  const expected = { easy: 5, medium: 7, hard: 9 }[input.difficulty]
  if (stops.length !== expected * 2 + 2 || stops.filter((s) => s.options.length >= 2).length !== expected)
    throw new Error("Fork count")
  const odds = (id: string) => (input.odds ?? combatOdds)(input.partner.combatStats, node(id).combatStats)
  let previous = new Set<string>()
  let cap = 1
  const final = stops.at(-1)?.options[0]
  if (
    final?.kind !== "fight" ||
    final.role !== plan.finale ||
    (final.role === "boss" && final.nodeId !== input.bosses[input.slot]?.id)
  )
    throw new Error("Finale")
  const floor = odds(final.nodeId).win
  const local = new Set(input.residents.map((n) => n.id))
  for (const stop of stops) {
    const fights = stop.options.filter((o) => o.kind === "fight")
    for (const o of fights) {
      if (previous.has(o.nodeId)) throw new Error("Adjacent repeats")
      const p = odds(o.nodeId).win
      if (
        o.role !== "boss" &&
        (!local.has(o.nodeId) ||
          p < floor ||
          o.nodeId === input.partner.id ||
          input.bosses.some((b) => b.id === o.nodeId))
      )
        throw new Error("Pool violation")
      if (stop.kind === "fixed" || stop.kind === "elite" || stop.kind === "final") {
        if (p > cap) throw new Error("Inverted main path")
        cap = p
      }
    }
    if (fights.length === 2) {
      const [left, right] = fights.map((f) => odds(f.nodeId))
      if (
        !left ||
        !right ||
        left.win - right.win < 0.07 ||
        battlePrice(left).win >= battlePrice(right).win ||
        battlePrice(left).mean >= battlePrice(right).mean
      )
        throw new Error("Inverted fork")
    }
    if (fights.length && fights.length === stop.options.length) previous = new Set()
    for (const option of fights) previous.add(option.nodeId)
  }
}

it("F01, F02, F15, X16 keeps every regional slot playable with three seeds", () => {
  for (const seed of [1, 17, 93]) {
    let tested = 0,
      localFallback = 0,
      guardians = 0
    for (const form of DIGIMON_CATALOG.nodes) {
      if (!form.stage) continue
      const pet = partner(0, form.id)
      for (const region of REGIONS)
        for (const slot of [0, 1] as const) {
          const input = regionInput(pet, region.id, slot)
          const result = proposeRoute(input, seeded(seed))
          tested++
          if (result.kind === "unavailable") throw new Error(`${form.id} ${region.id} ${slot} ${result.reason}`)
          audit(input, result.plan)
          if (result.plan.finale === "guardian") guardians++
          else if (result.plan.extreme) localFallback++
          if (result.plan.extreme) {
            const explicit = proposeRoute(input, seeded(seed), "boss")
            if (explicit.kind !== "ready" || explicit.plan.finale !== "boss") throw new Error("Missing regional boss")
            audit(input, explicit.plan)
          }
        }
    }
    expect(tested).toBe(12980)
    expect(guardians).toBeGreaterThan(0)
    expect(localFallback).toBe(192)
  }
}, 30000)

it("prices a local lake preview without starting a cooldown, filters effects and respects old stars", () => {
  const pet = partner()
  const preview = previewTrip(pet, DEFAULT_WORLD_VISIT, 0, "recommended", seeded(17))
  if (preview.kind !== "ready") throw new Error("Missing lake")
  expect(preview.plan.finale).toBe("boss")
  expect(pet.adventureReadyAt).toBeUndefined()
  expect(
    regionalSlots("digital-ocean", [{ regionId: "digital-ocean", nodeId: "6-095", defeatedAt: "2026-01-01" }]),
  ).toEqual([
    { slot: 1, earned: false },
    { slot: 0, earned: true },
  ])
  for (const stop of preview.plan.stops.filter((s) => s.kind === "cache")) {
    expect(availableOptions(stop, { shield: true, boostRemaining: 0 }).map((o) => o.kind)).toEqual(["data", "boost"])
  }
})
