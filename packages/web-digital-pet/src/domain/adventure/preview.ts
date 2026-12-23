import { DIGIMON_CATALOG } from "@jcendal/digital-pet-core/data/catalog.ts"
import { duelOdds } from "@jcendal/digital-pet-core/domain/adventure-duel-odds.ts"
import { proposeRoute, type RouteInput } from "@jcendal/digital-pet-core/domain/adventure-route.ts"
import type { BossVictory } from "@jcendal/digital-pet-core/domain/boss-victory.ts"
import { combatOdds } from "@jcendal/digital-pet-core/domain/combat-odds.ts"
import {
  getRegion,
  getRegionBosses,
  getRegionResidents,
  isWorldVisit,
} from "@jcendal/digital-pet-fields/application/world.ts"
import { defeatedBossSlot } from "@jcendal/digital-pet-fields/data/bosses.ts"
import type { WorldVisit } from "@jcendal/digital-pet-fields/domain/world.ts"
import { formOf, type WebPartner } from "../pet/web-experience.ts"
export type CombatVersion = 1 | 2
export const journeyOdds = (version: CombatVersion) => {
  if (version === 2) return duelOdds
  if (version === 1) return combatOdds
  throw new Error("Unsupported combat version")
}
export const regionInput = (
  partner: WebPartner,
  regionId: string,
  slot: 0 | 1,
  version: CombatVersion = 2,
): RouteInput => ({
  withLives: version === 2,
  odds: journeyOdds(version),
  partner: formOf(partner),
  slot,
  difficulty: getRegion(regionId).difficulty,
  bosses: getRegionBosses(regionId, DIGIMON_CATALOG),
  residents: getRegionResidents(regionId, DIGIMON_CATALOG),
})

export const regionalSlots = (regionId: string, victories: readonly BossVictory[]) =>
  ([0, 1] as const)
    .map((slot) => ({ slot, earned: defeatedBossSlot(regionId, slot, victories) }))
    .sort((a, b) => Number(a.earned) - Number(b.earned))

export const previewTrip = (
  partner: WebPartner,
  visit: WorldVisit,
  slot: 0 | 1,
  choice: "boss" | "recommended",
  random: () => number,
  combat: CombatVersion = 2,
) => {
  if (!isWorldVisit(visit)) throw new Error("Invalid destination")
  const result = proposeRoute(regionInput(partner, visit.regionId, slot, combat), random, choice)
  if (result.kind === "ready")
    return {
      ...result,
      combat,
      visit,
      slot,
      partnerId: partner.partnerId,
      nodeId: partner.currentNodeId,
      revision: partner.revision,
    }
  return result
}
export type TripPreview = Extract<ReturnType<typeof previewTrip>, { kind: "ready" }>
