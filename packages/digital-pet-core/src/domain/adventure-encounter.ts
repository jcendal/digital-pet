import type { DigimonNode } from "./digimon-node.ts"

export type AdventureBattleRank = "lower" | "same" | "higher" | "boss"
export const ADVENTURE_BATTLE_REWARDS = Object.freeze({ lower: 0.02, same: 0.05, higher: 0.15, boss: 0.5 })

export const ENCOUNTER_BANDS = [
  { rank: "lower", until: 0.5 },
  { rank: "same", until: 0.85 },
  { rank: "higher", until: 0.95 },
  { rank: "boss", until: 1 },
] as const
export const adventureBattleRank = (random: () => number): AdventureBattleRank => {
  const roll = random()
  return ENCOUNTER_BANDS.find((band) => roll < band.until)?.rank ?? "boss"
}
export const relativeBattleRank = (current: DigimonNode, opponent: DigimonNode): AdventureBattleRank =>
  opponent.stage < current.stage ? "lower" : opponent.stage > current.stage ? "higher" : "same"

/** Missing regional tiers fall back to the nearest non-egg tier; rewards describe the actual encounter. */
export const adventureEncounterPool = (
  current: DigimonNode,
  residents: readonly DigimonNode[],
  bosses: readonly DigimonNode[],
  requested: AdventureBattleRank,
): readonly DigimonNode[] => {
  const bossIds = new Set(bosses.map((node) => node.id))
  const ordinary = residents.filter((node) => node.stage > 0 && !bossIds.has(node.id))
  const target = current.stage + (requested === "lower" ? -1 : requested === "higher" ? 1 : 0)
  const tier = ordinary.filter((node) => node.stage === target)
  const nearestStage = [...ordinary].sort(
    (a, b) => Math.abs(a.stage - current.stage) - Math.abs(b.stage - current.stage),
  )[0]?.stage
  return requested === "boss" && bosses.length
    ? bosses
    : tier.length
      ? tier
      : ordinary.filter((node) => node.stage === nearestStage)
}

export const chooseAdventureEncounter = (
  current: DigimonNode,
  residents: readonly DigimonNode[],
  bosses: readonly DigimonNode[],
  random: () => number,
): { readonly opponent: DigimonNode; readonly rank: AdventureBattleRank } | undefined => {
  const requested = adventureBattleRank(random)
  const pool = adventureEncounterPool(current, residents, bosses, requested)
  const opponent = pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))]
  return opponent
    ? { opponent, rank: requested === "boss" && bosses.length ? "boss" : relativeBattleRank(current, opponent) }
    : undefined
}
