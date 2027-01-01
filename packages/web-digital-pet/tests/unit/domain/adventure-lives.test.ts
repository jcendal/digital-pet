import { expect, it } from "bun:test"
import { DIGIMON_CATALOG } from "@jcendal/digital-pet-core/data/catalog.ts"
import { afterFight, initialEffects, takeSupply } from "@jcendal/digital-pet-core/domain/adventure-rewards.ts"
import { expeditionRoute } from "@jcendal/digital-pet-core/domain/adventure-route.ts"
import { FUSIONS } from "@jcendal/digital-pet-core/domain/fusion.ts"
import { DEFAULT_WORLD_VISIT as lake } from "@jcendal/digital-pet-fields/application/world.ts"
import { WEB_BOSS_IDS } from "@jcendal/digital-pet-fields/data/bosses.ts"
import { chestCandidates, chestXP, openChest } from "../../../src/domain/adventure/chest.ts"
import {
  acceptRecruit,
  advanceJourney,
  beginJourney,
  choices,
  completedStops,
  type JourneyCommand,
  type TravelState,
} from "../../../src/domain/adventure/journey.ts"
import { drawTrip, previewTrip, regionInput } from "../../../src/domain/adventure/preview.ts"
import { freshRoutes } from "../../../src/domain/pet/evolution-routes.ts"
import { journeySnapshot } from "../../../src/domain/transfer/journey-reader.ts"
import { parsePortableSave } from "../../../src/domain/transfer/protocol.ts"
import { node, now, partner } from "./lake-fixture.ts"

const start = (xp = 160, roll = 0): TravelState => {
  const pet = partner(xp)
  const draft = drawTrip(pet, lake, [], () => roll)
  if (draft.kind !== "ready") throw new Error("Missing route")
  const initial = beginJourney(pet, lake, draft, "life", now)
  if (!initial) throw new Error("Invalid route")
  return { ...initial, victories: [] }
}
const run = (state: TravelState, command: JourneyCommand, seed = 0xffffffff) => {
  const next = advanceJourney(state, state.trip, command, now, () => seed / 4294967296)
  if (!next) throw new Error("Rejected " + command.kind)
  return next
}
const select = (state: TravelState, index = 0, seed = 2) => {
  const choice = choices(state, now)[index]
  if (!choice) throw new Error("Missing option")
  return run(state, { kind: "choose", option: index, price: choice.price }, seed)
}
const finish = (state: TravelState) => {
  const phase = state.trip.phase
  if (phase.kind !== "battle") throw new Error("Missing battle")
  return run(state, { kind: "skip", id: phase.id })
}
const ack = (state: TravelState) => {
  const phase = state.trip.phase
  if (phase.kind !== "result") throw new Error("Missing receipt")
  return run(state, { kind: "ack", id: phase.id })
}
const outcome = (state: TravelState, win: boolean, lane = 0) => {
  for (let seed = 0; seed < 1000; seed++) {
    const result = finish(select(state, lane, seed))
    if (result.trip.history.at(-1)?.outcome === (win ? "player" : "opponent")) return result
  }
  throw new Error("Missing outcome")
}
const backup = ({ partner: owner, trip }: TravelState) =>
  journeySnapshot({
    owner: { ...owner, worldVisit: lake, teamRevision: 4, retiredPartners: [], socialCredits: [], bossVictories: [] },
    trip,
  })
const restore = (state: TravelState) => {
  const save = backup(state)
  const parsed = parsePortableSave(JSON.parse(JSON.stringify(save)))
  expect(parsed).toEqual(save)
  if (!("principalAdventure" in parsed) || !parsed.principalAdventure) throw new Error("Missing trip")
  return run({ partner: parsed.state, trip: parsed.principalAdventure, victories: [] }, { kind: "resume" })
}

