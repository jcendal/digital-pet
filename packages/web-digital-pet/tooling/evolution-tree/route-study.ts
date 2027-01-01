// Compare gates offline with v3 plans and automatic duels. Hold the form
// constant and count at most one success per region per objective.
import { DIGIMON_CATALOG } from "@jcendal/digital-pet-core/data/catalog.ts"
import {
  afterFight,
  initialEffects,
  type TripEffects,
  takeSupply,
} from "@jcendal/digital-pet-core/domain/adventure-rewards.ts"
import {
  expeditionRoute,
  fullShelter,
  type RouteInput,
  type RouteOption,
  type RoutePlan,
  routeLanes,
} from "@jcendal/digital-pet-core/domain/adventure-route.ts"
import { getRegion, getRegionBosses, getRegionResidents } from "@jcendal/digital-pet-fields/application/world.ts"
import { REGIONAL_EGG_DISCOVERIES } from "@jcendal/digital-pet-fields/data/egg-discoveries.ts"
import { BOSS_CHANCE, journeyOdds } from "../../src/domain/adventure/preview.ts"
import { evolutionGraph } from "./graph.ts"

const odds = journeyOdds(3)
const samples = 64
let seed = Number(process.argv[2] ?? 481)
if (!Number.isSafeInteger(seed)) throw new Error("Expected an integer seed")
const random = () => {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
  return seed / 4294967296
}

function measure(plan: RoutePlan, player: RouteInput["partner"]) {
  // Follow the left lane unless a reachable shelter is offered on this
  // stop or at the linked cache. Never inspect the hidden final.
  const visit = (
    step: number,
    effects: TripEffects,
    previous?: { option: RouteOption; shieldUsed: boolean },
  ): { clear: number; win: number } => {
    const stop = plan.stops[step]
    if (!stop) return { clear: 1, win: 0 }
    if (stop.kind === "start" || stop.kind === "view") return visit(step + 1, effects, previous)
    const lanes = routeLanes(plan, step, effects, previous).filter(
      (l) => l.reachable && !fullShelter(l.option, effects),
    )
    let next = step + 1
    while (plan.stops[next]?.kind === "view") next++
    const cache = stop.kind === "fork" && plan.stops[next]?.kind === "cache" ? routeLanes(plan, next, effects) : []
    const lane =
      lanes.find((l, index) => l.option.kind === "shield" || cache[index]?.option.kind === "shield") ?? lanes[0]
    if (!lane) throw new Error("Missing lane")
    const option = lane.option
    if (option.kind !== "fight") return visit(next, takeSupply(effects, option.kind), { option, shieldUsed: false })
    const rival = DIGIMON_CATALOG.byId.get(option.nodeId)
    if (!rival) throw new Error("Missing opponent")
    const { win, loss, draw } = odds(player, rival)
    if (stop.kind === "final") {
      const success = effects.lives === 2 ? win + loss * win : win
      return { clear: success, win: success }
    }
    const kept = visit(next, afterFight(effects, false), { option, shieldUsed: false })
    const saved =
      effects.lives === 2 ? visit(next, afterFight(effects, true), { option, shieldUsed: true }) : { clear: 0, win: 0 }
    return { clear: (win + draw) * kept.clear + loss * saved.clear, win: win + draw * kept.win + loss * saved.win }
  }
  return visit(1, initialEffects(true))
}

function study(input: RouteInput) {
  let win = 0,
    boss = 0,
    clear = 0
  for (let i = 0; i < samples; i++) {
    for (const finale of ["boss", "reward"] as const) {
      const route = expeditionRoute(input, random, finale)
      if (route.kind !== "ready") throw new Error("Unavailable trip")
      const result = measure(route.plan, input.partner)
      const rate = (finale === "boss" ? BOSS_CHANCE : 1 - BOSS_CHANCE) / samples
      win += rate * result.win
      clear += rate * result.clear
      if (finale === "boss") boss += rate * result.clear
    }
  }
  if (!(win > 0 && win <= 1 + 1e-10 && boss > 0 && boss <= clear && clear <= 1 + 1e-10))
    throw new Error("Invalid route probabilities")
  return { win, boss, clear }
}

console.log("from,stage,goal,regions_now,regions_proposed,starts_now,starts_proposed")
for (const { key, node, routes } of evolutionGraph().nodes) {
  // Only free-choice gates can use the best k regions. Named routes have a separate regional study.
  const gates = routes
    .flatMap((r) => r.conditions)
    .filter((c) => !c.region && (c.kind === "finales" || c.kind === "wins"))
  if (!gates.length) continue
  const regions = REGIONAL_EGG_DISCOVERIES.map(({ regionId }) => {
    const input = {
      partner: node,
      odds,
      withLives: true,
      difficulty: getRegion(regionId).difficulty,
      bosses: getRegionBosses(regionId, DIGIMON_CATALOG, "web"),
      residents: getRegionResidents(regionId, DIGIMON_CATALOG, "web"),
    }
    const a = study({ ...input, slot: 0 })
    const b = study({ ...input, slot: 1 })
    return { win: (a.win + b.win) / 2, boss: (a.boss + b.boss) / 2, clear: (a.clear + b.clear) / 2 }
  })
  const expected = (kind: "win" | "boss" | "clear", count: number) =>
    regions
      .map((r) => r[kind])
      .sort((a, b) => b - a)
      .slice(0, count)
      .reduce((n, p) => n + 1 / p, 0)
      .toFixed(2)
  for (const { kind, required } of gates) {
    const wins = kind === "wins"
    const baseline = wins ? 5 : required
    console.log(
      [
        key,
        node.stage,
        kind,
        baseline,
        required,
        expected(wins ? "win" : "boss", baseline),
        expected(wins ? "win" : "clear", required),
      ].join(","),
    )
  }
}
