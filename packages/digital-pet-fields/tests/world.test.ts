import { describe, expect, it } from "bun:test"
import { existsSync } from "node:fs"
import { DIGIMON_CATALOG } from "@jcendal/digital-pet-core/data/catalog.ts"
import { MONSTER_FRAME_CATALOG } from "@jcendal/digital-pet-core/data/monster-frame-catalog.ts"
import {
  auditHabitatCoverage,
  DEFAULT_WORLD_VISIT,
  getLocation,
  getRegion,
  getRegionBosses,
  getRegionLocations,
  getRegionProgress,
  getRegionResidents,
  getResidentRegions,
  isWorldVisit,
  resolveWorldVisit,
} from "../src/application/world.ts"
import { FIELDS } from "../src/data/fields.ts"
import { LOCATIONS, REGIONS } from "../src/data/regions.ts"
import { WORLD_MAP_PLACES, WORLD_MAP_SIZE } from "../src/data/world-map.ts"

describe("Digital World catalog", () => {
  it("provides one atlas marker per habitat", () => {
    expect(WORLD_MAP_PLACES).toHaveLength(REGIONS.length)
    expect(new Set(WORLD_MAP_PLACES.map((point) => point.locationId)).size).toBe(WORLD_MAP_PLACES.length)
    expect([...new Set(WORLD_MAP_PLACES.map((point) => getLocation(point.locationId).regionId))].sort()).toEqual(
      REGIONS.map((region) => region.id).sort(),
    )
    for (const point of WORLD_MAP_PLACES) {
      expect(point.x).toBeGreaterThan(0)
      expect(point.x).toBeLessThan(WORLD_MAP_SIZE.width)
      expect(point.y).toBeGreaterThan(0)
      expect(point.y).toBeLessThan(WORLD_MAP_SIZE.height)
    }
    expect(existsSync(new URL("../assets/maps/file-island.svg", import.meta.url))).toBe(true)
  })
  it("assigns the entire shared catalog and detects new unclassified species", () => {
    expect(auditHabitatCoverage(DIGIMON_CATALOG)).toEqual({
      total: DIGIMON_CATALOG.nodes.length,
      assigned: DIGIMON_CATALOG.nodes.length,
      unassignedIds: [],
      invalidIds: [],
    })
    const newNode = { ...DIGIMON_CATALOG.nodes[0]!, id: "future-species" }
    const expanded = { ...DIGIMON_CATALOG, nodes: [...DIGIMON_CATALOG.nodes, newNode] }
    expect(auditHabitatCoverage(expanded).unassignedIds).toEqual([newNode.id])
    expect(getResidentRegions(newNode.id)).toEqual([])
    expect(getResidentRegions("0-001").map((region) => region.id)).toEqual(["village-of-beginnings"])
  })
  it("activates exactly the ten requested classic fields and destinations", () => {
    expect(REGIONS.map((region) => region.name)).toEqual([
      "Gear Savannah",
      "Coela Beach",
      "Wasteland",
      "Digital Forest",
      "Digital City",
      "Village of Beginnings",
      "Ancient Dino Region",
      "Tropical Jungle",
      "Vamdemon Castle",
      "Upside-Down Pyramid",
    ])
    expect(FIELDS).toHaveLength(10)
    expect(new Set(REGIONS.map((region) => region.fieldId)).size).toBe(10)
    expect(new Set(REGIONS.map((region) => region.id)).size).toBe(10)
    for (const region of REGIONS) expect(FIELDS.some((field) => field.id === region.fieldId)).toBe(true)
  })
  it("provides two destinations per habitat and preserves existing saved visits", () => {
    expect(LOCATIONS).toHaveLength(20)
    expect(getRegionLocations("digital-ocean").map((place) => place.name)).toEqual(["Coela Beach", "Dragon Eye Lake"])
    const savedOceanVisit = { regionId: "digital-ocean", locationId: "digital-ocean" }
    expect(resolveWorldVisit(savedOceanVisit)).toEqual(savedOceanVisit)
    expect(getLocation(savedOceanVisit.locationId).name).toBe("Coela Beach")
    expect(getLocation(savedOceanVisit.locationId).scene).toBe("beach")
    expect(isWorldVisit(DEFAULT_WORLD_VISIT)).toBe(true)
    for (const region of REGIONS) {
      const locations = getRegionLocations(region.id)
      expect(locations).toHaveLength(2)
      expect(locations.some((location) => location.id === region.defaultLocationId)).toBe(true)
      for (const location of locations) {
        const visit = { regionId: region.id, locationId: location.id }
        expect(isWorldVisit(visit)).toBe(true)
        expect(resolveWorldVisit(visit)).toEqual(visit)
      }
    }
  })
  it("rejects invalid or mismatched destinations, including persisted values", () => {
    for (const invalid of [
      null,
      [],
      {},
      { regionId: "digital-city", locationId: "dragon-eye-lake" },
      { regionId: "unknown", locationId: "unknown" },
    ]) {
      expect(isWorldVisit(invalid)).toBe(false)
      expect(resolveWorldVisit(invalid)).toEqual(DEFAULT_WORLD_VISIT)
    }
    expect(() => getRegion("not-a-region")).toThrow()
    expect(resolveWorldVisit({ ...DEFAULT_WORLD_VISIT, unwanted: "data" })).toEqual(DEFAULT_WORLD_VISIT)
  })
  it("resolves every curated inhabitant to a real catalog node without duplicate IDs", () => {
    for (const region of REGIONS) {
      const residents = getRegionResidents(region.id, DIGIMON_CATALOG)
      expect(residents.length).toBeGreaterThan(0)
      expect(new Set(residents.map((node) => node.id)).size).toBe(residents.length)
      for (const node of residents)
        expect(getResidentRegions(node.id).some((candidate) => candidate.id === region.id)).toBe(true)
    }
  })
  it("counts existing registrations without changing them and allows shared habitats", () => {
    const ocean = getRegion("digital-ocean")
    const registered = new Set([ocean.residentIds[0]!, "0-001", "missing"])
    const before = [...registered]
    expect(getRegionProgress(ocean.id, registered)).toEqual({ registered: 1, total: ocean.residentIds.length })
    expect([...registered]).toEqual(before)
    expect(DIGIMON_CATALOG.nodes.some((node) => getResidentRegions(node.id).length > 1)).toBe(true)
  })
  it("ships a pixel landscape for every location", () => {
    for (const location of LOCATIONS)
      expect(existsSync(new URL(`../assets/scenes/${location.scene}.svg`, import.meta.url))).toBe(true)
    expect(existsSync(new URL("../assets/backgrounds/dragon-eye-lake.png", import.meta.url))).toBe(true)
  })
})

