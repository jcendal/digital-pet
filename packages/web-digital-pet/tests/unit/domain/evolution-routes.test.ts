import { expect, it } from "bun:test"
import { DIGIMON_CATALOG } from "@jcendal/digital-pet-core/data/catalog.ts"
import { availableEvolutionTargets } from "@jcendal/digital-pet-core/domain/evolution-options.ts"
import { hasNormalBranch } from "@jcendal/digital-pet-core/domain/experience.ts"
import { DEFAULT_WORLD_VISIT } from "@jcendal/digital-pet-fields/application/world.ts"
import {
  evolutionRoutes,
  freshRoutes,
  PYRAMID,
  routeTargets,
  validRoutes,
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
const base = (gauge = 0, id = "4-046") => ({ ...partner(gauge, id), routes: freshRoutes() })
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
it("covers every canonical exit, with an XP-only alternative and no implicit special routes", () => {
  const goals = new Map<string, number>()
  let count = 0,
    origins = 0
  for (const form of DIGIMON_CATALOG.nodes) {
    if (!form.stage) continue
    const routes = evolutionRoutes(form)
    for (const { goal } of routes) goals.set(goal, (goals.get(goal) ?? 0) + 1)
    const available = routeTargets(form, freshRoutes(), stars)
    expect(Boolean(available.length)).toBe(hasNormalBranch(form))
    if (available.length) origins++
    expect(routes.every((r) => DIGIMON_CATALOG.byId.has(r.id))).toBe(true)
    const normal = new Set(
      form.evolutionRoutes?.filter((r) => r.kind === "normal").map((r) => r.canonicalTargetId ?? r.targetId) ??
        form.nextEvolutions,
    )
    expect(routes.filter((r) => r.goal !== "star").map((r) => r.id)).toEqual([...normal])
    expect(available.every((id) => normal.has(id))).toBe(true)
    const unrestricted = new Set(normal)
    for (const piles of [0, 1, 2, 3]) {
      for (let wins = 0; wins <= 12; wins++) {
        const eligible = availableEvolutionTargets(form, piles, wins)
        for (const id of unrestricted) if (!eligible.includes(id)) unrestricted.delete(id)
      }
    }
    expect([...unrestricted].every((id) => available.includes(id))).toBe(true)
    count += normal.size
  }
  expect(Object.fromEntries(goals)).toEqual({
    natural: 1210,
    explore: 30,
    finales: 39,
    valor: 1,
    friendship: 1,
    star: 1,
  })
  expect([origins, count]).toEqual([470, 1281])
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
it("recomputes the trainer star, accepts historical boss IDs and requires intent", () => {
  const pet = base(479, "4-047")
  expect(routeTargets(node("4-047"), freshRoutes(), stars)).toEqual(["5-004"])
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
  expect(save.version).toBe(6)
  expect(parsePortableSave(JSON.parse(JSON.stringify(save)))).toEqual(save)
  expect(() => parsePortableSave({ ...save, version: 5 })).toThrow()
  for (const bad of [
    { version: 2 },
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
