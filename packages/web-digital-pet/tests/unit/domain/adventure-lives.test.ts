import { expect, it } from "bun:test"
import { afterFight, initialEffects, takeSupply } from "@jcendal/digital-pet-core/domain/adventure-rewards.ts"
import { DEFAULT_WORLD_VISIT as lake } from "@jcendal/digital-pet-fields/application/world.ts"
import {
  advanceJourney,
  beginJourney,
  choices,
  completedStops,
  type JourneyCommand,
  type TravelState,
} from "../../../src/domain/adventure/journey.ts"
import { previewTrip } from "../../../src/domain/adventure/preview.ts"
import { journeySnapshot } from "../../../src/domain/transfer/journey-reader.ts"
import { parsePortableSave } from "../../../src/domain/transfer/protocol.ts"
import { now, partner } from "./lake-fixture.ts"

const start = (xp = 160): TravelState => {
  const pet = partner(xp)
  const draft = previewTrip(pet, lake, 0, "boss", () => 0)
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
const outcome = (state: TravelState, win: boolean) => {
  for (let seed = 0; seed < 1000; seed++) {
    const result = finish(select(state, 0, seed))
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
  if (parsed.version !== 5 || !parsed.principalAdventure) throw new Error("Missing trip")
  return run({ partner: parsed.state, trip: parsed.principalAdventure, victories: [] }, { kind: "resume" })
}

for (const xp of [0, 160])
  it("F16 one extra life, then defeat at " + xp + " XP stops on the last reached tile", () => {
    const initial = start(xp)
    expect(initial.trip.effects.lives).toBe(1)
    const first = finish(select(initial))
    expect(first.trip.effects.lives).toBe(0)
    expect(first.partner.xp.gauge).toBe(xp)
    const next = restore(ack(first))
    expect(next.trip.step).toBe(2)
    const battle = select(next)
    const end = finish(battle)
    expect(end.trip.phase).toMatchObject({ kind: "summary", reason: "defeat" })
    expect(end.trip.step).toBe(2)
    expect(completedStops(end.trip)).toHaveLength(1)
    expect(end.partner.adventureReadyAt).toBe(initial.partner.adventureReadyAt)
    expect(end.partner.xp.gauge).toBe(xp ? 156 : 0)
    expect(choices(end, now)).toHaveLength(0)
    expect(advanceJourney(end, end.trip, { kind: "choose", option: 0, price: null }, now, Math.random)).toBeNull()
    if (battle.trip.phase.kind !== "battle") throw new Error("Missing duel")
    expect(advanceJourney(end, battle.trip, { kind: "skip", id: battle.trip.phase.id }, now, Math.random)).toBeNull()
  })

it("shelters replenish zero or one life and reject a third without spending the choice", () => {
  for (const win of [true, false]) {
    const fork = ack(outcome(start(), win))
    const supplies = ack(outcome(fork, true))
    const shelter = restore(ack(select(supplies, 1)))
    expect(shelter.trip.effects.lives).toBe(win ? 2 : 1)
    expect(outcome(shelter, false).trip.effects.lives).toBe(win ? 1 : 0)
    const full = { ...supplies, trip: { ...supplies.trip, effects: takeSupply(initialEffects(true), "shield") } }
    expect(advanceJourney(full, full.trip, { kind: "choose", option: 1, price: null }, now, Math.random)).toBeNull()
    expect(select(full).trip.step).toBeGreaterThan(full.trip.step)
    expect(afterFight(full.trip.effects, false).lives).toBe(2)
  }
})

it("a protected boss defeat retries the same tile, including after a backup, and grants the star once", () => {
  let state = start()
  while (state.trip.step < state.trip.plan.stops.length - 1) {
    const options = choices(state, now)
    const shelter = options.findIndex((c) => c.option.kind === "shield")
    state = ack(
      shelter >= 0
        ? select(state, shelter)
        : options[0]?.option.kind === "fight"
          ? outcome(state, true)
          : select(state),
    )
  }
  expect(state.trip.effects.lives).toBe(2)
  const reached = completedStops(state.trip).length
  const goal = state.trip.step
  for (const lives of [1, 0]) {
    const lost = outcome(state, false)
    expect(lost.trip.history.at(-1)).toMatchObject({ retry: true, applied: 0, star: false })
    expect(lost.trip.effects.lives).toBe(lives)
    expect(lost.victories).toHaveLength(0)
    state = restore(ack(lost))
    expect(state.trip.step).toBe(goal)
    expect(completedStops(state.trip)).toHaveLength(reached)
  }
  const defeated = outcome(state, false)
  expect(defeated.trip.phase).toMatchObject({ kind: "summary", reason: "defeat" })
  expect(defeated.victories).toHaveLength(0)
  const won = ack(outcome(state, true))
  expect(won.victories).toHaveLength(1)
  expect(completedStops(won.trip)).toHaveLength(reached + 1)
  expect(new Set(won.trip.history.map((item) => item.id)).size).toBe(won.trip.history.length)
  expect(won.trip.phase.kind).toBe("summary")
})

it("rejects forged lives and preserves old interactive journeys with a single shield", () => {
  const paused = ack(finish(select(start())))
  const save = backup(paused)
  for (const lives of [1, 2, 3, -1]) {
    const trip = { ...save.principalAdventure, effects: { lives, boostRemaining: 0 } }
    expect(() => parsePortableSave({ ...save, principalAdventure: trip })).toThrow()
  }
  const initial = start()
  const old = restore({ ...initial, trip: { ...initial.trip, effects: initialEffects(false) } })
  const first = ack(finish(select(old)))
  expect(first.partner.xp.gauge).toBe(157)
  const second = restore(ack(finish(select(first))))
  expect(second.trip.step).toBe(3)
  expect(second.trip.effects).toEqual({ shield: false, boostRemaining: 0 })
})
