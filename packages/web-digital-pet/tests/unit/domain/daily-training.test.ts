import { expect, it } from "bun:test"
import { accuracy, finishDuel, playRound, startDuel } from "@jcendal/digital-pet-core/domain/adventure-duel.ts"
import { duelOdds } from "@jcendal/digital-pet-core/domain/adventure-duel-odds.ts"
import { tacticsFor } from "@jcendal/digital-pet-core/domain/adventure-tactics.ts"
import { DEFAULT_WORLD_VISIT as lake } from "@jcendal/digital-pet-fields/application/world.ts"
import { duelBonus } from "../../../src/domain/adventure/area.ts"
import { advanceJourney, beginJourney, choices } from "../../../src/domain/adventure/journey.ts"
import { drawTrip } from "../../../src/domain/adventure/preview.ts"
import { checkRoundState } from "../../../src/domain/adventure/round-state.ts"
import {
  calendar,
  drills,
  score,
  type Training,
  train,
  trainingBonus,
  trainingCue,
  validTraining,
} from "../../../src/domain/adventure/training.ts"
import { switchTravelers } from "../../../src/domain/pet/experience-upgrade.ts"
import { journeySnapshot } from "../../../src/domain/transfer/journey-reader.ts"
import { parsePortableSave } from "../../../src/domain/transfer/protocol.ts"
import { node, now, partner, seeded } from "./lake-fixture.ts"

const { day, expires } = calendar(now)
const training: Training = {
  version: 1,
  owner: "lake",
  day,
  expires,
  sessions: {
    strength: { seed: 15, done: true, marks: [true, true, false] },
    precision: { seed: 22, done: true, marks: [true, true, true, false] },
    evasion: { seed: 17, done: true, marks: [true, true, true, true] },
  },
}
const owner = {
  ...partner(),
  training,
  teamRevision: 0,
  bossVictories: [],
  retiredPartners: [],
  socialCredits: [],
  worldVisit: lake,
}

