import { expect, it } from "bun:test"
import { DIGIMON_CATALOG } from "@jcendal/digital-pet-core/data/catalog.ts"
import { battlePrice } from "@jcendal/digital-pet-core/domain/adventure-rewards.ts"
import {
  availableOptions,
  expeditionRoute,
  linkedFork,
  proposeRoute,
  type RouteInput,
  type RoutePlan,
  routeLanes,
} from "@jcendal/digital-pet-core/domain/adventure-route.ts"
import { combatOdds } from "@jcendal/digital-pet-core/domain/combat-odds.ts"
import { DEFAULT_WORLD_VISIT } from "@jcendal/digital-pet-fields/application/world.ts"
import { REGIONS } from "@jcendal/digital-pet-fields/data/regions.ts"
import { drawTrip, previewTrip, regionalSlots, regionInput } from "../../../src/domain/adventure/preview.ts"
import { node, partner, seeded } from "./lake-fixture.ts"

const audit = (input: RouteInput, plan: RoutePlan) => {
  const { stops } = plan
  const expected = { easy: 5, medium: 7, hard: 9 }[input.difficulty]
  if (stops.length !== expected * 2 + 2 || stops.filter((s) => s.options.length >= 2).length !== expected)
    throw new Error("Fork count")
  const odds = (id: string) =>
    input.odds?.(input.partner, node(id)) ?? combatOdds(input.partner.combatStats, node(id).combatStats)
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

// One partner per stage exercises both boss slots and the weak-partner fallback.
// Run the complete catalog audit when editing routes, stats or regional data.
const fullCatalog = process.env.WEB_ROUTE_CATALOG === "all"
const forms = fullCatalog
  ? DIGIMON_CATALOG.nodes.filter((form) => form.stage)
  : ["1-016", "2-001", "3-001", "4-054", "5-082", "6-095", "7-001"].map(node)

it("keeps both slots playable in every region across stages and seeds", () => {
  for (const seed of [1, 17, 93]) {
    let localFallback = 0
    let guardians = 0
    for (const form of forms) {
      const pet = partner(0, form.id)
      for (const region of REGIONS)
        for (const slot of [0, 1] as const) {
          const input = regionInput(pet, region.id, slot)
          const result = proposeRoute(input, seeded(seed))
          if (result.kind === "unavailable") throw new Error(`${form.id} ${region.id} ${slot} ${result.reason}`)
          audit(input, result.plan)
          const run = expeditionRoute(input, seeded(seed), seed === 17 ? "boss" : "reward")
          if (run.kind !== "ready") throw new Error("Missing expedition")
          for (const [i] of run.plan.stops.entries()) {
            const fork = linkedFork(run.plan, i)
            if (!fork) continue
            for (const [lane, option] of fork.options.entries()) {
              const paths = routeLanes(run.plan, i, { lives: 2, boostRemaining: 1 }, { option })
              const lost = routeLanes(run.plan, i, { lives: 1, boostRemaining: 1 }, { option, shieldUsed: true })
              if (lost[lane]?.option.kind !== paths[lane]?.option.kind) throw new Error("Supply changed after defeat")
              if (
                paths.filter((p) => p.reachable).length !== 1 ||
                !paths[lane]?.reachable ||
                paths[lane]?.option.kind === "shield"
              )
                throw new Error("Dead end or crossed path")
            }
          }
          if (result.plan.finale === "guardian") {
            guardians++
            const explicit = proposeRoute(input, seeded(seed), "boss")
            if (explicit.kind !== "ready" || explicit.plan.finale !== "boss") throw new Error("Missing regional boss")
            audit(input, explicit.plan)
          } else if (result.plan.extreme) localFallback++
        }
    }
    expect(guardians).toBeGreaterThan(0)
    if (fullCatalog) expect(localFallback).toBe(192)
    else expect(localFallback).toBeGreaterThan(0)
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

it("draws a single regional boss below 25%, prioritizes missing stars and otherwise ends in a chest", () => {
  const stars = [{ regionId: DEFAULT_WORLD_VISIT.regionId, nodeId: "6-095", defeatedAt: "2026-01-01" }]
  for (const [roll, expected] of [
    [0, "boss"],
    [0.249999, "boss"],
    [0.25, "reward"],
    [0.99, "reward"],
  ] as const) {
    const result = drawTrip(partner(), DEFAULT_WORLD_VISIT, stars, () => roll)
    if (result.kind !== "ready") throw new Error("Missing route")
    expect(result.plan.finale).toBe(expected)
    expect(result.plan.stops.at(-1)?.options).toEqual(
      expected === "reward" ? [{ kind: "reward" }] : [{ kind: "fight", role: "boss", nodeId: "6-001" }],
    )
  }
})

it("targets only a missing named boss for the active or reserve route without converting chests", () => {
  const tracked = {
    ...partner(0, "5-085"),
    routes: { version: 4 as const, care: 0, finales: [], wins: [], target: "6-095" },
  }
  const draw = (first: number, active = partner(), reserve?: typeof tracked, earned = false) => {
    const rolls = [first, 0.95]
    const seen = earned ? [{ regionId: DEFAULT_WORLD_VISIT.regionId, nodeId: "6-095", defeatedAt: "2026-01-01" }] : []
    const preview = drawTrip(active, DEFAULT_WORLD_VISIT, seen, () => rolls.shift() ?? 0.35, reserve)
    if (preview.kind !== "ready") throw new Error("Missing route")
    return preview.plan.stops.at(-1)?.options[0]
  }
  expect(draw(0.2)).toMatchObject({ nodeId: "6-001" })
  expect(draw(0.2, tracked)).toMatchObject({ nodeId: "5-082" })
  expect(draw(0.2, partner(), tracked)).toMatchObject({ nodeId: "5-082" })
  expect(draw(0.25, tracked)).toMatchObject({ kind: "reward" })
  expect(draw(0.2, tracked, undefined, true)).toMatchObject({ nodeId: "6-001" })
})
