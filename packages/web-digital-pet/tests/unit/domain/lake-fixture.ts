import { DIGIMON_CATALOG } from "@jcendal/digital-pet-core/data/catalog.ts"
import type { WebPartner } from "../../../src/domain/pet/web-experience.ts"

export const now = Date.parse("2026-10-07T00:00:00.000Z")
export const partner = (gauge = 0, currentNodeId = "3-001"): WebPartner => {
  const createdAt = new Date(now).toISOString()
  return {
    rules: 2,
    partnerId: "lake",
    currentNodeId,
    revision: 0,
    createdAt,
    events: [{ createdAt, currentNodeId }],
    xp: { gauge, passiveUsed: 0, excess: 0, held: 0, mastery: 0, combatVictories: 0, lastTickAt: now },
  }
}
export const node = (id: string) => {
  const form = DIGIMON_CATALOG.byId.get(id)
  if (!form) throw new Error(id)
  return form
}
export const seeded = (initial: number) => {
  let seed = initial
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