it("reserves each discipline once, resumes its seed and commits only unseen inputs", () => {
  for (const drill of drills) {
    const opening = train(undefined, "lake", drill, { kind: "start" }, day, now, 450)
    if (!opening) throw new Error()
    expect(train(opening, "lake", drill, { kind: "start" }, day, now, 10)).toBeNull()
    let next = opening
    for (let i = 0; i < 4; i++) {
      const hit = { kind: "hit" as const, seed: 450, index: i }
      const updated = train(structuredClone(next), "lake", drill, hit, day, now, 0)
      if (!updated) throw new Error()
      expect(train(updated, "lake", drill, hit, day, now, 0)).toBeNull()
      expect(score(updated.sessions[drill])).toBe(i === 3 ? 4 : 0)
      expect(validTraining(updated, "lake")).toBe(true)
      next = updated
    }
    expect(train(next, "lake", drill, { kind: "start" }, day, now, 42)).toBeNull()
    const lost = train(opening, "lake", drill, { kind: "finish", seed: 450, index: 0 }, day, now, 0)
    expect(lost?.sessions[drill]?.done).toBe(true)
    expect(score(lost?.sessions[drill])).toBe(0)
  }
})
it("expires at local midnight without resetting on earlier dates or sharing with the reserve", () => {
  expect(trainingBonus(training, expires - 1)).toEqual({ version: 1, strength: 2, precision: 3, evasion: 4 })
  expect(trainingBonus(training, expires)).toBeUndefined()
  const later = train(training, "lake", "strength", { kind: "start" }, calendar(expires).day, expires, 44)
  if (!later) throw new Error()
  expect(Object.keys(later.sessions)).toEqual(["strength"])
  expect(train(later, "lake", "evasion", { kind: "start" }, day, now, 14)).toBeNull()
  const swapped = switchTravelers(
    { owner: { ...owner, reserve: { partner: { ...partner(), partnerId: "other" }, pausedAt: now } } },
    0,
    now,
  )
  expect(swapped?.owner.training).toBeUndefined()
  expect(swapped?.owner.reserve?.partner.training).toEqual(training)
})
it("accepts only legal portable records for the matching partner", () => {
  const snapshot = journeySnapshot({ owner })
  expect(snapshot.version).toBe(9)
  expect(parsePortableSave(JSON.parse(JSON.stringify(snapshot)))).toEqual(snapshot)
  expect(() => parsePortableSave({ ...snapshot, version: 8 })).toThrow()
  for (const bad of [
    { owner: "x" },
    { day: 20260230 },
    { expires: 1 },
    { sessions: { strength: { seed: 4, marks: [false, true, true, true], done: true } } },
    { sessions: { precision: { seed: 4, marks: [true, true, false], done: false } } },
  ]) {
    expect(() => parsePortableSave({ ...snapshot, state: { ...owner, training: { ...training, ...bad } } })).toThrow()
  }
})
it("gives each cue a reachable window and judges the shot on arrival", () => {
  for (const drill of drills)
    for (const seed of [0, 4294967295]) {
      const cue = trainingCue(drill, { seed, done: false, marks: [true, true, true] })
      const at =
        drill === "strength" ? cue.center * cue.charge : cue.crossing - (drill === "precision" ? cue.flight : 325)
      expect(cue.success(at)).toBe(true)
      expect(cue.success(cue.crossing)).toBe(false)
    }
})
it("keeps the XP quote and roster while replaying the trained encounter across midnight", () => {
  const preview = drawTrip(owner, lake, [], seeded(93))
  if (preview.kind !== "ready") throw new Error()
  const state = beginJourney(owner, lake, { ...preview, area: "neutral" }, "trained", now)
  if (!state) throw new Error()
  const first = choices(state, now)[0]
  const bare = choices({ ...state, partner: partner() }, now)[0]
  if (!first?.odds || !bare?.odds || first.option.kind !== "fight") throw new Error()
  expect(first.price).toEqual(bare.price)
  expect(first.odds.win).toBeGreaterThan(bare.odds.win)
  const phase = advanceJourney(
    { ...state, victories: [] },
    state.trip,
    { kind: "choose", option: 0, price: first.price },
    now,
    seeded(12),
  )?.trip.phase
  if (phase?.kind !== "battle" || !("duel" in phase)) throw new Error()
  const rival = node(phase.fight.nodeId),
    a = node(owner.currentNodeId)
  const saved = phase.duel.state
  const round = playRound(saved, "guard")
  if (!round) throw new Error()
  const replay = { state: round.next, auto: false, history: ["guard"] as const, last: round }
  expect(trainingBonus(training, expires)).toBeUndefined()
  checkRoundState(
    replay,
    a.combatStats,
    rival.combatStats,
    tacticsFor(rival),
    duelBonus(a.id, rival.id, "neutral", saved.training),
  )
  expect(() =>
    checkRoundState(replay, a.combatStats, rival.combatStats, tacticsFor(rival), duelBonus(a.id, rival.id, "neutral")),
  ).toThrow()
})
it("keeps offensive bonuses separate and matches simulated automatic battles", () => {
  const stats = { strength: 50, evasion: 50 }
  const bonus = duelBonus("3-001", "3-002", "vaccine", trainingBonus(training, now))
  const ai = tacticsFor(node("6-079"))
  expect(accuracy(0.5, 0, false, bonus?.training)).toBeCloseTo(0.53)
  expect(accuracy(0.5, 0, true, bonus?.training)).toBeCloseTo(0.42)
  const odds = duelOdds(stats, stats, ai, bonus)
  let wins = 0
  for (let i = 0; i < 10000; i++) if (finishDuel(startDuel(stats, stats, i, ai, bonus)) === "player") wins++
  expect(Math.abs(wins / 10000 - odds.win)).toBeLessThan(0.02)
})
