import { expect, it } from "bun:test"
import { DEFAULT_WORLD_VISIT as lake } from "@jcendal/digital-pet-fields/application/world.ts"
import {
  acceptRecruit,
  advanceJourney,
  beginJourney,
  choices,
  type JourneyCommand,
  type TravelState,
} from "../../../src/domain/adventure/journey.ts"
import { previewTrip } from "../../../src/domain/adventure/preview.ts"
import { now, partner, seeded } from "./lake-fixture.ts"

const start = (gauge = 160): TravelState => {
  const pet = partner(gauge)
  const draft = previewTrip(pet, lake, 0, "recommended", seeded(17), 1)
  if (draft.kind !== "ready") throw new Error("Missing lake preview")
  const state = beginJourney(pet, lake, draft, "trip", now)
  if (!state) throw new Error("Start failed")
  expect(beginJourney(state.partner, lake, draft, "other", now)).toBeNull()
  return { ...state, victories: [] }
}
const run = (state: TravelState, command: JourneyCommand, random = () => 0.55) => {
  const result = advanceJourney(state, state.trip, command, now, random)
  if (!result) throw new Error(`Unexpected rejection ${command.kind}`)
  return result
}
const select = (state: TravelState, option = 0, random = () => 0) => {
  const selected = choices(state, now)[option]
  if (!selected) throw new Error("Missing choice")
  return run(state, { kind: "choose", option, price: selected.price }, random)
}
const event = (state: TravelState) => {
  if (state.trip.phase.kind === "choice") throw new Error("Missing event")
  return state.trip.phase.id
}

it("F03–06 rejects stale commands and recovers confirmed shots without extra rolls", () => {
  const initial = start()
  const battle = select(initial)
  const id = event(battle)
  expect(
    advanceJourney(initial, initial.trip, { kind: "choose", option: 0, price: { win: 500, loss: 0 } }, now, () => 0),
  ).toBeNull()
  expect(advanceJourney(battle, initial.trip, { kind: "skip", id }, now, () => 0)).toBeNull()
  for (const command of [{ kind: "finish", id }, { kind: "retreat" }, { kind: "checkpoint", id, shots: 1 }] as const)
    expect(advanceJourney(battle, battle.trip, command, now, () => 0)).toBeNull()
  let active = run(battle, { kind: "intro", id })
  expect(advanceJourney(active, active.trip, { kind: "checkpoint", id, shots: 2 }, now, () => 0)).toBeNull()
  for (let shots = 1; shots <= 5; shots++) {
    active = run(active, { kind: "checkpoint", id, shots })
    expect(run(active, { kind: "checkpoint", id, shots })).toBe(active)
  }
  const paused = run(active, { kind: "pause" })
  expect(advanceJourney(paused, paused.trip, { kind: "finish", id }, now, () => 0)).toBeNull()
  const resumed = run(structuredClone(paused), { kind: "resume" })
  expect(resumed.trip.phase).toEqual(active.trip.phase)
  const result = run(resumed, { kind: "finish", id })
  expect(result.trip.history).toHaveLength(1)
  expect(result.partner.xp.combatVictories).toBe(1)
  for (const kind of ["finish", "skip"] as const)
    expect(advanceJourney(result, result.trip, { kind, id }, now, () => 0)).toBeNull()
})

it("F07 orders a simultaneous boss victory, evolution, recruit and summary", () => {
  const state = start(348)
  const final = { ...state, trip: { ...state.trip, step: 11 } }
  const fight = select(final)
  let count = 0
  const result = run(fight, { kind: "skip", id: event(fight) }, () => (count++ === 0 ? 0.1 : 0.55))
  expect(result.partner).toMatchObject({ currentNodeId: "4-054", xp: { gauge: 65 } })
  expect(result.trip.history[0]).toMatchObject({ star: true, offer: true, applied: 77 })
  expect(result.victories).toHaveLength(1)
  expect(result.trip.phase.kind).toBe("result")
  const reveal = run(result, { kind: "ack", id: event(result) })
  expect(reveal.trip.phase.kind).toBe("reveal")
  const offer = run(reveal, { kind: "ack", id: event(reveal) })
  expect(offer.trip.phase.kind).toBe("offer")
  const owner = {
    ...offer.partner,
    bossVictories: offer.victories,
    worldVisit: lake,
    teamRevision: 0,
    retiredPartners: [],
    socialCredits: [],
  }
  expect(acceptRecruit(owner, offer.trip, "stale", "principal", "new", now)).toBeNull()
  const recruit = acceptRecruit(owner, offer.trip, event(offer), "principal", "new", now)
  expect(recruit).toMatchObject({
    partnerId: "new",
    currentNodeId: "5-082",
    adventureReadyAt: 0,
    bossVictories: result.victories,
    xp: { gauge: 0 },
  })
  expect(recruit?.retiredPartners[0]?.events).toEqual(result.partner.events)
  const alternate = acceptRecruit(owner, offer.trip, event(offer), "reserve", "new", now)
  expect(alternate?.reserve?.partner.currentNodeId).toBe("5-082")
  expect(alternate?.partnerId).toBe(owner.partnerId)
  expect(alternate?.xp).toEqual(owner.xp)
  const end = run(offer, { kind: "decline", id: event(offer) })
  expect(end.trip.phase.kind).toBe("summary")
  expect(end.partner).toEqual(result.partner)
  expect(end.victories).toEqual(result.victories)
})

