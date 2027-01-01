import { DIGIMON_CATALOG } from "@jcendal/digital-pet-core/data/catalog.ts"
import { adventureOpponentStats } from "@jcendal/digital-pet-core/domain/adventure.ts"
import { adventureEncounterPool, ENCOUNTER_BANDS } from "@jcendal/digital-pet-core/domain/adventure-encounter.ts"
import { mandatoryFights, ROUTE_WIN_FLOOR } from "@jcendal/digital-pet-core/domain/adventure-route.ts"
import { combatOdds } from "@jcendal/digital-pet-core/domain/combat-odds.ts"
import { getRegionBosses, getRegionResidents } from "@jcendal/digital-pet-fields/application/world.ts"
import { REGIONS } from "@jcendal/digital-pet-fields/data/regions.ts"
import { journeyOdds } from "./preview.ts"

export type TravelRisk = "encounters" | "bosses"
export type RegionRisks = Readonly<Record<string, TravelRisk | undefined>>

// The current random encounter game and the new route game use different stat policies.
// Warn about bosses separately so an approachable region still looks worth exploring.
export const regionRisks = (nodeId: string, rules: 1 | 2): RegionRisks => {
  const partner = DIGIMON_CATALOG.byId.get(nodeId)
  if (!partner?.stage) return {}
  const risks: Record<string, TravelRisk> = {}
  const edition = rules === 2 ? "web" : "classic"
  for (const region of REGIONS) {
    const residents = getRegionResidents(region.id, DIGIMON_CATALOG, edition)
    const bosses = getRegionBosses(region.id, DIGIMON_CATALOG, edition)
    const odds = (enemy: typeof partner) =>
      rules === 1
        ? combatOdds(partner.combatStats, adventureOpponentStats(partner, enemy))
        : journeyOdds(3)(partner, enemy)
    const bossRisk =
      bosses.length > 0 && bosses.every((enemy) => odds(enemy).win < (rules === 1 ? 0.05 : ROUTE_WIN_FLOOR))
    if (rules === 1) {
      let previous = 0,
        loss = 0
      for (const { rank, until } of ENCOUNTER_BANDS) {
        const pool = adventureEncounterPool(partner, residents, bosses, rank)
        if (pool.length) loss += ((until - previous) * pool.reduce((sum, n) => sum + odds(n).loss, 0)) / pool.length
        previous = until
      }
      if (loss >= 0.65) risks[region.id] = "encounters"
    } else {
      const locals = residents.filter(
        (n) => n.stage && n.id !== nodeId && !bosses.includes(n) && odds(n).win >= ROUTE_WIN_FLOOR,
      )
      if (locals.length < mandatoryFights(region.difficulty) + Number(bossRisk)) risks[region.id] = "encounters"
    }
    // Early forms can train in easy regions even when the optional bosses are out of reach.
    if (!risks[region.id] && bossRisk && region.difficulty !== "easy") risks[region.id] = "bosses"
  }
  return risks
}