it("provides two distinct, animated bosses for every available region", () => {
  const ids = new Set<string>()
  for (const region of REGIONS) {
    const bosses = getRegionBosses(region.id, DIGIMON_CATALOG)
    expect(bosses).toHaveLength(2)
    for (const boss of bosses) {
      expect(ids.has(boss.id)).toBe(false)
      ids.add(boss.id)
      expect(boss.stage).toBeGreaterThan(0)
      expect(MONSTER_FRAME_CATALOG.get(boss.sprite, "walk_1")?.content).toBeTruthy()
      expect(MONSTER_FRAME_CATALOG.get(boss.sprite, "attack")?.content).toBeTruthy()
    }
  }
})

it("applies boss tiers without changing species stages and preserves old boss slots", async () => {
  const { REGION_BOSS_TIERS, defeatedBossSlot, legacyRegionBossIds } = await import("../src/data/bosses.ts")
  const { REGIONS_BY_DIFFICULTY } = await import("../src/data/regions.ts")
  const tiers = REGIONS_BY_DIFFICULTY.map((region) => region.difficulty)
  expect(tiers).toEqual(["easy", "easy", "easy", "medium", "medium", "medium", "medium", "hard", "hard", "hard"])
  for (const region of REGIONS) {
    const bosses = getRegionBosses(region.id, DIGIMON_CATALOG)
    expect(bosses.map((boss) => boss.stage)).toEqual([...REGION_BOSS_TIERS[region.difficulty]])
    for (const boss of bosses) expect(boss).toBe(DIGIMON_CATALOG.byId.get(boss.id)!)
    for (const [index, nodeId] of legacyRegionBossIds(region.id).entries()) {
      const victory = { regionId: region.id, nodeId, defeatedAt: new Date().toISOString() }
      expect(defeatedBossSlot(region.id, index, [victory])).toBe(true)
      expect(defeatedBossSlot(region.id, 1 - index, [victory])).toBe(false)
      expect(defeatedBossSlot(region.id, index, [])).toBe(false)
    }
  }
})

