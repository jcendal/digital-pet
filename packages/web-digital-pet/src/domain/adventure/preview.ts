import { DIGIMON_CATALOG } from "@jcendal/digital-pet-core/data/catalog.ts"
import type { DuelTraining } from "@jcendal/digital-pet-core/domain/adventure-duel.ts"
import { duelOdds } from "@jcendal/digital-pet-core/domain/adventure-duel-odds.ts"
import {
  expeditionRoute,
  proposeRoute,
  type RouteInput,
  type RouteProposal,
} from "@jcendal/digital-pet-core/domain/adventure-route.ts"
import { tacticsFor } from "@jcendal/digital-pet-core/domain/adventure-tactics.ts"
import type { BossVictory } from "@jcendal/digital-pet-core/domain/boss-victory.ts"
import { combatOdds } from "@jcendal/digital-pet-core/domain/combat-odds.ts"
import type { DigimonNode } from "@jcendal/digital-pet-core/domain/digimon-node.ts"
import {
  getRegion,
  getRegionBosses,
  getRegionResidents,
  isWorldVisit,
} from "@jcendal/digital-pet-fields/application/world.ts"
import { defeatedBossSlot, type WorldEdition } from "@jcendal/digital-pet-fields/data/bosses.ts"
import type { WorldVisit } from "@jcendal/digital-pet-fields/domain/world.ts"
import { regionalObjective } from "../pet/regional-objectives.ts"
import { formOf, type WebPartner } from "../pet/web-experience.ts"
import { type AdventureArea, duelBonus } from "./area.ts"
export type CombatVersion = 1 | 2 | 3
export const isCombatVersion = (version: unknown): version is CombatVersion =>
  version === 1 || version === 2 || version === 3
export const interactive = (version: unknown) => version === 2 || version === 3
export const journeyOdds =
  (version: CombatVersion, area?: AdventureArea, training?: DuelTraining) =>
  (player: DigimonNode, opponent: DigimonNode) => {
    if (interactive(version))
      return duelOdds(
        player.combatStats,
        opponent.combatStats,
        version === 3 ? tacticsFor(opponent) : undefined,
        duelBonus(player.id, opponent.id, area, training),
      )
    if (version === 1) return combatOdds(player.combatStats, opponent.combatStats)
    throw new Error("Unsupported combat version")
  }
export const regionInput = (
  partner: WebPartner,
  regionId: string,
  slot: 0 | 1,
  version: CombatVersion = 3,
  edition: WorldEdition = version === 3 ? "web" : "classic",
): RouteInput => ({
  withLives: interactive(version),
  odds: journeyOdds(version),
  partner: formOf(partner),
  slot,
  difficulty: getRegion(regionId).difficulty,
  bosses: getRegionBosses(regionId, DIGIMON_CATALOG, edition),
  residents: getRegionResidents(regionId, DIGIMON_CATALOG, edition),
})

export const regionalSlots = (regionId: string, victories: readonly BossVictory[]) =>
  ([0, 1] as const)
    .map((slot) => ({ slot, earned: defeatedBossSlot(regionId, slot, victories, "web") }))
    .sort((a, b) => Number(a.earned) - Number(b.earned))

const describeTrip = (
  partner: WebPartner,
  visit: WorldVisit,
  slot: 0 | 1,
  combat: CombatVersion,
  result: RouteProposal,
) => {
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
export type TripPreview = Extract<ReturnType<typeof describeTrip>, { kind: "ready" }> & { area?: AdventureArea }

// Reproduce pre-lane journeys for compatibility fixtures.
export const previewTrip = (
  partner: WebPartner,
  visit: WorldVisit,
  slot: 0 | 1,
  choice: "boss" | "recommended",
  random: () => number,
  combat: 1 | 2 = 2,
) => {
  if (!isWorldVisit(visit)) throw new Error("Invalid destination")
  const input = regionInput(partner, visit.regionId, slot, combat)
  return describeTrip(partner, visit, slot, combat, proposeRoute(input, random, choice))
}

export const BOSS_CHANCE = 0.25
export const huntSlot = (pet: WebPartner | undefined, region: string) => {
  if (!pet?.routes?.target) return
  const rule = regionalObjective(pet.routes.version, pet.currentNodeId + "/" + pet.routes.target)
  return rule && "region" in rule && rule.region === region ? rule.slot : undefined
}
export const drawTrip = (
  partner: WebPartner,
  visit: WorldVisit,
  victories: readonly BossVictory[],
  random: () => number,
  reserve?: WebPartner,
) => {
  if (!isWorldVisit(visit)) throw new Error("Invalid destination")
  const boss = random() < BOSS_CHANCE
  const slots = regionalSlots(visit.regionId, victories)
  const pool = slots.filter((item) => !item.earned)
  const candidates = pool.length ? pool : slots
  const rolled = candidates[Math.floor(random() * candidates.length)]
  const tracked = boss && pool.find((s) => s.slot === huntSlot(partner, visit.regionId))
  const backup = boss && pool.find((s) => s.slot === huntSlot(reserve, visit.regionId))
  const chosen = tracked || backup || rolled
  if (!chosen) throw new Error("Invalid boss roll")
  const input = regionInput(partner, visit.regionId, chosen.slot)
  return describeTrip(partner, visit, chosen.slot, 3, expeditionRoute(input, random, boss ? "boss" : "reward"))
}
