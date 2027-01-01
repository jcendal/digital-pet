import { expect, it } from "bun:test"
import { expeditionRoute } from "@jcendal/digital-pet-core/domain/adventure-route.ts"
import { getRegion, DEFAULT_WORLD_VISIT as lake } from "@jcendal/digital-pet-fields/application/world.ts"
import type { AdventureArea } from "../../../src/domain/adventure/area.ts"
import {
  advanceJourney,
  beginJourney,
  choices,
  type JourneyCommand,
  type TravelState,
} from "../../../src/domain/adventure/journey.ts"
import { drawTrip, previewTrip, regionInput } from "../../../src/domain/adventure/preview.ts"
import { journeySnapshot } from "../../../src/domain/transfer/journey-reader.ts"
import {
  MAX_BACKUP_BYTES,
  MAX_TRANSFER_BYTES,
  parsePetTransfer,
  parsePortableSave,
} from "../../../src/domain/transfer/protocol.ts"
import { now, partner, seeded } from "./lake-fixture.ts"

const travel = (id: string, gauge: number, version: 1 | 3 = 3, area?: AdventureArea) => {
  const pet = { ...partner(gauge), partnerId: id }
  const draft =
    version === 3 ? drawTrip(pet, lake, [], seeded(93)) : previewTrip(pet, lake, 0, "recommended", seeded(93), version)
  if (draft.kind !== "ready") throw new Error("Missing lake")
  const started = beginJourney(pet, lake, area ? { ...draft, area } : draft, id, now)
  if (!started) throw new Error("Rejected")
  let state: TravelState = { ...started, victories: [] }
  const apply = (command: JourneyCommand, random = () => 0.55) => {
    const result = advanceJourney(state, state.trip, command, now, random)
    if (!result) throw new Error("Unexpected command")
    state = result
  }
  for (let step = 0; step < 40; step++) {
    const phase = state.trip.phase
    if (phase.kind === "choice") {
      if (state.trip.step === 11) break
      const options = choices(state, now)
      const option = version === 3 ? 0 : options.length - 1
      const selected = options[option]
      if (!selected) throw new Error("Missing choice")
      apply({ kind: "choose", option, price: selected.price }, () => (version === 3 ? 1 / 4294967296 : 0))
    } else if (phase.kind === "battle") apply({ kind: "skip", id: phase.id })
    else apply({ kind: "ack", id: phase.id })
  }
  apply({ kind: "pause" })
  return state
}
const snapshot = (area?: AdventureArea) => {
  const a = travel("active", 359, 3, area)
  const b = travel("reserve", 60)
  return journeySnapshot({
    owner: {
      ...a.partner,
      teamRevision: 3,
      worldVisit: lake,
      retiredPartners: [],
      socialCredits: [],
      bossVictories: [],
      reserve: { partner: b.partner, trip: b.trip, pausedAt: now },
    },
    trip: a.trip,
  })
}
it("P03 replays two independently paused itineraries, including an evolution, from JSON", () => {
  const save = snapshot()
  expect(save.principalAdventure?.step).toBe(11)
  expect(save.state.currentNodeId).toBe("4-054")
  expect(parsePortableSave(JSON.parse(JSON.stringify(save)))).toEqual(save)
  expect(() => parsePetTransfer(save)).toThrow()
})
it("replays the original Pyramid boss and its replacement on their own maps", () => {
  const regionId = "upside-down-pyramid"
  const visit = { regionId, locationId: getRegion(regionId).defaultLocationId }
  const pet = partner(0, "6-079")
  const draft = drawTrip(pet, visit, [], () => 0)
  if (draft.kind !== "ready") throw new Error("Missing Pyramid")
  const start = beginJourney(pet, visit, draft, "pyramid", now)
  if (!start) throw new Error("Missing trip")
  const classic = expeditionRoute(regionInput(pet, regionId, 0, 3, "classic"), () => 0, "boss")
  if (classic.kind !== "ready") throw new Error("Missing old Pyramid")
  const { roster: _roster, ...trip } = start.trip
  for (const [map, nodeId] of [
    [start.trip, "7-043"],
    [{ ...trip, plan: classic.plan }, "7-027"],
  ] as const) {
    expect(map.plan.stops.at(-1)?.options[0]).toMatchObject({ nodeId, role: "boss" })
    const file = journeySnapshot({
      owner: {
        ...start.partner,
        worldVisit: visit,
        teamRevision: 0,
        retiredPartners: [],
        socialCredits: [],
        bossVictories: [{ regionId, nodeId, defeatedAt: pet.createdAt }],
      },
      trip: map,
    })
    expect(parsePortableSave(JSON.parse(JSON.stringify(file)))).toEqual(file)
    expect(() =>
      parsePortableSave({
        ...file,
        principalAdventure: {
          ...file.principalAdventure,
          plan: nodeId === "7-027" ? start.trip.plan : classic.plan,
        },
      }),
    ).toThrow()
  }
})
it("P04 rejects forged journeys, mixed units, leaked context and over-limit snapshots", () => {
  const save = snapshot()
  const trip = save.principalAdventure
  if (!trip) throw new Error("Missing active route")
  for (const patch of [
    { combat: 4 },
    { combat: 2 },
    { combat: 1 },
    { partnerId: "reserve" },
    { departureNodeId: "4-054" },
    { step: 2 },
    { paused: false },
    { phase: { kind: "battle" } },
    { effects: { shield: false, boostRemaining: 2 } },
    { spentGoals: 99999 },
    { history: [] },
    { plan: { ...trip.plan, draws: [] } },
    { plan: { ...trip.plan, stops: [] } },
  ])
    expect(() => parsePortableSave({ ...save, principalAdventure: { ...trip, ...patch } })).toThrow()
  for (const patch of [
    { accountId: "private" },
    { xp: { ...save.state.xp, passiveUsed: 999 } },
    { xp: { ...save.state.xp, gauge: 480 } },
    { rules: 1 },
    { gauge: 3000000 },
  ])
    expect(() => parsePortableSave({ ...save, state: { ...save.state, ...patch } })).toThrow()
  for (const limit of [MAX_TRANSFER_BYTES, MAX_BACKUP_BYTES]) {
    const archive = {
      partnerId: "archived",
      createdAt: save.state.createdAt,
      retiredAt: save.state.createdAt,
      events: save.state.events,
    }
    const archived = { ...save, state: { ...save.state, retiredPartners: [archive] } }
    const size = () => new TextEncoder().encode(JSON.stringify(archived)).byteLength
    // Pad with bounded, unique archive records. Include a multi-byte ID at the boundary.
    const entrySize = size() - new TextEncoder().encode(JSON.stringify(save)).byteLength + 1
    const count = Math.floor((limit - size()) / (entrySize + 4))
    for (let i = 0; i < count; i++)
      archived.state.retiredPartners.push({ ...archive, partnerId: String(i).padStart(12, "0") })
    let remaining = limit - size()
    for (const entry of archived.state.retiredPartners) {
      const append = Math.min(remaining, 98 - entry.partnerId.length)
      entry.partnerId += "a".repeat(append)
      remaining -= append
      if (!remaining) break
    }
    archive.partnerId = "é" + archive.partnerId.slice(2)
    expect(size()).toBe(limit)
    expect(parsePortableSave(archived, limit).version).toBe(8)
    archive.partnerId += "x"
    expect(size()).toBe(limit + 1)
    expect(() => parsePortableSave(archived, limit)).toThrow()
  }
})

it("unversioned portable journeys retain the old opponent plan and prices", () => {
  const old = travel("active", 359, 1)
  const { combat, ...trip } = old.trip
  expect(combat).toBe(1)
  const save = journeySnapshot({
    owner: {
      ...old.partner,
      teamRevision: 3,
      worldVisit: lake,
      retiredPartners: [],
      socialCredits: [],
      bossVictories: [],
    },
    trip,
  })
  expect(parsePortableSave(JSON.parse(JSON.stringify(save)))).toEqual(save)
})

it("preserves the area through evolution and paused backup replay independently of the reserve", () => {
  const file = snapshot("vaccine")
  expect(file.principalAdventure?.area).toBe("vaccine")
  expect(parsePortableSave(JSON.parse(JSON.stringify(file)))).toEqual(file)
  expect(() =>
    parsePortableSave({ ...file, principalAdventure: { ...file.principalAdventure, area: "unknown" } }),
  ).toThrow()
})