it("lowers only the starting village tiers on web and preserves all previous victories", async () => {
  const { WEB_BOSS_SLOTS, defeatedBossSlot } = await import("../src/data/bosses.ts")
  const changes = []
  const ids = new Set<string>()
  for (const { id } of REGIONS) {
    const classic = getRegionBosses(id, DIGIMON_CATALOG)
    const web = getRegionBosses(id, DIGIMON_CATALOG, "web")
    const residents = getRegionResidents(id, DIGIMON_CATALOG, "web")
    expect(getRegionProgress(id, new Set(["7-043"]), "web").total).toBe(residents.length)
    for (const [index, boss] of web.entries()) {
      ids.add(boss.id)
      const before = classic[index]!
      if (before.id === boss.id) continue
      expect(boss.stage).toBe(id === "village-of-beginnings" ? before.stage - 1 : before.stage)
      expect(residents).toContain(boss)
      changes.push([id, before.id, boss.id])
      const slot = WEB_BOSS_SLOTS[id as keyof typeof WEB_BOSS_SLOTS][index]!
      for (const nodeId of [slot.nodeId, ...slot.legacyIds]) {
        const wins = [{ regionId: id, nodeId, defeatedAt: new Date().toISOString() }]
        expect(defeatedBossSlot(id, index, wins, "web")).toBe(true)
        expect(defeatedBossSlot(id, 1 - index, wins, "web")).toBe(false)
      }
    }
  }
  expect(ids.size).toBe(20)
  expect(changes.sort()).toEqual([
    ["digital-forest", "6-077", "6-047"],
    ["digital-ocean", "6-017", "6-001"],
    ["gear-savannah", "6-090", "6-020"],
    ["upside-down-pyramid", "7-027", "7-043"],
    ["village-of-beginnings", "5-069", "4-004"],
    ["village-of-beginnings", "6-128", "5-004"],
    ["wasteland", "7-011", "7-020"],
    ["wasteland", "7-031", "7-002"],
  ])
  expect(
    getResidentRegions("7-043", "web")
      .map((r) => r.id)
      .sort(),
  ).toEqual(["upside-down-pyramid", "village-of-beginnings"])
  expect(getRegionProgress("upside-down-pyramid", new Set(["7-043"]), "web").registered).toBe(1)
})

it("separates the two Armagemon on new web maps without rewriting old habitats", () => {
  for (const [region, expected] of [
    ["digital-ocean", "6-017"],
    ["wasteland", "7-002"],
  ] as const) {
    for (const id of ["6-017", "7-002"]) {
      expect(getResidentRegions(id).some((r) => r.id === region)).toBe(true)
      expect(getResidentRegions(id, "web").some((r) => r.id === region)).toBe(id === expected)
    }
  }
})

it("includes reviewed jungle and dark affinities while preserving source memberships", async () => {
  const { HABITAT_AFFINITIES } = await import("../src/data/habitat-affinities.ts")
  const { HABITATS } = await import("../src/data/habitats.ts")
  const reference = (await import("../src/data/field-reference.json", { with: { type: "json" } })).default
  expect(getRegionResidents("vamdemon-castle", DIGIMON_CATALOG)).toHaveLength(62)
  expect(getRegionResidents("tropical-jungle", DIGIMON_CATALOG)).toHaveLength(60)
  expect(new Set(HABITAT_AFFINITIES.map((affinity) => `${affinity.fieldId}:${affinity.nodeId}`)).size).toBe(
    HABITAT_AFFINITIES.length,
  )
  for (const affinity of HABITAT_AFFINITIES) {
    expect(DIGIMON_CATALOG.byId.has(affinity.nodeId)).toBe(true)
    expect(HABITATS[affinity.fieldId]).toContain(affinity.nodeId)
  }
  for (const [nodeId, entry] of Object.entries(reference))
    for (const field of entry.fields) expect(HABITATS[field as keyof typeof HABITATS]).toContain(nodeId)
  expect(HABITATS["dark-area"]).not.toContain("6-100") // Ordinary Ophanimon is not its Falldown form.
  expect(HABITATS["dark-area"]).not.toContain("2-033") // Empty sprite/alias cannot match a source name.
})
