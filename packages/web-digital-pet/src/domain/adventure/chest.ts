import { DIGIMON_CATALOG } from "@jcendal/digital-pet-core/data/catalog.ts"
import type { DigimonNode } from "@jcendal/digital-pet-core/domain/digimon-node.ts"
import { FUSIONS, ORIGINAL_FUSIONS } from "@jcendal/digital-pet-core/domain/fusion.ts"
import { getRegion, getRegionResidents } from "@jcendal/digital-pet-fields/application/world.ts"
import { REGION_BOSS_IDS, WEB_BOSS_IDS } from "@jcendal/digital-pet-fields/data/bosses.ts"

export const CHEST_VERSION = 4
export type ChestVersion = 1 | 2 | 3 | typeof CHEST_VERSION
const previousBosses = new Set(Object.values(REGION_BOSS_IDS).flat())
const bosses = new Set(Object.values(WEB_BOSS_IDS).flat())
const previousResults = new Set<string>(ORIGINAL_FUSIONS.map((pair) => pair.result))
const fusionResults = new Set<string>(FUSIONS.map((pair) => pair.result))
const chestRates = {
  easy: { base: 18, cap: 4 },
  medium: { base: 36, cap: 5 },
  hard: { base: 54, cap: 7 },
}

// Each stage adds a sixth of the regional base until the local ceiling.
export const chestXP = (regionId: string, stage: DigimonNode["stage"]) => {
  const { base, cap } = chestRates[getRegion(regionId).difficulty]
  return base + (base / 6) * (Math.min(stage, cap) - 1)
}

export const chestCandidates = (
  regionId: string,
  current: DigimonNode,
  reserveId?: string,
  policy: ChestVersion = CHEST_VERSION,
) => {
  const excluded = policy < 4 ? previousBosses : bosses
  const eligible = (node: DigimonNode) =>
    node.stage === current.stage &&
    node.id !== current.id &&
    node.id !== reserveId &&
    !excluded.has(node.id) &&
    (policy === 1 || !(policy === 2 ? previousResults : fusionResults).has(node.id))
  const local = getRegionResidents(regionId, DIGIMON_CATALOG, policy < 4 ? "classic" : "web").filter(eligible)
  return local.length ? local : DIGIMON_CATALOG.nodes.filter(eligible)
}

export const openChest = (regionId: string, current: DigimonNode, random: () => number, reserveId?: string) => {
  if (random() >= 0.8) {
    const pool = chestCandidates(regionId, current, reserveId)
    const node = pool[Math.floor(random() * pool.length)]
    if (node) return { amount: 0, recruit: node.id }
  }
  return { amount: chestXP(regionId, current.stage) }
}