for (const xp of [0, 160])
  it("losing the only life stops before the first tile at " + xp + " XP", () => {
    const state = start(xp)
    const battle = select(state, 0, 17)
    const end = finish(battle)
    expect(end.trip.effects.lives).toBe(0)
    expect(end.trip.phase).toMatchObject({ kind: "summary", reason: "defeat" })
    expect(end.trip.step).toBe(1)
    expect(completedStops(end.trip)).toHaveLength(0)
    expect(end.partner.xp.gauge).toBe(xp ? 157 : 0)
    expect(end.partner.adventureReadyAt).toBe(state.partner.adventureReadyAt)
    expect(choices(end, now)).toEqual([])
    expect(advanceJourney(end, end.trip, { kind: "choose", option: 0, price: null }, now, Math.random)).toBeNull()
    expect(advanceJourney(end, battle.trip, { kind: "skip", id: "life.1" }, now, Math.random)).toBeNull()
  })

const reachShelter = (initial: TravelState) => {
  const fork = ack(outcome(initial, true))
  const right = restore(ack(outcome(fork, true, 1)))
  expect(choices(right, now).map((c) => c.option.kind)).toEqual(["shield"])
  return restore(ack(select(right)))
}

it("the easier fork cannot reach the shelter or switch lanes through a backup", () => {
  const fork = ack(outcome(start(), true))
  const left = restore(ack(outcome(fork, true)))
  expect(choices(left, now).map((c) => c.option.kind)).toEqual(["data"])
  expect(advanceJourney(left, left.trip, { kind: "choose", option: 1, price: null }, now, Math.random)).toBeNull()
  const right = reachShelter(start())
  const save = backup(right)
  const history = [...right.trip.history]
  const alternate = left.trip.history[1]
  if (!alternate) throw new Error("Missing left fork")
  history[1] = alternate
  expect(() => parsePortableSave({ ...save, principalAdventure: { ...save.principalAdventure, history } })).toThrow()
  for (const lives of [0, 1, 3, -1]) {
    const trip = { ...save.principalAdventure, effects: { lives, boostRemaining: 0 } }
    expect(() => parsePortableSave({ ...save, principalAdventure: trip })).toThrow()
  }
})

it("two lives absorb only the first loss and never count a loss as a win", () => {
  const state = start()
  const initial = { ...state, partner: { ...state.partner, routes: freshRoutes() } }
  expect(outcome(initial, false).partner.routes).toEqual(freshRoutes())
  const full = reachShelter(initial)
  expect(full.trip.effects.lives).toBe(2)
  expect(takeSupply(full.trip.effects, "shield").lives).toBe(2)
  expect(afterFight(full.trip.effects, false).lives).toBe(2)
  const survivor = restore(ack(outcome(full, false)))
  expect(survivor.trip.effects.lives).toBe(1)
  expect(survivor.partner.xp.gauge).toBe(full.partner.xp.gauge)
  expect(survivor.partner.routes).toMatchObject({ wins: [lake.regionId], finales: [] })
  const end = outcome(survivor, false)
  expect(end.trip.phase).toMatchObject({ kind: "summary", reason: "defeat" })
  expect(end.trip.effects.lives).toBe(0)
})

const toFinal = (input: TravelState) => {
  let next = input
  while (next.trip.step < next.trip.plan.stops.length - 1) {
    next = ack(choices(next, now)[0]?.option.kind === "fight" ? outcome(next, true) : select(next))
    while (next.trip.phase.kind === "reveal") next = run(next, { kind: "ack", id: next.trip.phase.id })
  }
  return restore(next)
}

it("a boss defeat with two hearts grants exactly one retry after restore and a win awards the star", () => {
  const state = start()
  const full = toFinal(reachShelter({ ...state, partner: { ...state.partner, routes: freshRoutes() } }))
  const lost = outcome(full, false)
  expect(lost.trip.history.at(-1)).toMatchObject({ retry: true, applied: 0, star: false })
  const retry = restore(ack(lost))
  expect(retry.trip.effects.lives).toBe(1)
  expect(retry.trip.step).toBe(full.trip.step)
  expect(completedStops(retry.trip)).toEqual(completedStops(full.trip))
  const defeated = outcome(retry, false)
  expect(defeated.trip.phase).toMatchObject({ kind: "summary", reason: "defeat" })
  expect(defeated.victories).toHaveLength(0)
  const won = ack(outcome(retry, true))
  expect(won.partner.routes).toMatchObject({ finales: [lake.regionId] })
  expect(won.victories).toHaveLength(1)
  expect(won.trip.phase.kind).toBe("summary")
  expect(new Set(won.trip.history.map((r) => r.id)).size).toBe(won.trip.history.length)
})

