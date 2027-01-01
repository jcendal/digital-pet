import { expect, it } from "bun:test"
import { DIGIMON_CATALOG } from "@jcendal/digital-pet-core/data/catalog.ts"
import { availableEvolutionTargets } from "@jcendal/digital-pet-core/domain/evolution-options.ts"
import { DEFAULT_WORLD_VISIT } from "@jcendal/digital-pet-fields/application/world.ts"
import { WEB_BOSS_SLOTS } from "@jcendal/digital-pet-fields/data/bosses.ts"
import { beginJourney } from "../../../src/domain/adventure/journey.ts"
import { drawTrip } from "../../../src/domain/adventure/preview.ts"
import {
  evolutionRoutes,
  freshRoutes,
  PYRAMID,
  previousRoutes,
  ROUTE_VERSION,
  regionalBranches,
  routeTargets,
  validRoutes,
  webHasBranch,
} from "../../../src/domain/pet/evolution-routes.ts"
import { applyPartnerAction, type WebPartner } from "../../../src/domain/pet/web-experience.ts"
import { partnerView } from "../../../src/domain/pet/web-team.ts"
import { exchangeOffer, offerMatches } from "../../../src/domain/social/exchange.ts"
import { parseOffer } from "../../../src/domain/social/model.ts"
import { journeySnapshot } from "../../../src/domain/transfer/journey-reader.ts"
import { parsePortableSave } from "../../../src/domain/transfer/protocol.ts"
import { node, now, partner } from "./lake-fixture.ts"

const act = (
  pet: WebPartner,
  action: Parameters<typeof applyPartnerAction>[2],
  stars: Parameters<typeof applyPartnerAction>[5] = [],
) => {
  const outcome = applyPartnerAction(pet, pet, action, now, () => 0, stars)
  if (!outcome) throw new Error("Rejected")
  return outcome.partner
}
const win = (pet: WebPartner, region: string, final = true) =>
  act(pet, { kind: "adventure", amount: 10, victory: { region, final } })
const base = (gauge = 0, id = "4-046") => ({ ...partner(gauge, id), routes: previousRoutes() })
const stars = [{ regionId: PYRAMID, nodeId: "6-107", defeatedAt: new Date(now).toISOString() }]
const snapshot = (pet: WebPartner) =>
  journeySnapshot({
    owner: {
      ...pet,
      worldVisit: DEFAULT_WORLD_VISIT,
      teamRevision: 0,
      bossVictories: stars,
      socialCredits: [],
      retiredPartners: [],
    },
  })
