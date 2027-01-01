import type { DigimonCatalog, DigimonNode } from "@jcendal/digital-pet-core/domain/digimon-node.ts"
import { legacyRegionBossIds, REGION_BOSS_IDS, WEB_BOSS_IDS, type WorldEdition } from "../data/bosses.ts"
import { FIELDS } from "../data/fields.ts"
import { LOCATIONS, REGIONS } from "../data/regions.ts"
import type { Field, Region, WorldLocation, WorldVisit } from "../domain/world.ts"
import { IntlModule } from "../i18n.ts"

export const DEFAULT_WORLD_VISIT: WorldVisit = Object.freeze({
  regionId: "digital-ocean",
  locationId: "dragon-eye-lake",
})

export const getRegion = (id: string): Region => {
  const region = REGIONS.find((region) => region.id === id)
  if (!region) throw new Error(IntlModule.translate("world.unknownRegion", { id: id }))
  return region
}
export const getLocation = (id: string): WorldLocation => {
  const location = LOCATIONS.find((location) => location.id === id)
  if (!location) throw new Error(IntlModule.translate("world.unknownLocation", { id: id }))
  return location
}
export const getField = (region: Region): Field => {
  const field = FIELDS.find((field) => field.id === region.fieldId)
  if (!field) throw new Error(IntlModule.translate("world.unknownField", { fieldId: region.fieldId }))
  return field
}
export const getRegionLocations = (regionId: string): readonly WorldLocation[] =>
  LOCATIONS.filter((location) => location.regionId === getRegion(regionId).id)

export const isWorldVisit = (value: unknown): value is WorldVisit => {
  if (typeof value !== "object" || value === null || !("regionId" in value) || !("locationId" in value)) return false
  return (
    REGIONS.some((region) => region.id === value.regionId) &&
    LOCATIONS.some((location) => location.id === value.locationId && location.regionId === value.regionId)
  )
}
export const resolveWorldVisit = (value: unknown): WorldVisit =>
  isWorldVisit(value) ? { regionId: value.regionId, locationId: value.locationId } : DEFAULT_WORLD_VISIT

const residentIds = (region: Region, edition: WorldEdition) => {
  const ids = region.residentIds
  if (edition === "classic") return ids
  if (region.id === "upside-down-pyramid") return [...new Set([...ids, "7-043"])].sort()
  // The two Armagemon share a name and sprite. Keep the stronger one for the Wasteland boss.
  if (region.id === "digital-ocean") return ids.filter((id) => id !== "7-002")
  if (region.id === "wasteland") return ids.filter((id) => id !== "6-017")
  return ids
}

export const getRegionResidents = (
  regionId: string,
  catalog: DigimonCatalog,
  edition: WorldEdition = "classic",
): readonly DigimonNode[] =>
  residentIds(getRegion(regionId), edition).map((id) => {
    const node = catalog.byId.get(id)
    if (!node) throw new Error(IntlModule.translate("world.unknownResidentIn", { id: id, regionId: regionId }))
    return node
  })
export const getResidentRegions = (nodeId: string, edition: WorldEdition = "classic"): readonly Region[] =>
  REGIONS.filter((region) => residentIds(region, edition).includes(nodeId))

export const getRegionProgress = (
  regionId: string,
  registeredIds: ReadonlySet<string>,
  edition: WorldEdition = "classic",
) => {
  const ids = residentIds(getRegion(regionId), edition)
  return {
    registered: ids.filter((id) => registeredIds.has(id)).length,
    total: ids.length,
  }
}

/** Exposes omissions and stale assignments when the shared species catalog changes. */
export const auditHabitatCoverage = (catalog: DigimonCatalog) => {
  const assigned = new Set(REGIONS.flatMap((region) => region.residentIds))
  return {
    total: catalog.nodes.length,
    assigned: catalog.nodes.filter((node) => assigned.has(node.id)).length,
    unassignedIds: catalog.nodes.filter((node) => !assigned.has(node.id)).map((node) => node.id),
    invalidIds: [...assigned].filter((id) => !catalog.byId.has(id)),
  }
}

export const getRegionBosses = (
  regionId: string,
  catalog: DigimonCatalog,
  edition: WorldEdition = "classic",
): readonly DigimonNode[] => {
  getRegion(regionId)
  const ids = edition === "web" ? WEB_BOSS_IDS : REGION_BOSS_IDS
  return (ids[regionId] ?? []).map((id) => {
    const node = catalog.byId.get(id)
    if (!node) throw new Error(IntlModule.translate("world.unknownResidentIn", { id, regionId }))
    return node
  })
}

export const getLegacyRegionBosses = (regionId: string, catalog: DigimonCatalog): readonly DigimonNode[] =>
  legacyRegionBossIds(regionId).map((id) => {
    const node = catalog.byId.get(id)
    if (!node) throw new Error(IntlModule.translate("world.unknownResidentIn", { id, regionId }))
    return node
  })