it("the chest grants regional XP once, without a star or boost, and can evolve", () => {
  const state = toFinal(start(0, 0.75))
  const current = { ...state, partner: { ...state.partner, xp: { ...state.partner.xp, gauge: 350 } } }
  expect(choices(current, now)[0]?.bonus).toBeUndefined()
  const won = select(current)
  expect(won.trip.history.at(-1)).toMatchObject({ applied: 24, star: false, offer: false })
  expect(won.partner.xp.gauge).toBe(14)
  expect(won.partner.currentNodeId).not.toBe(current.partner.currentNodeId)
  expect(ack(won).trip.phase.kind).toBe("reveal")
  expect(advanceJourney(won, current.trip, { kind: "choose", option: 0, price: null }, now, Math.random)).toBeNull()
  expect(won.victories).toHaveLength(0)
  const evolved = toFinal(start(359, 0.75))
  expect(evolved.partner.currentNodeId).not.toBe("3-001")
  expect(select(evolved).trip.history.at(-1)?.applied).toBe(27)
  expect(ack(select(evolved)).trip.phase.kind).toBe("summary")
  const old = { ...state, trip: { ...state.trip, combat: 2 as const } }
  expect(choices(old, now)[0]?.bonus).toBe(72)
  expect(select(old, 0, 0xffffffff).trip.history.at(-1)).toMatchObject({ applied: 72, offer: false })
})

it("preserves pre-lives shield adventures and closes old zero-life saves without another penalty", () => {
  const pet = partner(160)
  const draft = previewTrip(pet, lake, 0, "boss", () => 0)
  if (draft.kind !== "ready") throw new Error("Missing route")
  const started = beginJourney(pet, lake, draft, "life", now)
  if (!started) throw new Error("Missing historical journey")
  const initial: TravelState = { ...started, victories: [] }
  const old = restore({ ...initial, trip: { ...initial.trip, effects: initialEffects(false) } })
  const first = ack(finish(select(old)))
  expect(first.partner.xp.gauge).toBe(157)
  const second = restore(ack(finish(select(first))))
  expect(second.trip.step).toBe(3)
  expect(second.trip.effects).toEqual({ shield: false, boostRemaining: 0 })
  const lost = outcome(initial, false)
  const receipt = lost.trip.history[0]
  if (!receipt?.quote) throw new Error("Missing receipt")
  const historical = { ...receipt, applied: 0, shieldUsed: true, quote: { ...receipt.quote, loss: 0 } }
  const ended = restore({
    ...initial,
    trip: { ...initial.trip, effects: lost.trip.effects, step: 2, history: [historical] },
  })
  expect(ended.trip.phase).toMatchObject({ kind: "summary", reason: "defeat" })
  expect(ended.partner.xp.gauge).toBe(160)
})

it("keeps a paused combat-2 lane journey on its original policy after transfer", () => {
  const state = start()
  const result = expeditionRoute(regionInput(state.partner, lake.regionId, 0, 2), () => 0, "boss")
  if (result.kind !== "ready") throw new Error("Missing original lane route")
  const { roster: _roster, ...trip } = state.trip
  const legacy = { ...state, trip: { ...trip, combat: 2 as const, plan: result.plan } }
  const resumed = restore(ack(outcome(legacy, true)))
  expect(resumed.trip.combat).toBe(2)
  expect(select(resumed).trip.phase).toMatchObject({ kind: "battle", duel: { state: { policy: 1 } } })
  expect(select(state).trip.phase).toMatchObject({ kind: "battle", duel: { state: { policy: 2 } } })
})