it("draws every eligible immediate route exactly once, including regional and star routes", () => {
  const regions = Object.keys(WEB_BOSS_SLOTS)
  const badges = new Set(regionalBranches.map((branch) => branch.origin))
  const victories = Object.entries(WEB_BOSS_SLOTS).flatMap(([regionId, slots]) =>
    slots.map(({ nodeId }) => ({ regionId, nodeId, defeatedAt: new Date(now).toISOString() })),
  )
  const done = { ...freshRoutes(), care: 8, wins: regions, finales: regions }
  let total = 0,
    natural = 0
  for (const form of DIGIMON_CATALOG.nodes) {
    if (!form.stage) continue
    const origin = regionalBranches.find((r) => r.from === form.id)?.origin
    const all = evolutionRoutes(form, done, victories, origin, badges)
    expect(webHasBranch(form, done)).toBe(all.length > 0)
    const ids = all.map((r) => r.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(routeTargets(form, done, victories, origin, badges)).toEqual(ids)
    const fresh = routeTargets(form, freshRoutes(), [], origin)
    for (const route of all) {
      total++
      if (route.goal === "natural") natural++
      const next = node(route.id)
      expect(next.stage).toBeGreaterThan(form.stage)
      if (next.stage > form.stage + 1) expect(route.conditions.length).toBeGreaterThan(0)
      expect(fresh.includes(route.id)).toBe(!route.conditions.length)
      expect(routeTargets(form, { ...done, target: route.id }, victories, origin, badges)).toEqual([route.id])
      if (route.conditions.length)
        expect(routeTargets(form, { ...freshRoutes(), target: route.id }, [], origin)).toEqual([])
    }
  }
  expect([total, natural]).toEqual([1050, 458])
})

it("uses the same draw for unmarked unlocked objectives and locks only a marked route", () => {
  const pet = { ...partner(359, "3-001"), routes: { ...freshRoutes(), care: 4, wins: ["digital-city"] } }
  const award = { kind: "data" as const, amount: 6 }
  const draw = (p: WebPartner, n: number) => applyPartnerAction(p, p, award, now, () => n)?.partner.currentNodeId
  expect([0, 0.5, 0.99].map((n) => draw(pet, n))).toEqual(["4-054", "4-050", "4-135"])
  expect(draw(act(pet, { kind: "follow", target: "4-135" }), 0)).toBe("4-135")
  const locked = act({ ...pet, routes: freshRoutes() }, { kind: "follow", target: "4-050" })
  const held = act(locked, award)
  expect(held.xp.excess).toBe(5)
  expect(win(held, "digital-city", false)).toMatchObject({ currentNodeId: "4-050", xp: { gauge: 15 } })
})

it("draws only unlocked alternatives when the player confirms leaving a route", () => {
  const target = "4-135"
  const marked = { ...partner(359), routes: { ...freshRoutes(), wins: ["digital-city"], target } }
  const full = act(marked, { kind: "data", amount: 6 })
  const draw = { kind: "drawRoute" as const, target }
  expect(applyPartnerAction(marked, marked, draw, now, Math.random)).toBeNull()
  expect(applyPartnerAction(full, full, { ...draw, target: "4-050" }, now, Math.random)).toBeNull()
  const ready = { ...full, routes: { ...marked.routes, care: 4 } }
  expect(applyPartnerAction(ready, ready, draw, now, Math.random)).toBeNull()
  for (const [roll, id] of [
    [0, "4-054"],
    [0.999, "4-050"],
  ] as const) {
    const evolved = applyPartnerAction(full, full, draw, now, () => roll)?.partner
    expect(evolved).toMatchObject({ currentNodeId: id, xp: { gauge: 5 }, routes: freshRoutes() })
  }
})

it("can finish a gated-only form using a chest without fabricating a victory", () => {
  const pet = { ...partner(359, "3-041"), routes: { ...freshRoutes(), care: 4, finales: ["digital-city"] } }
  const full = act(pet, { kind: "data", amount: 9 })
  expect(full.xp.completion).toBeDefined()
  const tracked = act(full, { kind: "follow", target: "7-012" })
  const file = snapshot(tracked)
  expect(file.version).toBe(8)
  expect(parsePortableSave(file)).toEqual(file)
  expect(() => parsePortableSave({ ...file, version: 7 })).toThrow()
  expect(act(tracked, { kind: "chest", region: "digital-ocean", amount: 0 })).toMatchObject({
    currentNodeId: "7-012",
    xp: { gauge: 8 },
  })
})
it("tracks distinct victories before selecting, changing, stopping and reselecting", () => {
  const once = win(base(), "gear-savannah")
  const twice = win(once, "gear-savannah")
  const tracked = act(twice, { kind: "follow", target: "5-139" })
  const switched = act(tracked, { kind: "follow", target: "5-073" })
  const stopped = act(switched, { kind: "stop" })
  expect(stopped.routes).toEqual(once.routes)
  expect(win(stopped, "digital-city", false).routes).toMatchObject({
    wins: ["gear-savannah", "digital-city"],
    finales: ["gear-savannah"],
  })
  expect(applyPartnerAction(twice, once, { kind: "follow", target: "5-139" }, now, Math.random)).toBeNull()
  expect(applyPartnerAction(stopped, stopped, { kind: "follow", target: "5-104" }, now, Math.random)).toBeNull()
})
it("keeps a completed bar and its surplus, then resolves the qualifying finale on the same action", () => {
  const held = win(act(base(479), { kind: "follow", target: "5-139" }), "gear-savannah")
  expect(held.xp).toMatchObject({ gauge: 480, excess: 9 })
  expect(applyPartnerAction(held, held, { kind: "evolve", target: "5-073" }, now, Math.random)).toBeNull()
  expect(applyPartnerAction(held, held, { kind: "stop" }, now, Math.random)).toBeNull()
  const other = act(held, { kind: "evolve", target: "5-091" })
  expect(other).toMatchObject({ currentNodeId: "5-091", xp: { gauge: 9 }, routes: freshRoutes() })
  const evolved = win(held, "digital-city")
  expect(evolved).toMatchObject({ currentNodeId: "5-139", xp: { gauge: 19 }, routes: freshRoutes() })
})
it("only accepted meals and cleans count toward Valor and the result stays secret until settlement", () => {
  const pet = {
    ...base(359, "3-001"),
    routes: {
      ...freshRoutes(),
      target: "7-041",
      care: 7,
      wins: ["digital-city", "gear-savannah"],
      finales: ["digital-city", "gear-savannah"],
    },
  }
  expect(applyPartnerAction(pet, pet, { kind: "food" }, now, Math.random)).toBeNull()
  expect(applyPartnerAction(pet, pet, { kind: "clean", pile: 999 }, now, Math.random)).toBeNull()
  const fed = act({ ...pet, food: { kind: "available" } }, { kind: "food" })
  expect(fed).toMatchObject({ currentNodeId: "7-041", xp: { gauge: 2 }, routes: freshRoutes() })
})
it("preserves the trial and the chosen path until victory", () => {
  const chosen = act(base(479), { kind: "follow", target: "5-091" })
  const queued = act(chosen, { kind: "social", amount: 4 })
  expect(queued.xp.completion?.trial).toBe("queued")
  expect(applyPartnerAction(queued, queued, { kind: "evolve", target: "5-091" }, now, Math.random)).toBeNull()
  expect(act(queued, { kind: "trial", outcome: "player" })).toMatchObject({ currentNodeId: "5-091", xp: { gauge: 3 } })
})
it("recomputes the trainer star, accepts historical boss IDs and includes unlocked stars in the draw", () => {
  const pet = base(479, "4-047")
  expect(routeTargets(node("4-047"), freshRoutes(), stars)).toEqual(["5-004", "5-097"])
  const chosen = act(pet, { kind: "follow", target: "5-097" })
  const gain = { kind: "data" as const, amount: 2 }
  expect(act(chosen, gain).currentNodeId).toBe("4-047")
  expect(act(chosen, gain, stars).currentNodeId).toBe("5-097")
})
it("round-trips optional state, reads old saves, rejects invalid targets and preserves legacy choice until opt-in", () => {
  const old = partner(479, "4-046")
  const file = snapshot(old)
  expect(file.version).toBe(5)
  const { xp, rules: _rules, ...legacy } = old
  expect(() =>
    parsePortableSave({
      version: 4,
      state: { ...legacy, gauge: 0, lastTickAt: xp.lastTickAt, isTerminal: false, routes: freshRoutes() },
    }),
  ).toThrow()
  expect(parsePortableSave(file)).toEqual(file)
  const [originalTarget] = availableEvolutionTargets(node(old.currentNodeId))
  expect(act(old, { kind: "data", amount: 2 }).currentNodeId).toBe(originalTarget)
  const pet = win(act(old, { kind: "follow", target: "5-139" }), "digital-city")
  const save = snapshot(pet)
  expect(save.version).toBe(7)
  const previous = { ...save, version: 6 }
  expect(parsePortableSave(previous)).toEqual(previous)
  expect(parsePortableSave(JSON.parse(JSON.stringify(save)))).toEqual(save)
  expect(() => parsePortableSave({ ...save, version: 5 })).toThrow()
  for (const bad of [
    { version: ROUTE_VERSION + 1 },
    { target: "4-046" },
    { wins: ["invalid"] },
    { wins: ["digital-city", "digital-city"] },
    { finales: ["gear-savannah"] },
    { care: 9 },
  ]) {
    const routes = { ...pet.routes, ...bad }
    expect(validRoutes(routes, node("4-046"))).toBe(false)
    expect(() => parsePortableSave({ ...save, state: { ...save.state, routes } })).toThrow()
  }
})

it("transfers the goal with the partner while checking the star against the receiving trainer", () => {
  const pet = win(act(base(100, "4-047"), { kind: "follow", target: "5-097" }), "digital-city")
  const local = { ...partnerView(pet), bossVictories: stars }
  const offer = parseOffer(JSON.parse(JSON.stringify(exchangeOffer(local, "principal", false))))
  expect(offerMatches(local, offer)).toBe(true)
  expect(offerMatches(partnerView(act(pet, { kind: "stop" })), offer)).toBe(false)
  expect(offer.progress?.routes).toEqual(pet.routes)
  expect(offer.partner).not.toHaveProperty("bossVictories")
  const progress = offer.progress?.routes
  if (!progress) throw new Error("Missing progress")
  expect(routeTargets(node("4-047"), progress, [])).toEqual([])
  expect(routeTargets(node("4-047"), progress, stars)).toEqual(["5-097"])
  expect(() =>
    parseOffer({ ...offer, progress: { ...offer.progress, routes: { ...progress, target: "5-091" } } }),
  ).toThrow()
})

it("reads an already full v6 goal without resolving it during migration", () => {
  const existing = snapshot({
    ...base(480),
    routes: { ...previousRoutes(), target: "5-073", wins: ["gear-savannah", "digital-city", "digital-ocean"] },
    xp: { ...base(480).xp, excess: 12, completion: { source: "adventure", trial: "none" } },
  })
  const file = { ...existing, version: 6 }
  const parsed = parsePortableSave(file)
  expect(parsed).toEqual(file)
  if (parsed.version !== 6) throw new Error("Missing progress")
  expect(act(parsed.state, { kind: "evolve", target: "5-073" })).toMatchObject({
    currentNodeId: "5-073",
    xp: { gauge: 12 },
  })
})

it("counts a chest once without inventing a victory, including the reserve in backups", () => {
  const initial = win(act(base(), { kind: "follow", target: "5-073" }), "digital-city", false)
  const chest = { kind: "chest" as const, amount: 0, region: "gear-savannah" }
  const cleared = act(initial, chest)
  expect(cleared.routes).toEqual({ ...initial.routes, version: 2, finales: [chest.region] })
  expect(act(cleared, chest).routes).toEqual(cleared.routes)
  expect(cleared.xp).toEqual(initial.xp)
  const next = win(cleared, chest.region)
  expect(next.routes?.finales).toEqual([chest.region])
  const ready = win(next, "digital-ocean", false)
  if (!ready.routes) throw new Error("Missing progress")
  expect(routeTargets(node("4-046"), ready.routes, [])).toEqual(["5-073"])
  const save = snapshot(ready)
  const file = {
    ...save,
    state: { ...save.state, reserve: { partner: { ...cleared, partnerId: "reserve" }, pausedAt: now } },
  }
  expect(parsePortableSave(JSON.parse(JSON.stringify(file)))).toEqual(file)
  expect(() => parsePortableSave({ ...file, version: 6 })).toThrow()
  expect(validRoutes(cleared.routes, node("0-001"))).toBe(false)
})

it("adds each matching regional step to the draw and guarantees it when followed", () => {
  expect(new Set(regionalBranches.map((r) => r.origin)).size).toBe(9)
  for (const { origin, from, to } of regionalBranches) {
    const pet = { ...base(219, from), routes: freshRoutes(), originEggId: origin }
    const track = { kind: "follow" as const, target: to }
    expect(routeTargets(node(from), pet.routes, [], origin)).toEqual([...routeTargets(node(from), pet.routes, []), to])
    for (const other of [base(219, from), { ...pet, originEggId: "starter" }])
      expect(applyPartnerAction(other, other, track, now, Math.random)).toBeNull()
    const tracked = act(pet, track)
    const file = snapshot(tracked)
    expect(parsePortableSave(JSON.parse(JSON.stringify(file)))).toEqual(file)
    expect(() => parsePortableSave({ ...file, version: 6 })).toThrow()
    expect(() => parsePortableSave({ ...file, state: { ...file.state, originEggId: "starter" } })).toThrow()
    const offered = exchangeOffer(partnerView(tracked), "principal", false)
    expect(parseOffer(JSON.parse(JSON.stringify(offered))).progress?.routes).toEqual(tracked.routes)
    expect(act(tracked, { kind: "data", amount: 3 })).toMatchObject({
      currentNodeId: to,
      originEggId: origin,
      routes: freshRoutes(),
      xp: { gauge: 2 },
    })
  }
})

it("lets old terminal forms opt in without losing mastery or saved objectives", () => {
  const old = base(719, "6-023")
  const pet = { ...old, xp: { ...old.xp, mastery: 4 }, routes: { ...old.routes, care: 7 } }
  expect(act(pet, { kind: "data", amount: 2 }).xp.mastery).toBe(5)
  const opted = act(pet, { kind: "follow", target: "7-003" })
  expect(opted.routes).toMatchObject({ version: ROUTE_VERSION, target: "7-003", care: 7 })
  const file = snapshot(opted)
  expect(parsePortableSave(file)).toEqual(file)
  expect(act(opted, { kind: "data", amount: 2 }).xp).toMatchObject({ mastery: 4, gauge: 720, excess: 1 })
})
it("checks the specific region instead of counting any win", () => {
  const initial = { ...partner(359, "3-042"), routes: freshRoutes() }
  const held = win(act(initial, { kind: "follow", target: "4-121" }), "digital-city", false)
  expect(held.currentNodeId).toBe("3-042")
  expect(win(held, "gear-savannah", false).currentNodeId).toBe("4-121")
})

it("repeats a voluntary half-bar payment, carries overflow, and forces the marked route on the third fill", () => {
  const target = "6-028"
  const goal = { ...freshRoutes(), target, wins: ["digital-city"] }
  const first = act({ ...partner(598, "5-086"), routes: goal }, { kind: "data", amount: 14 })
  const retry = { kind: "retryRoute" as const, target }
  const paid = act(first, retry)
  expect(paid.xp).toMatchObject({ gauge: 312, excess: 0 })
  expect(paid.routes).toEqual(goal)
  expect(applyPartnerAction(paid, first, retry, now, Math.random)).toBeNull()
  expect(applyPartnerAction(paid, paid, retry, now, Math.random)).toBeNull()
  const full = act(paid, { kind: "data", amount: 288 })
  const stars = [{ regionId: "digital-city", nodeId: "6-080", defeatedAt: new Date(now).toISOString() }]
  expect(applyPartnerAction(full, full, retry, now, Math.random, stars)).toBeNull()
  expect(applyPartnerAction(full, full, { kind: "evolve", target: "6-143" }, now, Math.random, stars)).toBeNull()
  const again = act(full, retry)
  expect(again.xp.gauge).toBe(300)
  expect(act(again, { kind: "data", amount: 304 }, stars)).toMatchObject({ currentNodeId: target, xp: { gauge: 4 } })
  expect(applyPartnerAction(first, first, { kind: "evolve", target: "6-143" }, now, Math.random)).toBeNull()
  expect(act(first, { kind: "drawRoute", target })).toMatchObject({ currentNodeId: "6-143", xp: { gauge: 12 } })
})

it("keeps a large surplus without asking twice on the same reward or skipping the next form", () => {
  const target = "4-135"
  const first = act({ ...partner(359), routes: { ...freshRoutes(), target } }, { kind: "data", amount: 801 })
  const retry = act(first, { kind: "retryRoute", target })
  expect(retry.xp).toMatchObject({ gauge: 359, held: 621, excess: 0 })
  expect(parsePortableSave(snapshot(retry))).toEqual(snapshot(retry))
  const next = act({ ...retry, routes: { ...freshRoutes(), target, care: 4 } }, { kind: "data", amount: 1 })
  expect(next.currentNodeId).toBe(target)
  expect(next.xp.gauge + next.xp.excess + next.xp.held).toBe(621)
  expect(next.xp.completion?.source).toBe("carry")
})

it("restores a confirmed retry inside a paused trip and rejects a different fee", () => {
  const target = "4-135"
  const pet = { ...partner(359), routes: { ...freshRoutes(), target } }
  const draft = drawTrip(pet, DEFAULT_WORLD_VISIT, stars, () => 0.75)
  if (draft.kind !== "ready") throw new Error("Missing route")
  const started = beginJourney(pet, DEFAULT_WORLD_VISIT, draft, "retry", now)
  if (!started) throw new Error("Missing trip")
  const full = act(started.partner, { kind: "data", amount: 1 })
  const paid = act(full, { kind: "retryRoute", target })
  const file = (spentGoals: number) =>
    journeySnapshot({
      owner: snapshot(paid).state,
      trip: {
        ...started.trip,
        paused: true,
        spentGoals,
        care: [{ beforeStep: started.trip.step, beforeReceipt: 0, retryTarget: target, spentGoals, changes: [] }],
      },
    })
  expect(parsePortableSave(JSON.parse(JSON.stringify(file(180))))).toEqual(file(180))
  expect(() => parsePortableSave(file(179))).toThrow()
})

it("never charges a locked-only route, a legacy hold or an unresolved multiplayer trial", () => {
  for (const [id, target, gauge, version, source] of [
    ["3-041", "7-012", 359, 4, "data"],
    ["3-001", "4-050", 359, 3, "data"],
    ["3-001", "4-050", 359, 4, "social"],
  ] as const) {
    const waiting = act(
      { ...partner(gauge, id), routes: { ...freshRoutes(), version, target } },
      { kind: source, amount: 1 },
    )
    expect(waiting.xp.completion).toBeDefined()
    expect(applyPartnerAction(waiting, waiting, { kind: "retryRoute", target }, now, Math.random)).toBeNull()
  }
})

it("requires the named region and a different win, preserving v3 and checking the team's exact star or badge", () => {
  const target = "5-088"
  const other = { ...freshRoutes(), target, wins: ["gear-savannah", "digital-ocean"] }
  expect(routeTargets(node("4-054"), other, [])).toEqual([])
  expect(routeTargets(node("4-054"), { ...other, version: 3 }, [])).toEqual([target])
  expect(routeTargets(node("4-054"), { ...other, wins: ["digital-city"] }, [])).toEqual([])
  expect(routeTargets(node("4-054"), { ...other, wins: ["digital-city", "gear-savannah"] }, [])).toEqual([target])
  const hunt = { ...freshRoutes(), target: "6-095", wins: ["digital-ocean"] }
  const sea = (nodeId: string) => [{ regionId: "digital-ocean", nodeId, defeatedAt: new Date(now).toISOString() }]
  expect(routeTargets(node("5-085"), hunt, sea("6-017"))).toEqual([])
  expect(routeTargets(node("5-085"), hunt, sea("6-095"))).toEqual(["6-095"])
  const mark = { ...freshRoutes(), target: "4-035" }
  expect(routeTargets(node("3-026"), mark, stars, "dark")).toEqual([])
  expect(routeTargets(node("3-026"), mark, [], undefined, new Set(["dark"]))).toEqual(["4-035"])
  const goals = DIGIMON_CATALOG.nodes.flatMap((n) => evolutionRoutes(n).map((r) => r.goal))
  expect(["regionalWin", "hunt", "badge"].map((g) => goals.filter((v) => v === g).length)).toEqual([42, 8, 28])
})

it("names Armagemon for Beelzebumon X and credits previous Wasteland victories in the same slot", () => {
  const form = node("6-025")
  const hunt = { ...freshRoutes(), target: "7-004", wins: ["wasteland"] }
  const route = evolutionRoutes(form, hunt).find((r) => r.id === hunt.target)
  expect(route?.conditions.find((c) => c.kind === "hunt")?.boss).toBe("7-002")
  const targets = (nodeId: string) => {
    const win = { regionId: "wasteland", nodeId, defeatedAt: new Date(now).toISOString() }
    return routeTargets(form, hunt, [win])
  }
  for (const id of ["7-002", "7-031", "6-014"]) expect(targets(id)).toEqual([hunt.target])
  for (const id of ["7-020", "6-017"]) expect(targets(id)).toEqual([])
})

it("keeps all v4 choices in order and distributes three optional badge routes per origin in v5", () => {
  const prior = { ...freshRoutes(), version: 4 as const }
  const distribution = new Map<string, number[]>()
  let changed = 0
  for (const form of DIGIMON_CATALOG.nodes) {
    if (!form.stage) continue
    const old = evolutionRoutes(form, prior)
    const current = evolutionRoutes(form, { ...freshRoutes(), version: 5 })
    expect(current.map((r) => r.id)).toEqual(old.map((r) => r.id))
    if (old.some((r) => r.goal === "natural")) expect(current.some((r) => r.goal === "natural")).toBe(true)
    for (const [i, route] of current.entries()) {
      if (route.goal !== old[i].goal) changed++
      if (route.goal !== "badge") continue
      const badge = route.conditions[0].badge
      if (!badge) throw new Error("Missing badge")
      distribution.set(badge, [...(distribution.get(badge) ?? []), form.stage])
      const tracked = { ...freshRoutes(), target: route.id, care: 8 }
      expect(routeTargets(form, tracked, [], badge)).toEqual([])
      expect(routeTargets(form, tracked, [], undefined, new Set([badge]))).toEqual([route.id])
      expect(current.some((r) => r.goal === "natural")).toBe(true)
    }
  }
  expect(changed).toBe(189)
  for (const { origin } of regionalBranches) expect(distribution.get(origin)?.sort()).toEqual([3, 4, 5])
})

it("opens Lucemon X only with the Pyramid breeding badge and lets a former terminal opt in", () => {
  const target = "7-027"
  const source = node("6-079")
  const old = { ...partner(719, source.id), routes: { ...freshRoutes(), version: 5 as const } }
  expect(evolutionRoutes(source, old.routes)).toEqual([])
  const award = { kind: "data" as const, amount: 2 }
  expect(act(old, award).xp.mastery).toBe(1)
  const opted = act(old, { kind: "follow", target })
  expect(opted.routes).toMatchObject({ version: ROUTE_VERSION, target })
  const locked = act(opted, award, stars)
  expect(locked.currentNodeId).toBe(source.id)
  expect(locked.xp).toMatchObject({ gauge: 720, excess: 1 })
  expect(parsePortableSave(snapshot(locked))).toEqual(snapshot(locked))
  expect(routeTargets(source, freshRoutes(), stars, "mystery", new Set(["dark"]))).toEqual([])
  const retired = {
    ...partner(0, "3-026"),
    originEggId: "mystery",
    events: ["2-023", "3-026"].map((currentNodeId) => ({ currentNodeId, createdAt: old.createdAt })),
  }
  expect(act({ ...locked, retiredPartners: [retired] }, { kind: "evolve", target })).toMatchObject({
    currentNodeId: target,
    xp: { gauge: 1 },
  })
  const unmarked = { ...old, routes: freshRoutes(), retiredPartners: [retired] }
  expect(act(unmarked, award).currentNodeId).toBe(target)
})

it("preserves a tracked care goal until the next form and reads the new badge from team history", () => {
  const target = "4-121"
  const original = { ...partner(359, "3-033"), routes: { ...freshRoutes(), version: 4 as const, care: 4, target } }
  const file = snapshot(original)
  expect(parsePortableSave(file)).toEqual(file)
  const reward = { kind: "data" as const, amount: 2 }
  expect(act(original, reward)).toMatchObject({ currentNodeId: target, routes: freshRoutes() })
  const current = { ...original, routes: { ...freshRoutes(), care: 4, target } }
  const full = act(current, reward)
  expect(full.currentNodeId).toBe("3-033")
  const retired = {
    ...partner(0, "3-040"),
    originEggId: "machine",
    events: ["2-011", "3-040"].map((currentNodeId) => ({ currentNodeId, createdAt: original.createdAt })),
  }
  const owner = { ...full, retiredPartners: [retired] }
  expect(act(owner, { kind: "evolve", target })).toMatchObject({ currentNodeId: target, xp: { gauge: 1 } })
})

it("restores a paused journey after the Pyramid route evolved through wins without a star", () => {
  const target = "5-097"
  const routes = { ...freshRoutes(), wins: [PYRAMID, "digital-city"], target }
  expect(routeTargets(node("4-047"), { ...routes, version: 4 }, [])).toEqual([])
  const initial = { ...partner(479, "4-047"), routes, food: { kind: "available" as const } }
  const draft = drawTrip(initial, DEFAULT_WORLD_VISIT, [], () => 0.75)
  if (draft.kind !== "ready") throw new Error("Missing route")
  const started = beginJourney(initial, DEFAULT_WORLD_VISIT, draft, "pyramid", now)
  if (!started) throw new Error("Missing journey")
  const fed = applyPartnerAction(started.partner, started.partner, { kind: "food" }, now, () => 0)
  if (!fed) throw new Error("Missing meal")
  expect(fed.partner.currentNodeId).toBe(target)
  const { spentGoals, changes } = fed.receipt
  const file = journeySnapshot({
    owner: { ...snapshot(fed.partner).state, bossVictories: [] },
    trip: {
      ...started.trip,
      nodeId: target,
      paused: true,
      spentGoals,
      care: [{ beforeStep: started.trip.step, beforeReceipt: 0, spentGoals, changes }],
    },
  })
  expect(parsePortableSave(JSON.parse(JSON.stringify(file)))).toEqual(file)
})

it("uses a badge earned during an XP chain only for the matching egg and consecutive branch", () => {
  const grow = (id: string, originEggId: string) => {
    const pet = { ...partner(219, id), originEggId, routes: freshRoutes() }
    return applyPartnerAction(pet, pet, { kind: "data", amount: 362 }, now, () => 0.999)?.partner.events.map(
      (e) => e.currentNodeId,
    )
  }
  expect(grow("2-015", "jungle")).toEqual(["2-015", "3-080", "4-059"])
  expect(grow("2-033", "jungle")).toEqual(["2-033", "3-080", "4-116"])
  expect(grow("2-015", "forest")).not.toContain("4-059")
})
