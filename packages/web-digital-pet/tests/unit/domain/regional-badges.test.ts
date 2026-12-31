import { expect, it } from "bun:test"
import { DIGIMON_CATALOG } from "@jcendal/digital-pet-core/data/catalog.ts"
import { DEFAULT_WORLD_VISIT } from "@jcendal/digital-pet-fields/application/world.ts"
import { traits } from "../../../src/domain/pet/attributes.ts"
import { freshRoutes, regionalBranches, routeTargets } from "../../../src/domain/pet/evolution-routes.ts"
import { regionalBadges } from "../../../src/domain/pet/regional-badges.ts"
import { applyPartnerAction } from "../../../src/domain/pet/web-experience.ts"
import { changeTeam, teamView } from "../../../src/domain/pet/web-team.ts"
import { journeySnapshot } from "../../../src/domain/transfer/journey-reader.ts"
import { parsePortableSave } from "../../../src/domain/transfer/protocol.ts"
import { catalogs } from "../../../src/shared/i18n.ts"
import { node, now, partner } from "./lake-fixture.ts"

it("covers the catalog in all locales without inventing baby attributes", () => {
  const forms = DIGIMON_CATALOG.nodes.filter((n) => n.stage)
  expect(Object.keys(traits).sort()).toEqual(forms.map((n) => n.id).sort())
  for (const n of forms) {
    const [attribute, type] = traits[n.id] ?? []
    expect(!attribute, n.id).toBe(n.stage < 3)
    for (const locale of Object.values(catalogs)) {
      expect(Object.hasOwn(locale, `species.${type}`)).toBe(true)
      if (attribute) expect(Object.hasOwn(locale, `attribute.${attribute}`)).toBe(true)
    }
  }
})

it("awards each regional badge for tracked and drawn branches only after the reveal", () => {
  for (const { origin, from, to } of regionalBranches)
    for (const follow of [false, true]) {
      const pet = {
        ...partner(219, from),
        originEggId: origin,
        routes: { ...freshRoutes(), ...(follow ? { target: to } : {}) },
      }
      const ids = routeTargets(node(from), pet.routes, [], origin)
      const roll = (ids.indexOf(to) + 0.5) / ids.length
      const result = applyPartnerAction(pet, pet, { kind: "data", amount: 1 }, now, () => roll)
      if (!result) throw new Error(origin)
      expect(result.partner.currentNodeId, origin).toBe(to)
      const owner = {
        ...result.partner,
        worldVisit: DEFAULT_WORLD_VISIT,
        teamRevision: 0,
        bossVictories: [],
        retiredPartners: [],
        socialCredits: [],
      }
      const state = teamView({ owner })
      expect(
        regionalBadges(
          teamView({ owner }, { changes: result.receipt.changes, index: 0, tick: 0, partnerId: owner.partnerId }),
        ).size,
      ).toBe(0)
      expect([...regionalBadges(state)]).toEqual([origin])
      expect(regionalBadges({ ...state, originEggId: "starter" }).size).toBe(0)
      expect(regionalBadges({ ...state, events: state.events.slice(-1) }).size).toBe(0)
    }
})

it("keeps local breeding through swaps, retirement and a portable save without inferring old origins", () => {
  const pet = partner(1, "3-047")
  const { createdAt } = pet
  const owner = {
    ...partner(0),
    teamRevision: 0,
    bossVictories: [],
    worldVisit: DEFAULT_WORLD_VISIT,
    retiredPartners: [],
    socialCredits: [],
    reserve: {
      pausedAt: now,
      partner: {
        ...pet,
        partnerId: "other",
        originEggId: "savannah",
        events: ["0-001", "1-018", "2-024", "3-047"].map((currentNodeId) => ({ currentNodeId, createdAt })),
      },
    },
  }
  const swapped = changeTeam(
    { owner },
    { kind: "switch", expectedRevision: 0, expectedPrincipalId: "lake", expectedReserveId: "other" },
    now,
    false,
  ).save
  if (!swapped) throw new Error("Missing team")
  for (const team of [{ owner }, swapped]) expect([...regionalBadges(teamView(team))]).toEqual(["savannah"])
  const replaced = changeTeam(
    swapped,
    {
      kind: "place",
      slot: "principal",
      expectedRevision: 1,
      expectedPrincipalId: "other",
      expectedReserveId: "lake",
      partner: { currentNodeId: "0-001", gauge: 0, isTerminal: false, createdAt },
    },
    now,
    false,
    "starter",
  ).save
  if (!replaced) throw new Error("Missing replacement")
  const snapshot = journeySnapshot(replaced)
  const saved = parsePortableSave(JSON.parse(JSON.stringify(snapshot)))
  if (saved.version !== 8) throw new Error("Missing archive")
  expect(saved).toEqual(snapshot)
  expect([...regionalBadges(teamView({ owner: saved.state }))]).toEqual(["savannah"])
  const retired = saved.state.retiredPartners.map((p) => ({ ...p, originEggId: undefined }))
  expect(regionalBadges(teamView({ owner: { ...saved.state, retiredPartners: retired } })).size).toBe(0)
  expect(() =>
    parsePortableSave({
      ...saved,
      state: { ...saved.state, retiredPartners: retired.map((p) => ({ ...p, originEggId: "invalid" })) },
    }),
  ).toThrow()
})