it("prices chests by region and caps overlevelled rewards", () => {
  for (const [regionId, low, high] of [
    ["digital-ocean", 18, 27],
    ["digital-forest", 36, 60],
    ["wasteland", 54, 108],
  ] as const) {
    expect(chestXP(regionId, 1)).toBe(low)
    expect(chestXP(regionId, 7)).toBe(high)
  }
  expect(chestXP("digital-ocean", 4)).toBe(chestXP("digital-ocean", 7))
  expect(chestXP("digital-forest", 5)).toBe(chestXP("digital-forest", 7))
  expect(openChest(lake.regionId, node("3-001"), () => 0.799999)).toEqual({ amount: 24 })
  expect(openChest(lake.regionId, node("3-001"), () => 0.8)).toMatchObject({ amount: 0, recruit: expect.any(String) })
})

it("commits a same-stage chest offer once, allows either slot and protects a busy reserve", () => {
  const initial = toFinal(start(0, 0.75))
  const second = { ...partner(50, "3-002"), partnerId: "second" }
  const chest = select({ ...initial, reserveNodeId: second.currentNodeId }, 0, 0xffffffff)
  expect(chest.trip.history.at(-1)).toMatchObject({ applied: 0, offer: true, star: false })
  expect(chest.partner.xp).toEqual(initial.partner.xp)
  const offer = ack(structuredClone(chest))
  const phase = offer.trip.phase
  if (phase.kind !== "offer") throw new Error("Missing offer")
  expect(node(phase.nodeId).stage).toBe(3)
  expect([second.currentNodeId, initial.partner.currentNodeId]).not.toContain(phase.nodeId)
  const owner = {
    ...offer.partner,
    worldVisit: lake,
    socialCredits: [],
    teamRevision: 2,
    bossVictories: [],
    retiredPartners: [],
    reserve: { partner: second, pausedAt: now },
  }
  const next = acceptRecruit(owner, offer.trip, phase.id, "reserve", "new", now)
  expect(next).toMatchObject({
    teamRevision: 3,
    partnerId: owner.partnerId,
    xp: owner.xp,
    reserve: { partner: { partnerId: "new", currentNodeId: phase.nodeId } },
    retiredPartners: [{ partnerId: "second" }],
  })
  if (!next) throw new Error("No recruit")
  const file = journeySnapshot({ owner: next })
  expect(parsePortableSave(JSON.parse(JSON.stringify(file)))).toEqual(file)
  const busy = { ...owner, reserve: { ...owner.reserve, trip: { ...initial.trip, partnerId: "second", paused: true } } }
  expect(acceptRecruit(busy, offer.trip, phase.id, "reserve", "new", now)).toBeNull()
  expect(acceptRecruit(busy, offer.trip, phase.id, "principal", "new", now)).toMatchObject({
    reserve: busy.reserve,
    partnerId: "new",
    retiredPartners: [{ partnerId: owner.partnerId }],
  })
  expect(
    acceptRecruit(owner, { ...offer.trip, phase: { ...phase, nodeId: "3-001" } }, phase.id, "reserve", "new", now),
  ).toBeNull()
  const declined = run(offer, { kind: "decline", id: phase.id })
  expect(declined.trip.phase.kind).toBe("summary")
  expect(declined.partner).toEqual(offer.partner)
  expect(acceptRecruit(owner, declined.trip, phase.id, "reserve", "new", now)).toBeNull()
})

it("honors existing chest offers for the new bosses while excluding them from new rolls", () => {
  for (const [region, opener, candidate] of [
    ["village-of-beginnings", "4-054", "4-004"],
    ["village-of-beginnings", "5-085", "5-004"],
    ["digital-ocean", "6-095", "6-001"],
    ["wasteland", "7-041", "7-002"],
    ["gear-savannah", "6-095", "6-020"],
    ["digital-forest", "6-095", "6-047"],
    ["wasteland", "7-041", "7-020"],
    ["village-of-beginnings", "7-041", "7-043"],
  ] as const) {
    const current = node(opener)
    expect(chestCandidates(region, current, undefined, 3)).toContain(node(candidate))
    expect(chestCandidates(region, current)).not.toContain(node(candidate))
  }
})

