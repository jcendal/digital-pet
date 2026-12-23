import { expect, it } from "bun:test"
import { getRegion } from "@jcendal/digital-pet-fields/application/world.ts"
import { previewTrip } from "../../../src/domain/adventure/preview.ts"
import { regionRisks } from "../../../src/domain/adventure/region-risk.ts"
import { partner, seeded } from "./lake-fixture.ts"

it("distinguishes dangerous encounters from risky bosses and exempts eggs", () => {
  for (const rules of [1, 2] as const) {
    expect(regionRisks("0-001", rules)).toEqual({})
    expect(regionRisks("7-001", rules)).toEqual({})
    const weak = regionRisks("1-016", rules)
    expect(weak["vamdemon-castle"]).toBe("encounters")
    expect(weak.wasteland).toBe("bosses")
    expect(weak["digital-ocean"]).toBeUndefined()
  }
  expect(regionRisks("3-001", 1)["digital-city"]).toBeUndefined()
  expect(regionRisks("3-001", 2)["digital-city"]).toBeUndefined()
  expect(regionRisks("2-001", 2)["digital-city"]).toBe("bosses")
})

it("a weak partner can still face the selected boss on a full local route", () => {
  const pet = partner(0, "1-016")
  for (const id of ["vamdemon-castle", "upside-down-pyramid"]) {
    const visit = { regionId: id, locationId: getRegion(id).defaultLocationId }
    for (const slot of [0, 1] as const) {
      const preview = previewTrip(pet, visit, slot, "recommended", seeded(17))
      expect(preview).toMatchObject({ kind: "ready", visit, slot, plan: { extreme: true, finale: "boss" } })
      if (preview.kind === "ready") expect(preview.plan.stops.length).toBe(20)
    }
  }
})
