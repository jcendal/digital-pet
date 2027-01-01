import { AIM_POINTS, type DuelTraining } from "@jcendal/digital-pet-core/domain/adventure-duel.ts"
import { traits } from "../pet/attributes.ts"

const areas = ["vaccine", "virus", "data", "neutral"] as const
export type AdventureArea = (typeof areas)[number]

export const isArea = (value: unknown): value is AdventureArea => areas.some((area) => area === value)

export const drawAreas = (random: () => number): readonly [AdventureArea, AdventureArea] => {
  const first = areas[Math.floor(random() * areas.length)]
  const others = areas.filter((area) => area !== first)
  const second = others[Math.floor(random() * others.length)]
  if (!first || !second) throw new Error("Invalid area draw")
  return [first, second]
}

export const FIELD_POINTS = 2
export const ADVANTAGE_POINTS = 4
export const advantages = { vaccine: "virus", virus: "data", data: "vaccine" } as const

export const fieldBonus = (id: string, area: AdventureArea) =>
  area !== "neutral" && area === traits[id]?.[0] ? FIELD_POINTS : 0

export const precision = (id: string, rival: string, area: AdventureArea, aim = 0) => {
  const attribute = traits[id]?.[0]
  const advantage =
    attribute && isArea(attribute) && attribute !== "neutral" && advantages[attribute] === traits[rival]?.[0]
      ? ADVANTAGE_POINTS
      : 0
  const field = fieldBonus(id, area)
  const defense = aim * AIM_POINTS
  return { advantage, field, defense, total: advantage + field + defense }
}

// No area means a saved trip from before attribute bonuses, even on a v3 duel.
export const duelBonus = (player: string, opponent: string, area?: AdventureArea, training?: DuelTraining) =>
  area && {
    ...(training ? { training } : {}),
    player: precision(player, opponent, area).total,
    opponent: precision(opponent, player, area).total,
  }