it("F08 plays every lake choice, evolving in place without rerolling or changing the cooldown", () => {
  const initial = start(359)
  let state = initial
  let forks = 0
  for (let commands = 0; commands < 60 && state.trip.phase.kind !== "summary"; commands++) {
    const phase = state.trip.phase
    if (phase.kind === "choice") {
      const options = choices(state, now)
      if (options.length === 2) forks++
      state = select(state, options.length - 1)
    } else if (phase.kind === "battle") state = run(state, { kind: "skip", id: phase.id })
    else state = run(state, { kind: "ack", id: phase.id })
  }
  expect(forks).toBe(5)
  expect(state.trip.phase.kind).toBe("summary")
  expect(state.trip.plan).toBe(initial.trip.plan)
  expect(state.partner.currentNodeId).toBe("4-054")
  expect(state.trip.nodeId).toBe("4-054")
  expect(state.trip.history.at(-1)?.quote?.base.win).toBe(44)
  expect(state.partner.adventureReadyAt).toBe(now + 7200000)
  expect(state.trip.effects).toEqual({ shield: false, boostRemaining: 0 })
  expect(state.victories).toHaveLength(1)
})

it("Legacy F16 ordinary defeat advances, protected boss defeat and draw end without a star", () => {
  const state = start()
  const loss = () => {
    let index = 0
    return () => (index++ % 2 === 0 ? 0 : 0.999)
  }
  const battle = select(state, 0, loss())
  const lost = run(battle, { kind: "skip", id: event(battle) })
  expect(lost.trip.history[0]?.outcome).toBe("opponent")
  expect(lost.partner.xp.gauge).toBeLessThan(160)
  const next = run(lost, { kind: "ack", id: event(lost) })
  expect(next.trip.phase.kind).toBe("choice")
  const returned = run(next, { kind: "retreat" })
  expect(returned.partner.xp).toEqual(lost.partner.xp)
  for (const roll of [loss(), () => 0.999]) {
    const boss = select(
      { ...state, trip: { ...state.trip, step: 11, effects: { shield: true, boostRemaining: 1 } } },
      0,
      roll,
    )
    const result = run(boss, { kind: "skip", id: event(boss) })
    expect(result.victories).toHaveLength(0)
    expect(result.partner.xp.gauge).toBe(160)
    expect(run(result, { kind: "ack", id: event(result) }).trip.phase.kind).toBe("summary")
  }
})

it("commits once before playback and resumes or skips to the same receipt", () => {
  const pet = partner(359)
  const draft = previewTrip(pet, lake, 0, "recommended", seeded(17))
  if (draft.kind !== "ready") throw new Error("Missing preview")
  const initial = beginJourney(pet, lake, draft, "manual", now)
  if (!initial) throw new Error("Missing journey")
  const fight = select({ ...initial, victories: [] })
  const id = event(fight)
  const ready = run(fight, { kind: "intro", id })
  const auto = run(ready, { kind: "auto", id, enabled: true })
  const command = { kind: "order", round: 1, id, order: "auto" } as const
  const committed = run(auto, command)
  expect(committed.trip.history).toHaveLength(0)
  expect(advanceJourney(committed, auto.trip, command, now, Math.random)).toBeNull()
  expect(advanceJourney(committed, committed.trip, command, now, Math.random)).toBeNull()
  const skip = run(committed, { kind: "skip", id })
  let state = structuredClone(committed)
  for (let i = 0; i < 42; i++) {
    const phase = state.trip.phase
    if (phase.kind !== "battle" || !("duel" in phase)) break
    const {
      pending,
      state: { round },
    } = phase.duel
    state = run(state, pending ? { kind: "played", round, id, cursor: pending.cursor } : { ...command, round })
  }
  expect(state.trip.phase.kind).toBe("result")
  expect(state.trip.history).toEqual(skip.trip.history)
  expect(state.partner).toEqual(skip.partner)
  expect(state.trip.history).toHaveLength(1)
})