it("keeps every reviewed fusion out of both chest pools without blocking other device references", () => {
  const blocked = new Set<string>()
  for (const pair of FUSIONS) {
    const target = node(pair.result)
    for (const id of pair.parents) expect(node(id).stage).toBeLessThan(target.stage)
    blocked.add(target.id)
  }
  const offered = new Set<string>()
  const old = new Set<string>()
  for (const region of Object.keys(WEB_BOSS_IDS)) {
    for (const current of DIGIMON_CATALOG.nodes) {
      if (!current.stage) continue
      for (const candidate of chestCandidates(region, current)) offered.add(candidate.id)
      for (const candidate of chestCandidates(region, current, undefined, 1)) old.add(candidate.id)
    }
  }
  // Angemon remains breedable for Shakkoumon, but is now a boss.
  const parents = new Set(FUSIONS.flatMap((recipe) => recipe.parents))
  expect([...parents].filter((id) => !offered.has(id))).toEqual(["4-004"])
  expect([...blocked].filter((id) => offered.has(id))).toEqual([])
  const bosses = new Set(Object.values(WEB_BOSS_IDS).flat())
  expect([...old].filter((id) => !offered.has(id) && !blocked.has(id) && !bosses.has(id))).toEqual([])
  expect([...offered].filter((id) => bosses.has(id))).toEqual([])
  expect(old.has("7-033")).toBe(true)
  expect(old.has("7-020")).toBe(true)
  for (const id of ["7-011", "7-031", "6-017", "5-069", "6-128"]) expect(offered.has(id)).toBe(true)
})

it("a chest clears the opening form before XP or recruitment, even at a held threshold", () => {
  const trip = toFinal(start(0, 0.75))
  const opener = {
    ...trip.partner,
    routes: { ...freshRoutes(), target: "7-041", care: 8, wins: ["gear-savannah"], finales: ["gear-savannah"] },
    xp: {
      ...trip.partner.xp,
      gauge: 360,
      excess: 11,
      completion: { source: "adventure" as const, trial: "none" as const },
    },
  }
  const initial = { ...trip, partner: opener }
  for (const seed of [0, 0xffffffff]) {
    const result = select(initial, 0, seed)
    const gain = seed ? 0 : chestXP(lake.regionId, 3)
    expect(result.victories).toEqual([])
    expect(result.trip.history.at(-1)).toMatchObject({ applied: gain, star: false, offer: Boolean(seed) })
    expect(result.partner).toMatchObject({ currentNodeId: "7-041", xp: { gauge: 11 + gain }, routes: freshRoutes() })
    const reveal = ack(result)
    const phase = reveal.trip.phase
    if (phase.kind !== "reveal") throw new Error("Missing evolution")
    const next = run(reveal, { kind: "ack", id: phase.id })
    expect(next.trip.phase.kind).toBe(seed ? "offer" : "summary")
    if (next.trip.phase.kind !== "offer") continue
    const owner = {
      ...next.partner,
      worldVisit: lake,
      teamRevision: 0,
      bossVictories: [],
      retiredPartners: [],
      socialCredits: [],
    }
    expect(node(next.trip.phase.nodeId).stage).toBe(3)
    const accepted = acceptRecruit(owner, next.trip, next.trip.phase.id, "reserve", "recruit", now)
    expect(accepted?.reserve?.partner).toMatchObject({ currentNodeId: next.trip.phase.nodeId, routes: freshRoutes() })
    expect(accepted?.currentNodeId).toBe("7-041")
    expect(
      advanceJourney(result, initial.trip, { kind: "choose", option: 0, price: null }, now, Math.random),
    ).toBeNull()
  }
})
